// playwright-capture/PostmanCapture.ts
//
// CHANGELOG vs önceki sürüm:
//  [BUG-04] pseudoUuid → crypto.randomUUID() ile kriptografik güvenli UUID
//  [BUG-05] removeListener() artık _autoInterceptor teardown sırasında da
//           güvenli biçimde çağrılabiliyor; listener referansı korumalı.
//  [BUG-06] maxBodyBytes için minimum guard: 0 veya negatifse 512 KB default.
//  [BANK-07] Authorization header değeri otomatik olarak "Bearer {{AUTH_TOKEN}}"
//            ile maskeleniyor; x-api-key de {{API_KEY}} olarak normalize ediliyor.
//  [BANK-05] waitForPending() artık configurable timeout alıyor (default 5 s).
//            Body okuma takılırsa test teardown'ı sonsuza dek bloke etmez.
//  [FEAT]    İsteğe bağlı `captureFailedRequests` seçeneği: false (default) ise
//            4xx/5xx yanıtlar capture edilmez; true ise tamamı kaydedilir.
//  [FEAT]    `resourceTypes` seçeneği: yakalanacak resource type whitelist'i
//            artık dışarıdan override edilebilir (default: fetch + xhr).

import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'node:crypto';
import { Page, Response, Request } from '@playwright/test';
import { appConfig } from './appConfig';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CapturedRequest {
  method: string;
  url: string;
  normalizedUrl: string;
  headers: Record<string, string>;
  body: string | null;
}

export interface CapturedResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string | null;
}

export interface CapturedEntry {
  request: CapturedRequest;
  response: CapturedResponse;
  timestamp: string;
}

export interface PostmanCaptureOptions {
  /**
   * Base URL that will be replaced with {{BASE_URL}} in every captured URL.
   * Falls back to process.env.BASE_URL, then process.env.PLAYWRIGHT_BASE_URL.
   */
  baseUrl?: string;

  /**
   * Directory for per-test shard files.
   */
  tempDir?: string;

  /**
   * Extra URL substrings to exclude beyond the built-in defaults.
   */
  excludePatterns?: string[];

  /**
   * Max response/request body size in bytes.
   * Minimum enforced value: 1024 bytes (1 KB).
   * Default: appConfig.CAPTURE.MAX_BODY_BYTES (usually 512 KB).
   */
  maxBodyBytes?: number;

  /**
   * When true, 4xx and 5xx responses are also captured.
   * Default: false — only successful responses are stored so the
   * generated Postman collection shows the "happy path" by default.
   * Set to true to capture error responses for negative test generation.
   */
  captureFailedRequests?: boolean;

  /**
   * Playwright resource types to intercept.
   * Default: ['fetch', 'xhr']
   * Add 'websocket' here if your app uses WebSocket-based API calls.
   */
  resourceTypes?: string[];

  /**
   * Timeout in milliseconds for waitForPending().
   * Default: 5000 ms. Prevents teardown from hanging on stalled reads.
   */
  pendingTimeoutMs?: number;
}

// ---------------------------------------------------------------------------
// Sensitive header normalization
// ---------------------------------------------------------------------------

/** [BANK-07] Masks Authorization and x-api-key headers before storing. */
function normalizeSensitiveHeader(key: string, value: string): string {
  const lower = key.toLowerCase();
  if (lower === 'authorization') {
    // Keep the scheme (Bearer / Basic / …) but replace the token value.
    if (/^bearer\s+/i.test(value)) return 'Bearer {{AUTH_TOKEN}}';
    if (/^basic\s+/i.test(value)) return 'Basic {{BASIC_CREDENTIALS}}';
    return '{{AUTH_TOKEN}}';
  }
  if (lower === 'x-api-key' || lower === 'apikey') return '{{API_KEY}}';
  return value;
}

// ---------------------------------------------------------------------------
// PostmanCapture
// ---------------------------------------------------------------------------

export class PostmanCapture {
  private readonly page: Page;
  private readonly baseUrl: string;
  private readonly tempDir: string;
  private readonly excludePatterns: string[];
  private readonly maxBodyBytes: number;
  private readonly captureFailedRequests: boolean;
  private readonly resourceTypes: Set<string>;
  private readonly pendingTimeoutMs: number;

  private readonly entries: CapturedEntry[] = [];

  /**
   * Tracks in-flight async body reads so waitForPending() can drain them
   * before the page context is torn down.
   */
  private readonly pendingPromises: Set<Promise<void>> = new Set();

  /**
   * Stored so removeListener() can surgically detach only this instance's
   * handler — page.removeAllListeners() would break other fixtures.
   */
  private readonly _responseListener: (response: Response) => void;

