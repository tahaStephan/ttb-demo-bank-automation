"use strict";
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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostmanCapture = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const node_crypto_1 = require("node:crypto");
const appConfig_1 = require("./appConfig");
// ---------------------------------------------------------------------------
// Sensitive header normalization
// ---------------------------------------------------------------------------
/** [BANK-07] Masks Authorization and x-api-key headers before storing. */
function normalizeSensitiveHeader(key, value) {
    const lower = key.toLowerCase();
    if (lower === 'authorization') {
        // Keep the scheme (Bearer / Basic / …) but replace the token value.
        if (/^bearer\s+/i.test(value))
            return 'Bearer {{AUTH_TOKEN}}';
        if (/^basic\s+/i.test(value))
            return 'Basic {{BASIC_CREDENTIALS}}';
        return '{{AUTH_TOKEN}}';
    }
    if (lower === 'x-api-key' || lower === 'apikey')
        return '{{API_KEY}}';
    return value;
}
// ---------------------------------------------------------------------------
// PostmanCapture
// ---------------------------------------------------------------------------
class PostmanCapture {
    page;
    baseUrl;
    tempDir;
    excludePatterns;
    maxBodyBytes;
    captureFailedRequests;
    resourceTypes;
    pendingTimeoutMs;
    entries = [];
    /**
     * Tracks in-flight async body reads so waitForPending() can drain them
     * before the page context is torn down.
     */
    pendingPromises = new Set();
    /**
     * Stored so removeListener() can surgically detach only this instance's
     * handler — page.removeAllListeners() would break other fixtures.
     */
    _responseListener;
    constructor(page, options = {}) {
        this.page = page;
        // Resolve base URL: explicit option > BASE_URL > PLAYWRIGHT_BASE_URL > appConfig
        this.baseUrl = (options.baseUrl ??
            process.env.BASE_URL ??
            process.env.PLAYWRIGHT_BASE_URL ??
            appConfig_1.appConfig.APP_URL).replace(/\/$/, '');
        this.tempDir =
            options.tempDir ?? path.join(process.cwd(), appConfig_1.appConfig.CAPTURE.TEMP_DIR);
        this.excludePatterns = [
            ...appConfig_1.appConfig.CAPTURE.EXCLUDES,
            ...(options.excludePatterns ?? []),
        ];
        // [BUG-06] Guard against zero / negative maxBodyBytes.
        const rawMax = options.maxBodyBytes ?? appConfig_1.appConfig.CAPTURE.MAX_BODY_BYTES;
        this.maxBodyBytes = rawMax > 0 ? rawMax : 512 * 1024; // 512 KB default
        this.captureFailedRequests = options.captureFailedRequests ?? false;
        this.resourceTypes = new Set(options.resourceTypes ?? ['fetch', 'xhr']);
        // [BANK-05] Default from appConfig if available, fallback 5 s so a stalled
        // read never blocks teardown.
        this.pendingTimeoutMs =
            options.pendingTimeoutMs ??
                appConfig_1.appConfig.CAPTURE.PENDING_TIMEOUT_MS ??
                5_000;
        // Build and attach the response listener.
        this._responseListener = this._buildResponseListener();
        this.page.on('response', this._responseListener);
    }
    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------
    _shouldExclude(url) {
        return this.excludePatterns.some((p) => url.includes(p));
    }
    _normalizeUrl(url) {
        if (this.baseUrl && url.startsWith(this.baseUrl)) {
            return url.replace(this.baseUrl, '{{BASE_URL}}');
        }
        return url;
    }
    _headersToObject(headers) {
        // [BANK-07] Normalize sensitive headers at capture time.
        return Object.fromEntries(headers.map((h) => [h.name, normalizeSensitiveHeader(h.name, h.value)]));
    }
    async _safeBody(source, isResponse) {
        try {
            const buf = isResponse
                ? await source.body()
                : await source.postDataBuffer();
            if (!buf || buf.length === 0)
                return null;
            if (buf.length > this.maxBodyBytes)
                return '<body_too_large>';
            const text = buf.toString('utf-8');
            // Pretty-print JSON so Postman renders it nicely.
            try {
                return JSON.stringify(JSON.parse(text), null, 2);
            }
            catch {
                return text;
            }
        }
        catch (err) {
            // Page already closed or body unavailable.
            // Usage: DEBUG=postman-capture npx playwright test
            if (process.env.DEBUG?.includes('postman-capture')) {
                console.warn('[PostmanCapture] _safeBody failed:', err);
            }
            return null;
        }
    }
    _buildResponseListener() {
        return (response) => {
            const request = response.request();
            // ── Resource-type gate ────────────────────────────────────────────────
            if (!this.resourceTypes.has(request.resourceType()))
                return;
            // ── URL exclusion gate ────────────────────────────────────────────────
            if (this._shouldExclude(request.url()))
                return;
            // ── Failed-request gate ───────────────────────────────────────────────
            if (!this.captureFailedRequests && response.status() >= 400)
                return;
            // ── Async body read – tracked so waitForPending() can drain it ────────
            const processingPromise = (async () => {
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
                }
                catch {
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
    async waitForPending() {
        await Promise.race([
            Promise.allSettled(this.pendingPromises),
            new Promise((resolve) => setTimeout(resolve, this.pendingTimeoutMs)),
        ]);
    }
    /**
     * Surgically removes only this instance's response listener.
     * Safe to call multiple times (page.off is idempotent for missing listeners).
     */
    removeListener() {
        this.page.off('response', this._responseListener);
    }
    /** Returns an immutable snapshot of all captured entries. */
    getEntries() {
        return [...this.entries];
    }
    /**
     * Writes captured entries to postman-temp/<safeTestId>.json.
     * Safe to call from multiple parallel workers simultaneously.
     */
    async save(testId) {
        if (this.entries.length === 0)
            return;
        fs.mkdirSync(this.tempDir, { recursive: true });
        // [BUG-04] Use cryptographically secure UUID to ensure uniqueness across workers.
        const safeId = testId.replace(/[^a-zA-Z0-9_-]/g, '_');
        const uniqueSuffix = (0, node_crypto_1.randomUUID)().replace(/-/g, '').slice(0, 8);
        const filePath = path.join(this.tempDir, `${safeId}_${uniqueSuffix}.json`);
        fs.writeFileSync(filePath, JSON.stringify(this.entries, null, 2), 'utf-8');
    }
}
exports.PostmanCapture = PostmanCapture;
