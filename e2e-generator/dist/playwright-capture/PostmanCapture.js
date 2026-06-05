"use strict";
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
const mask_1 = require("./mask");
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
    pendingPromises = new Set();
    _responseListener;
    constructor(page, options = {}) {
        this.page = page;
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
        // [BUG-06 + FIX-07] Zero/negatifse 512 KB default; pozitifse en az 1 KB.
        const rawMax = options.maxBodyBytes ?? appConfig_1.appConfig.CAPTURE.MAX_BODY_BYTES;
        this.maxBodyBytes = rawMax > 0 ? Math.max(rawMax, 1024) : 512 * 1024;
        // [CHG-11] Default artık true.
        this.captureFailedRequests =
            options.captureFailedRequests ??
                appConfig_1.appConfig.CAPTURE.CAPTURE_FAILED_REQUESTS ??
                true;
        this.resourceTypes = new Set(options.resourceTypes ??
            appConfig_1.appConfig.CAPTURE.RESOURCE_TYPES ??
            ['fetch', 'xhr']);
        this.pendingTimeoutMs =
            options.pendingTimeoutMs ??
                appConfig_1.appConfig.CAPTURE.PENDING_TIMEOUT_MS ??
                5_000;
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
            return url.replace(this.baseUrl, 'BASE_URL');
        }
        return url;
    }
    // [FIX-03] Aynı isimli header'lar (özellikle Set-Cookie) artık ezilmiyor;
    // tekrarlı değerler ", " ile birleştiriliyor. Maskeleme ./mask'tan geliyor.
    _headersToObject(headers) {
        const out = {};
        for (const h of headers) {
            const masked = (0, mask_1.maskSensitiveHeaderValue)(h.name, h.value);
            out[h.name] = h.name in out ? `${out[h.name]}, ${masked}` : masked;
        }
        return out;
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
            try {
                return JSON.stringify(JSON.parse(text), null, 2);
            }
            catch {
                return text;
            }
        }
        catch (err) {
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
            if (!this.resourceTypes.has(request.resourceType()))
                return;
            if (this._shouldExclude(request.url()))
                return;
            if (!this.captureFailedRequests && response.status() >= 400)
                return;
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
     * [BANK-05 + FIX-02] Awaits all in-flight body reads with a configurable
     * timeout. Guard timer artık clearTimeout + unref ile temizleniyor; böylece
     * okumalar zamanında biterse event loop boş yere açık kalmıyor.
     *
     * NOT: Geç gelen response'larda entry kaybını önlemek için fixtures.ts'te
     * removeListener() bu fonksiyondan ÖNCE çağrılır (yeni okuma başlamaz,
     * uçuştakiler drain edilir).
     */
    async waitForPending() {
        if (this.pendingPromises.size === 0)
            return;
        let timer;
        const timeout = new Promise((resolve) => {
            timer = setTimeout(resolve, this.pendingTimeoutMs);
            // Guard timer Node event loop'unu tek başına ayakta tutmasın.
            timer.unref?.();
        });
        try {
            await Promise.race([Promise.allSettled(this.pendingPromises), timeout]);
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    }
    /** Surgically removes only this instance's response listener. Idempotent. */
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
        // [BUG-04] Cryptographically secure UUID to ensure uniqueness across workers.
        const safeId = testId.replace(/[^a-zA-Z0-9_-]/g, '_');
        const uniqueSuffix = (0, node_crypto_1.randomUUID)().replace(/-/g, '').slice(0, 8);
        const filePath = path.join(this.tempDir, `${safeId}_${uniqueSuffix}.json`);
        fs.writeFileSync(filePath, JSON.stringify(this.entries, null, 2), 'utf-8');
    }
}
exports.PostmanCapture = PostmanCapture;