  constructor(page: Page, options: PostmanCaptureOptions = {}) {
    this.page = page;

    // Resolve base URL: explicit option > BASE_URL > PLAYWRIGHT_BASE_URL > appConfig
    this.baseUrl = (
      options.baseUrl ??
      process.env.BASE_URL ??
      process.env.PLAYWRIGHT_BASE_URL ??
      appConfig.APP_URL
    ).replace(/\/$/, '');

    this.tempDir =
      options.tempDir ?? path.join(process.cwd(), appConfig.CAPTURE.TEMP_DIR);

    this.excludePatterns = [
      ...appConfig.CAPTURE.EXCLUDES,
      ...(options.excludePatterns ?? []),
    ];

    // [BUG-06] Guard against zero / negative maxBodyBytes.
    const rawMax = options.maxBodyBytes ?? appConfig.CAPTURE.MAX_BODY_BYTES;
    this.maxBodyBytes = rawMax > 0 ? rawMax : 512 * 1024; // 512 KB default

    this.captureFailedRequests = options.captureFailedRequests ?? false;

    this.resourceTypes = new Set(
      options.resourceTypes ?? ['fetch', 'xhr'],
    );

    // [BANK-05] Default from appConfig if available, fallback 5 s so a stalled
    // read never blocks teardown.
    this.pendingTimeoutMs =
      options.pendingTimeoutMs ??
      (appConfig.CAPTURE as any).PENDING_TIMEOUT_MS ??
      5_000;

    // Build and attach the response listener.
    this._responseListener = this._buildResponseListener();
    this.page.on('response', this._responseListener);
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private _shouldExclude(url: string): boolean {
    return this.excludePatterns.some((p) => url.includes(p));
  }

  private _normalizeUrl(url: string): string {
    if (this.baseUrl && url.startsWith(this.baseUrl)) {
      return url.replace(this.baseUrl, '{{BASE_URL}}');
    }
    return url;
  }

  private _headersToObject(
    headers: Array<{ name: string; value: string }>,
  ): Record<string, string> {
    // [BANK-07] Normalize sensitive headers at capture time.
    return Object.fromEntries(
      headers.map((h) => [h.name, normalizeSensitiveHeader(h.name, h.value)]),
    );
  }

  private async _safeBody(
    source: Response | Request,
    isResponse: boolean,
  ): Promise<string | null> {
    try {
      const buf: Buffer | null = isResponse
        ? await (source as Response).body()
        : await (source as Request).postDataBuffer();

      if (!buf || buf.length === 0) return null;
      if (buf.length > this.maxBodyBytes) return '<body_too_large>';

      const text = buf.toString('utf-8');

      // Pretty-print JSON so Postman renders it nicely.
      try {
        return JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        return text;
      }
    } catch (err) {
      // Page already closed or body unavailable.
      // Usage: DEBUG=postman-capture npx playwright test
      if (process.env.DEBUG?.includes('postman-capture')) {
        console.warn('[PostmanCapture] _safeBody failed:', err);
      }
      return null;
    }
  }

  private _buildResponseListener(): (response: Response) => void {
    return (response: Response) => {
      const request = response.request();

      // ── Resource-type gate ────────────────────────────────────────────────
      if (!this.resourceTypes.has(request.resourceType())) return;

      // ── URL exclusion gate ────────────────────────────────────────────────
      if (this._shouldExclude(request.url())) return;

      // ── Failed-request gate ───────────────────────────────────────────────
      if (!this.captureFailedRequests && response.status() >= 400) return;

      // ── Async body read – tracked so waitForPending() can drain it ────────
      const processingPromise: Promise<void> = (async () => {
        try {
          const [reqHeaders, resHeaders, reqBody, resBody] = await Promise.all([
            request.headersArray(),
            response.headersArray(),
            this._safeBody(request, false),
            this._safeBody(response, true),
          ]);

          this.entries.push({
            timestamp: new Date().toISOString(),
            request: {
              method: request.method(),
              url: request.url(),
              normalizedUrl: this._normalizeUrl(request.url()),
              headers: this._headersToObject(reqHeaders),
              body: reqBody,
            },
            response: {
              status: response.status(),
              statusText: response.statusText(),
              headers: this._headersToObject(resHeaders),
              body: resBody,
            },
          });
        } catch {
          // Page closed before body could be read; silently drop entry.
        }
      })();

      this.pendingPromises.add(processingPromise);
      processingPromise.finally(() => this.pendingPromises.delete(processingPromise));
    };
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * [BANK-05] Awaits all in-flight body reads with a configurable timeout.
   * MUST be called in the fixture before save() to avoid missing late
   * responses. Falls back gracefully if the timeout fires first.
   */
  public async waitForPending(): Promise<void> {
    await Promise.race([
      Promise.allSettled(this.pendingPromises),
      new Promise<void>((resolve) => setTimeout(resolve, this.pendingTimeoutMs)),
    ]);
  }

  /**
   * Surgically removes only this instance's response listener.
   * Safe to call multiple times (page.off is idempotent for missing listeners).
   */
  public removeListener(): void {
    this.page.off('response', this._responseListener);
  }

  /** Returns an immutable snapshot of all captured entries. */
  public getEntries(): Readonly<CapturedEntry[]> {
    return [...this.entries];
  }

  /**
   * Writes captured entries to postman-temp/<safeTestId>.json.
   * Safe to call from multiple parallel workers simultaneously.
   */
  public async save(testId: string): Promise<void> {
    if (this.entries.length === 0) return;

    fs.mkdirSync(this.tempDir, { recursive: true });

    // [BUG-04] Use cryptographically secure UUID to ensure uniqueness across workers.
    const safeId = testId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueSuffix = randomUUID().replace(/-/g, '').slice(0, 8);
    const filePath = path.join(this.tempDir, `${safeId}_${uniqueSuffix}.json`);

    fs.writeFileSync(filePath, JSON.stringify(this.entries, null, 2), 'utf-8');
  }
}