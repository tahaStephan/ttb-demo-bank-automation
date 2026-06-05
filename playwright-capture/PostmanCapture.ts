// playwright-capture/PostmanCapture.ts
//
// CHANGELOG vs önceki sürüm:
//  [BUG-04] pseudoUuid → crypto.randomUUID() ile kriptografik güvenli UUID
//  [BUG-05] removeListener() artık _autoInterceptor teardown sırasında da
//           güvenli biçimde çağrılabiliyor; listener referansı korumalı.
//  [BUG-06] maxBodyBytes için minimum guard: 0 veya negatifse 512 KB default.
//  [BANK-07] Authorization header değeri otomatik olarak "Bearer AUTH_TOKEN"
//            ile maskeleniyor; x-api-key de API_KEY olarak normalize ediliyor.
//  [BANK-05] waitForPending() artık configurable timeout alıyor (default 5 s).
//  [FEAT]    İsteğe bağlı `captureFailedRequests` seçeneği.
//  [FEAT]    `resourceTypes` seçeneği whitelist override.
//
//  --- YENİ DÜZELTMELER ---
//  [FIX-02]  waitForPending() artık guard timer'ı clearTimeout + unref ile
//            temizliyor; allSettled önce biterse Node event loop'u boş yere
//            açık tutulmuyor. (Entry kaybı tarafı fixtures.ts'te listener'ı
//            drain'den ÖNCE kaldırarak çözüldü.)
//  [FIX-03]  _headersToObject() aynı isimli header'ları (örn. Set-Cookie)
//            artık ezmiyor; tekrarlı değerler birleştiriliyor.
//  [FIX-07]  maxBodyBytes artık 1 KB taban (floor) ile zorlanıyor; dokümanla
//            kod tutarlı.
//  [REFACTOR-08] Header maskeleme mantığı ./mask modülüne taşındı (tek kaynak).
//  [CHG-11]  captureFailedRequests default'u true yapıldı (negatif-test odaklı
//            pipeline ile tutarlı). Happy-path-only için false geç.

import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'node:crypto';
import { Page, Response, Request } from '@playwright/test';
import { appConfig } from './appConfig';
import { maskSensitiveHeaderValue } from './mask';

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
   * Base URL that will be replaced with BASE_URL in every captured URL.
   * Falls back to process.env.BASE_URL, then process.env.PLAYWRIGHT_BASE_URL.
   */
  baseUrl?: string;

  /** Directory for per-test shard files. */
  tempDir?: string;

  /** Extra URL substrings to exclude beyond the built-in defaults. */
  excludePatterns?: string[];

  /**
   * Max response/request body size in bytes.
   * [FIX-07] Minimum enforced value: 1024 bytes (1 KB) — artık gerçekten
   * zorlanıyor.
   * Default: appConfig.CAPTURE.MAX_BODY_BYTES (usually 512 KB).
   */
  maxBodyBytes?: number;

  /**
   * When true, 4xx and 5xx responses are also captured.
   * [CHG-11] Default: true — negatif-test üretimi için hata yanıtları da
   * yakalanır. Sadece happy-path isteniyorsa false geç.
   */
  captureFailedRequests?: boolean;

  /**
   * Playwright resource types to intercept.
   * Default: ['fetch', 'xhr']. WebSocket için 'websocket' ekle.
   */
  resourceTypes?: string[];

  /**
   * Timeout in milliseconds for waitForPending().
   * Default: 5000 ms.
   */
  pendingTimeoutMs?: number;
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

  private readonly pendingPromises: Set<Promise<void>> = new Set();

  private readonly _responseListener: (response: Response) => void;

  constructor(page: Page, options: PostmanCaptureOptions = {}) {
    this.page = page;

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

    // [BUG-06 + FIX-07] Zero/negatifse 512 KB default; pozitifse en az 1 KB.
    const rawMax = options.maxBodyBytes ?? appConfig.CAPTURE.MAX_BODY_BYTES;
    this.maxBodyBytes = rawMax > 0 ? Math.max(rawMax, 1024) : 512 * 1024;

    // [CHG-11] Default artık true.
    this.captureFailedRequests =
      options.captureFailedRequests ??
      appConfig.CAPTURE.CAPTURE_FAILED_REQUESTS ??
      true;

    this.resourceTypes = new Set(
      options.resourceTypes ??
      appConfig.CAPTURE.RESOURCE_TYPES ??
      ['fetch', 'xhr'],
    );

    this.pendingTimeoutMs =
      options.pendingTimeoutMs ??
      appConfig.CAPTURE.PENDING_TIMEOUT_MS ??
      5_000;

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
      return url.replace(this.baseUrl, 'BASE_URL');
    }
    return url;
  }

  // [FIX-03] Aynı isimli header'lar (özellikle Set-Cookie) artık ezilmiyor;
  // tekrarlı değerler ", " ile birleştiriliyor. Maskeleme ./mask'tan geliyor.
  private _headersToObject(
    headers: Array<{ name: string; value: string }>,
  ): Record<string, string> {
    const out: Record<string, string> = {};
    for (const h of headers) {
      const masked = maskSensitiveHeaderValue(h.name, h.value);
      out[h.name] = h.name in out ? `${out[h.name]}, ${masked}` : masked;
    }
    return out;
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

      try {
        return JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        return text;
      }
    } catch (err) {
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

      if (!this.resourceTypes.has(request.resourceType())) return;
      if (this._shouldExclude(request.url())) return;
      if (!this.captureFailedRequests && response.status() >= 400) return;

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
   * [BANK-05 + FIX-02] Awaits all in-flight body reads with a configurable
   * timeout. Guard timer artık clearTimeout + unref ile temizleniyor; böylece
   * okumalar zamanında biterse event loop boş yere açık kalmıyor.
   *
   * NOT: Geç gelen response'larda entry kaybını önlemek için fixtures.ts'te
   * removeListener() bu fonksiyondan ÖNCE çağrılır (yeni okuma başlamaz,
   * uçuştakiler drain edilir).
   */
  public async waitForPending(): Promise<void> {
    if (this.pendingPromises.size === 0) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, this.pendingTimeoutMs);
      // Guard timer Node event loop'unu tek başına ayakta tutmasın.
      (timer as any).unref?.();
    });

    try {
      await Promise.race([Promise.allSettled(this.pendingPromises), timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** Surgically removes only this instance's response listener. Idempotent. */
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

    // [BUG-04] Cryptographically secure UUID to ensure uniqueness across workers.
    const safeId = testId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueSuffix = randomUUID().replace(/-/g, '').slice(0, 8);
    const filePath = path.join(this.tempDir, `${safeId}_${uniqueSuffix}.json`);

    fs.writeFileSync(filePath, JSON.stringify(this.entries, null, 2), 'utf-8');
  }
}