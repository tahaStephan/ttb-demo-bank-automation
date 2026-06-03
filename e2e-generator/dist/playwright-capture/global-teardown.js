"use strict";
// playwright-capture/global-teardown.ts
//
// CHANGELOG vs önceki sürüm:
//  [BUG-01] buildDynamicVariables(): yorum satırları (#), boş satırlar ve
//           "export VAR=val" formatı artık doğru işleniyor.
//           [FIX] Tırnak sıyrımı eqIdx bölünmesinden SONRA yapılıyor;
//           KEY="a=b=c" artık doğru "a=b=c" değerini üretiyor.
//  [BUG-02] dedupeKey(): aynı endpoint'in farklı status code'lu yanıtları
//           artık ayrı collection item'ı olarak korunuyor (METHOD PATH [STATUS]).
//  [BUG-03] autoFixData(): accountId, transactionId, customerId, iban, tckn,
//           vkn, cardnumber, pan, merchantid, terminalid alanları artık
//           {{ACCOUNT_ID}}, {{IBAN}} gibi Postman değişkenlerine dönüştürülüyor.
//           [FIX] sensitiveRule her iterasyona özel hesaplanıyor; iterasyonlar
//           arası değişken sızması giderildi.
//           [FIX] autoFixData çağrıları deep clone ile entry'yi mutate etmiyor.
//  [BUG-04] pseudoUuid() → crypto.randomUUID() ile kriptografik güvenli UUID.
//           [FIX] deterministicCollectionId() artık SHA-1(collectionName+date)
//           ile gerçekten deterministik UUID üretiyor; git diff kirlenmez.
//  [BUG-06] parseUrl(): query string içinde birden fazla "?" varsa artık
//           doğru işleniyor (.split('?').slice(1).join('?')).
//  [BUG-07] globalTeardown(): writeFileSync atarsa rmSync çalışmayabilirdi.
//           Artık try/finally ile cleanup garantileniyor.
//  [HC-01]  httpStatusText: 202, 206, 301, 302, 303, 307, 308, 408, 415,
//           500, 502, 503, 504 eklendi — banka API'larında yaygın.
//  [HC-02]  REPLACE_ME → appConfig.CAPTURE.RESOURCE_ID_DEFAULT_VALUE
//           (appConfig'de tanımlıysa), yoksa 'REPLACE_ME' fallback.
//  [HC-03]  formatFolderLabel(): "v1"/"v2" gibi version prefix'leri "Api V1"
//           yerine sadece klasör adını temiz bırakır; boşluk normalizasyonu.
//  [HC-04]  resolveFolderName(): /api/v1/accounts → "accounts" klasörü,
//           sürüm segmentleri (v\d+) atlanıyor.
//  [BANK-01] autoFixData(): banka hassas alanları Postman değişkenine çevriliyor.
//  [BANK-02] autoFixData(): null/boş alanlara banka-özel injection eklendi
//            (iban, tckn, tutar, amount, currency, doviz, swift, bic).
//            [FIX] currency default: appConfig → DEFAULT_CURRENCY env → 'TRY'.
//  [BANK-03] dedupeKey status-code aware; aynı endpoint farklı status → ayrı item.
//  [BANK-04] resolveFolderName() versiyonlama-aware (v1, v2 atlanıyor).
//  [BANK-06] autoFixData() hassas alanları işlerken ilgili endpoint description'ına
//            x-generate-tests hint'i inject ediliyor (soft-validation, iban, tckn).
//            [FIX] INVALID_IBAN_VALUE artık IBAN_COUNTRY_CODE env'den türetiliyor.
//            [FIX] INVALID_TCKN_VALUE artık INVALID_TCKN_VALUE env'den okunabiliyor.
//  [BANK-07] Authorization ve x-api-key header'ları PostmanCapture tarafında
//            zaten maskeleniyor; burada da toPostmanHeaders güvenceye alıyor.
//  [HC-NEW]  Koleksiyon adı appConfig.CAPTURE.COLLECTION_NAME veya env üzerinden
//            konfigüre edilebilir; artık sabit string değil.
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
exports.default = globalTeardown;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const node_crypto_1 = require("node:crypto");
const appConfig_1 = require("./appConfig");
const validators_1 = require("../e2e-generator/validators");
const BANKING_SENSITIVE_RULES = [
    { pattern: /^id$|accountid|account_id/, varName: 'ACCOUNT_ID' },
    { pattern: /transactionid|transaction_id/, varName: 'TRANSACTION_ID' },
    { pattern: /customerid|customer_id|client_?id|kunden_?id/, varName: 'CUSTOMER_ID' },
    { pattern: /userid|user_id|utilisateur_?id/, varName: 'USER_ID' },
    { pattern: /\biban\b|hesap_?no|bank_?account|rekening|kontonummer|compte/, varName: 'IBAN' },
    { pattern: /\btckn\b|tc_no|kimlik_no|national_?id|id_?number|cin_?no/, varName: 'TCKN' },
    { pattern: /\bvkn\b|vergi_?no|tax_?id|tax_?number|taxpayer_?id|vat_?number|vat_?id|fiscal_?id/, varName: 'VKN' },
    { pattern: /cardnumber|card_number|\bpan\b|card_?no|credit_?card|debit_?card/, varName: 'CARD_NUMBER' },
    { pattern: /merchantid|merchant_?id|merchant_?code|store_?id/, varName: 'MERCHANT_ID' },
    { pattern: /terminalid|terminal_?id|acquirer_?id|pos_?id/, varName: 'TERMINAL_ID' },
    { pattern: /reservationid|reservation_id|booking_?id|booking_?ref/, varName: 'RESERVATION_ID' },
    { pattern: /resourceid|resource_id/, varName: 'RESOURCE_ID' },
];
const BANKING_INJECTION_RULES = [
    { pattern: /\biban\b|hesap_?no|bank_?account|rekening|kontonummer|compte/, value: () => '{{IBAN}}' },
    { pattern: /\btckn\b|tc_no|kimlik_no|national_?id|id_?number/, value: () => '{{TCKN}}' },
    { pattern: /\bvkn\b|vergi_?no|tax_?id|tax_?number|vat_?number|fiscal_?id/, value: () => '{{VKN}}' },
    { pattern: /tutar|amount|miktar|montant|importe|betrag|monto/, value: () => appConfig_1.appConfig.CAPTURE?.INJECTION_DEFAULTS?.AMOUNT ?? '{{AMOUNT}}' },
    { pattern: /currency|doviz|para_birimi|devise|waehrung|moneda|valuta|moeda/, value: () => appConfig_1.appConfig.CAPTURE?.INJECTION_DEFAULTS?.CURRENCY ?? process.env.DEFAULT_CURRENCY ?? 'TRY' },
    { pattern: /swift|bic_code|swift_?code/, value: () => '{{SWIFT_BIC}}' },
    { pattern: /cardnumber|card_number|\bpan\b|card_?no|credit_?card/, value: () => '{{CARD_NUMBER}}' },
];
// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
// [BUG-04 FIX] Truly deterministic: collection name + YYYY-MM-DD → stable UUID.
// Same source data on the same day always produces the same _postman_id,
// so git diff stays clean. Falls back to randomUUID() only if hashing fails.
function deterministicCollectionId() {
    try {
        const collectionName = appConfig_1.appConfig.CAPTURE?.COLLECTION_NAME ?? 'Playwright Auto-Captured API Traffic';
        const dateStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
        const hash = (0, node_crypto_1.createHash)('sha1').update(`${collectionName}::${dateStr}`).digest('hex');
        // Format as RFC-4122 v5-style UUID (8-4-4-4-12)
        return [
            hash.slice(0, 8),
            hash.slice(8, 12),
            '5' + hash.slice(13, 16), // version 5
            '8' + hash.slice(17, 20), // variant bits
            hash.slice(20, 32),
        ].join('-');
    }
    catch {
        return (0, node_crypto_1.randomUUID)();
    }
}
/** [BUG-04] Item/response IDs use crypto.randomUUID(). */
function secureUuid() {
    return (0, node_crypto_1.randomUUID)();
}
function detectLanguage(body) {
    if (!body)
        return 'text';
    const t = body.trim();
    return t.startsWith('{') || t.startsWith('[') ? 'json' : 'text';
}
// [HC-01] Extended HTTP status text map — includes banking-relevant codes.
function httpStatusText(code) {
    const map = {
        200: 'OK',
        201: 'Created',
        202: 'Accepted',
        204: 'No Content',
        206: 'Partial Content',
        301: 'Moved Permanently',
        302: 'Found',
        303: 'See Other',
        307: 'Temporary Redirect',
        308: 'Permanent Redirect',
        400: 'Bad Request',
        401: 'Unauthorized',
        403: 'Forbidden',
        404: 'Not Found',
        405: 'Method Not Allowed',
        408: 'Request Timeout',
        409: 'Conflict',
        415: 'Unsupported Media Type',
        422: 'Unprocessable Entity',
        429: 'Too Many Requests',
        500: 'Internal Server Error',
        502: 'Bad Gateway',
        503: 'Service Unavailable',
        504: 'Gateway Timeout',
    };
    return map[code] ?? 'Unknown';
}
// [BANK-07] Mask Authorization and x-api-key at collection-build time as a
// second line of defence (PostmanCapture already masks at capture time).
function maskSensitiveHeaderValue(key, value) {
    const lower = key.toLowerCase();
    if (lower === 'authorization') {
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
function toPostmanHeaders(headers, omit = []) {
    const omitSet = new Set(omit.map((h) => h.toLowerCase()));
    return Object.entries(headers)
        .filter(([k]) => !omitSet.has(k.toLowerCase()))
        .map(([key, value]) => ({
        key,
        value: maskSensitiveHeaderValue(key, value),
        type: 'text',
    }));
}
// [BUG-06] Fixed: handles URLs with multiple "?" correctly.
function parseUrl(rawUrl) {
    const isBaseUrlTemplate = rawUrl.startsWith('{{BASE_URL}}');
    if (isBaseUrlTemplate) {
        const withoutBase = rawUrl.replace('{{BASE_URL}}', '');
        const questionIdx = withoutBase.indexOf('?');
        const pathPart = questionIdx >= 0 ? withoutBase.slice(0, questionIdx) : withoutBase;
        const queryStr = questionIdx >= 0 ? withoutBase.slice(questionIdx + 1) : '';
        const pathSegments = pathPart.split('/').filter(Boolean);
        const query = [];
        if (queryStr) {
            new URLSearchParams(queryStr).forEach((value, key) => query.push({ key, value }));
        }
        return {
            raw: rawUrl,
            host: ['{{BASE_URL}}'],
            path: pathSegments,
            ...(query.length > 0 ? { query } : {}),
        };
    }
    try {
        const parsed = new URL(rawUrl);
        const query = [];
        parsed.searchParams.forEach((value, key) => query.push({ key, value }));
        return {
            raw: rawUrl,
            protocol: parsed.protocol.replace(':', ''),
            host: parsed.hostname.split('.'),
            path: parsed.pathname.split('/').filter(Boolean),
            ...(query.length > 0 ? { query } : {}),
        };
    }
    catch {
        return { raw: rawUrl };
    }
}
function buildPostmanRequest(entry) {
    return {
        method: entry.request.method.toUpperCase(),
        header: toPostmanHeaders(entry.request.headers, appConfig_1.appConfig.CAPTURE.STRIP_HEADERS),
        url: parseUrl(entry.request.normalizedUrl),
        ...(entry.request.body
            ? {
                body: {
                    mode: 'raw',
                    raw: entry.request.body,
                    options: { raw: { language: detectLanguage(entry.request.body) } },
                },
            }
            : {}),
    };
}
function buildPostmanResponse(entry, originalRequest, itemName) {
    return {
        id: secureUuid(),
        name: `${itemName} – Example Response`,
        originalRequest,
        status: entry.response.statusText || httpStatusText(entry.response.status),
        code: entry.response.status,
        header: toPostmanHeaders(entry.response.headers),
        body: entry.response.body,
        _postman_previewlanguage: detectLanguage(entry.response.body),
    };
}
// [BUG-02 + BANK-03] dedupeKey now includes the HTTP status code so that
// the same endpoint with different responses (200 vs 422) is kept as separate
// collection items — giving generate_tests more scenario variety.
function dedupeKey(entry) {
    const pathOnly = entry.request.normalizedUrl.split('?')[0];
    return `${entry.request.method.toUpperCase()} ${pathOnly} [${entry.response.status}]`;
}
function buildItemName(entry) {
    const pathOnly = entry.request.normalizedUrl.split('?')[0];
    return `${entry.request.method.toUpperCase()} ${pathOnly} [${entry.response.status}]`;
}
// [HC-04 + BANK-04] Version-aware folder resolution.
// /api/v1/accounts/transfer → "accounts"
// /api/v2/transfers         → "transfers"
// External hostnames resolved via appConfig.CAPTURE.EXTERNAL_SERVICES.
function resolveFolderName(entry) {
    const req = entry.request;
    if (!req)
        return 'root';
    const normalizedUrl = req.normalizedUrl || '';
    if (!normalizedUrl)
        return 'root';
    if (!normalizedUrl.startsWith('{{BASE_URL}}')) {
        try {
            const parsed = new URL(normalizedUrl);
            const hostname = parsed.hostname.toLowerCase();
            const knownService = appConfig_1.appConfig.CAPTURE.EXTERNAL_SERVICES.find((s) => hostname.includes(s));
            if (knownService)
                return knownService;
            const parts = hostname.split('.');
            if (parts.length >= 2) {
                const part = parts[parts.length - 2];
                if (part !== undefined)
                    return part;
            }
            return hostname;
        }
        catch {
            return 'external';
        }
    }
    const pathOnly = normalizedUrl.replace('{{BASE_URL}}', '').split('?')[0] ?? '';
    const segments = pathOnly.split('/').filter(Boolean);
    if (segments.length === 0)
        return 'root';
    // Skip "api" prefix.
    let idx = 0;
    const firstSegment = segments[idx];
    if (firstSegment !== undefined && firstSegment.toLowerCase() === 'api')
        idx += 1;
    // [BANK-04] Skip version segments like v1, v2, v10.
    const currentSegment = segments[idx];
    if (currentSegment !== undefined && /^v\d+$/i.test(currentSegment))
        idx += 1;
    const targetSegment = segments[idx];
    return targetSegment !== undefined ? targetSegment.toLowerCase() : 'root';
}
// [HC-03] Cleaner folder label: strip version suffixes, normalize whitespace.
function formatFolderLabel(raw) {
    return raw
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .replace(/\s{2,}/g, ' ')
        .trim();
}
// ---------------------------------------------------------------------------
// [BUG-01] Fixed .env parser
// Handles: comments (#), blank lines, export keyword, values containing "=".
// ---------------------------------------------------------------------------
function buildDynamicVariables() {
    const vars = [
        { key: 'BASE_URL', value: appConfig_1.appConfig.TEST_BASE_URL, type: 'string' },
        {
            key: appConfig_1.appConfig.CAPTURE.RESOURCE_ID_KEY,
            // [HC-02] Use config-defined default if available, fall back to REPLACE_ME.
            value: appConfig_1.appConfig.CAPTURE.RESOURCE_ID_DEFAULT_VALUE ?? 'REPLACE_ME',
            type: 'string',
        },
    ];
    try {
        const envPath = path.join(process.cwd(), '.env');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf-8');
            for (const rawLine of envContent.split('\n')) {
                const line = rawLine.trim();
                // [BUG-01] Skip blank lines and comment lines.
                if (!line || line.startsWith('#'))
                    continue;
                // [BUG-01 FIX] Strip optional "export " prefix, then split on FIRST '='.
                // Preserve values that contain '=' (JWT tokens, base64, etc.).
                const stripped = line.replace(/^export\s+/, '');
                const eqIdx = stripped.indexOf('=');
                if (eqIdx < 1)
                    continue;
                const key = stripped.slice(0, eqIdx).trim();
                if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key))
                    continue; // invalid key
                // [BUG-01 FIX] Strip surrounding quotes AFTER splitting so
                // KEY="a=b=c" produces value "a=b=c", not '"a=b=c'.
                const rawValue = stripped.slice(eqIdx + 1).trim();
                const value = rawValue.replace(/^(['"])(.*)\1$/, '$2');
                if (!vars.find((v) => v.key === key)) {
                    vars.push({ key, value, type: 'string' });
                }
            }
        }
    }
    catch {
        // Non-fatal: .env might not exist in CI environments.
    }
    return vars;
}
// [HC-FIX] Single source of truth for invalid test values — derive from env/config
// so projects with different country codes or requirements can override.
const INVALID_IBAN_COUNTRY = process.env.IBAN_COUNTRY_CODE ?? 'TR';
const INVALID_IBAN_VALUE = `${INVALID_IBAN_COUNTRY}${'0'.repeat(24 - INVALID_IBAN_COUNTRY.length)}`;
const INVALID_TCKN_VALUE = process.env.INVALID_TCKN_VALUE ?? '99999999999';
function buildGenerateTestsHint(flags, status) {
    const hints = {};
    if (flags.hasSoftValidation) {
        hints['x-soft-validation'] = true;
        // Keeping this generic for backwards compatibility
        hints['x-soft-validation-field'] = 'valid';
    }
    if (status && status >= 400) {
        hints['x-status-error'] = true;
    }
    if (flags.hasIban) {
        hints['x-invalid-iban-value'] = INVALID_IBAN_VALUE;
    }
    if (flags.hasTckn) {
        hints['x-invalid-tckn-value'] = INVALID_TCKN_VALUE;
    }
    if (flags.hasAmount) {
        hints['x-fuzz-assert-valid-false-on-200'] = true;
    }
    if (Object.keys(hints).length === 0)
        return null;
    return `<!--x-generate-tests:${JSON.stringify(hints)}-->`;
}
// ---------------------------------------------------------------------------
// [BANK-01 + BANK-02 + BANK-03 + BUG-03] autoFixData
// Replaces sensitive banking fields with Postman variables and fills in
// sensible defaults for null/empty fields.
// Returns both the fixed object and a HintFlags summary.
//
// [VALIDATOR-01] Value-based detection: if a field's key doesn't match any
//   known banking pattern but its VALUE looks like an IBAN / TCKN / card
//   number / VKN (verified by algorithmic checksum), it is still captured
//   and replaced with the appropriate Postman variable.
// ---------------------------------------------------------------------------
/** Maps value-detected FieldType → hint flag setter. */
function applyValueDetectedFlags(fieldType, flags) {
    if (fieldType === 'iban')
        flags.hasIban = true;
    if (fieldType === 'tckn')
        flags.hasTckn = true;
    if (fieldType === 'amount')
        flags.hasAmount = true;
}
function autoFixData(obj, flags = { hasSoftValidation: false, hasIban: false, hasTckn: false, hasAmount: false }) {
    if (!obj || typeof obj !== 'object')
        return { result: obj, flags };
    if (Array.isArray(obj)) {
        const results = obj.map((item) => autoFixData(item, flags));
        results.forEach((r) => Object.assign(flags, r.flags));
        return { result: results.map((r) => r.result), flags };
    }
    const record = obj;
    for (const key of Object.keys(record)) {
        if (!Object.prototype.hasOwnProperty.call(record, key))
            continue;
        const lowerKey = key.toLowerCase();
        const value = record[key];
        // Lookup is scoped per-key; never bleeds between iterations.
        const sensitiveRule = BANKING_SENSITIVE_RULES.find((r) => r.pattern.test(lowerKey));
        // ── 1. Check banking sensitive patterns → replace with {{VAR}} ────────
        if (sensitiveRule && typeof value === 'string' && value.length > 0) {
            record[key] = `{{${sensitiveRule.varName}}}`;
            // Track hint flags for generate-tests.
            if (sensitiveRule.varName === 'IBAN')
                flags.hasIban = true;
            if (sensitiveRule.varName === 'TCKN')
                flags.hasTckn = true;
            continue;
        }
        // ── 1b. [VALIDATOR-01] Value-based detection for unrecognized keys ────
        //   If the key regex didn't match but the value itself looks like a
        //   known sensitive format (e.g., field named "recipientAccount" holding
        //   a valid IBAN), detect and replace it.
        if (!sensitiveRule && typeof value === 'string' && value.length > 4) {
            const detected = (0, validators_1.detectValueType)(value);
            if (detected.detectedType &&
                detected.confidence !== 'low' &&
                detected.isValid) {
                const postmanVar = validators_1.FIELD_TYPE_POSTMAN_VAR[detected.detectedType];
                if (postmanVar) {
                    if (process.env.DEBUG?.includes('postman-capture')) {
                        console.log(`[PostmanCapture] Value-based detection: "${key}" → ${detected.detectedType} (confidence: ${detected.confidence})`);
                    }
                    record[key] = `{{${postmanVar}}}`;
                    applyValueDetectedFlags(detected.detectedType, flags);
                    continue;
                }
            }
        }
        // ── 2. Fill null/empty with banking-aware defaults ────────────────────
        if (value === null || value === '') {
            // Check banking injection rules first.
            const bankingRule = BANKING_INJECTION_RULES.find((r) => r.pattern.test(lowerKey));
            if (bankingRule) {
                record[key] = bankingRule.value();
                if (lowerKey.includes('iban'))
                    flags.hasIban = true;
                if (lowerKey.includes('tckn'))
                    flags.hasTckn = true;
                if (/tutar|amount/.test(lowerKey))
                    flags.hasAmount = true;
                continue;
            }
            // Fallback to appConfig injection defaults.
            if (lowerKey.includes('date')) {
                record[key] = appConfig_1.appConfig.CAPTURE.INJECTION_DEFAULTS.DATE;
            }
            else if (lowerKey.includes('type')) {
                record[key] = appConfig_1.appConfig.CAPTURE.INJECTION_DEFAULTS.TYPE;
            }
            else if (lowerKey.includes('name')) {
                record[key] = appConfig_1.appConfig.CAPTURE.INJECTION_DEFAULTS.NAME;
            }
            else if (sensitiveRule) {
                // Sensitive field that is empty — use the variable template.
                record[key] = `{{${sensitiveRule.varName}}}`;
            }
            else {
                record[key] = appConfig_1.appConfig.CAPTURE.INJECTION_DEFAULTS.FALLBACK;
            }
            continue;
        }
        // ── 3. Recurse into nested objects ────────────────────────────────────
        if (typeof value === 'object') {
            const nested = autoFixData(value, flags);
            record[key] = nested.result;
            Object.assign(flags, nested.flags);
        }
        // ── 4. Detect soft-validation pattern (response has {valid: false}) ───
        if ((lowerKey === 'valid' && value === false) ||
            (lowerKey === 'success' && value === false) ||
            (lowerKey === 'iserror' && value === true) ||
            (lowerKey === 'status' && typeof value === 'string' && value.toLowerCase() === 'error') ||
            (lowerKey === 'errorcode' && value !== null && value !== 0 && value !== '')) {
            flags.hasSoftValidation = true;
        }
    }
    return { result: record, flags };
}
// ---------------------------------------------------------------------------
// Global teardown entry point
// ---------------------------------------------------------------------------
async function globalTeardown() {
    const tempDir = path.join(process.cwd(), appConfig_1.appConfig.CAPTURE.TEMP_DIR);
    const outputPath = path.join(process.cwd(), appConfig_1.appConfig.CAPTURE.OUTPUT_FILE);
    console.log('\n[PostmanCapture] ─── Global teardown starting ───');
    if (!fs.existsSync(tempDir)) {
        console.log('[PostmanCapture] No temp directory found — nothing to merge.');
        return;
    }
    // ── Read all shard files ────────────────────────────────────────────────
    const shardFiles = fs
        .readdirSync(tempDir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => path.join(tempDir, f));
    const allEntries = [];
    for (const file of shardFiles) {
        try {
            const entries = JSON.parse(fs.readFileSync(file, 'utf-8'));
            allEntries.push(...entries);
        }
        catch (err) {
            console.warn(`[PostmanCapture] Could not parse shard ${file}:`, err);
        }
    }
    // ── [BUG-02 + BANK-03] Dedupe by METHOD + PATH + STATUS ────────────────
    // Same endpoint with different status codes → separate collection items.
    const dedupedMap = new Map();
    allEntries.forEach((e) => dedupedMap.set(dedupeKey(e), e));
    const uniqueEntries = [...dedupedMap.values()];
    console.log(`[PostmanCapture] ${allEntries.length} total entries → ${uniqueEntries.length} unique after dedup.`);
    // ── Build folders ───────────────────────────────────────────────────────
    const folders = new Map();
    for (const entry of uniqueEntries) {
        const name = buildItemName(entry);
        const hintFlags = {
            hasSoftValidation: false,
            hasIban: false,
            hasTckn: false,
            hasAmount: false,
        };
        // Process request body through autoFixData (deep clone to avoid mutating the original entry).
        if (entry.request.body) {
            try {
                const parsed = JSON.parse(entry.request.body);
                const { result, flags } = autoFixData(JSON.parse(JSON.stringify(parsed)), hintFlags);
                entry.request.body = JSON.stringify(result, null, 2);
                Object.assign(hintFlags, flags);
            }
            catch {
                // Non-JSON body — leave as-is.
            }
        }
        // Also scan response body for soft-validation signals (read-only — no mutation).
        if (entry.response.body) {
            try {
                const parsed = JSON.parse(entry.response.body);
                const { flags } = autoFixData(JSON.parse(JSON.stringify(parsed)), hintFlags);
                Object.assign(hintFlags, flags);
            }
            catch {
                // Non-JSON response body.
            }
        }
        // [VALIDATOR-01] Run cross-field validation on request body and log warnings.
        if (entry.request.body) {
            try {
                const bodyForValidation = JSON.parse(entry.request.body);
                if (bodyForValidation && typeof bodyForValidation === 'object' && !Array.isArray(bodyForValidation)) {
                    const violations = (0, validators_1.validateCrossFields)(bodyForValidation);
                    for (const v of violations) {
                        console.warn(`[PostmanCapture] Cross-field ${v.severity}: ${v.rule} — ${v.message} (${name})`);
                    }
                }
            }
            catch {
                // Non-JSON body or parse error — skip cross-field validation.
            }
        }
        const postmanRequest = buildPostmanRequest(entry);
        const postmanResponse = buildPostmanResponse(entry, postmanRequest, name);
        // [BANK-06] Inject x-generate-tests hint into request description.
        const hint = buildGenerateTestsHint(hintFlags, entry.response.status);
        if (hint) {
            postmanRequest.description = hint;
        }
        const folderKey = resolveFolderName(entry);
        if (!folders.has(folderKey))
            folders.set(folderKey, []);
        folders.get(folderKey).push({ name, request: postmanRequest, response: [postmanResponse] });
    }
    // ── Assemble collection items ───────────────────────────────────────────
    const collectionItems = [];
    const rootItems = folders.get('root') ?? [];
    collectionItems.push(...rootItems);
    folders.delete('root');
    [...folders.keys()].sort().forEach((key) => {
        collectionItems.push({
            name: formatFolderLabel(key),
            item: folders.get(key).sort((a, b) => a.name.localeCompare(b.name)),
        });
    });
    const collection = {
        info: {
            name: appConfig_1.appConfig.CAPTURE?.COLLECTION_NAME ?? 'Playwright Auto-Captured API Traffic',
            description: `Generated by Playwright Network Interceptor on ${new Date().toISOString()}`,
            schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
            _postman_id: deterministicCollectionId(),
            version: '2.1.0',
        },
        item: collectionItems,
        variable: buildDynamicVariables(),
    };
    // [BUG-07] Guarantee temp dir cleanup even if writeFileSync throws.
    try {
        fs.writeFileSync(outputPath, JSON.stringify(collection, null, 2), 'utf-8');
        console.log(`[PostmanCapture] ✅  ${appConfig_1.appConfig.CAPTURE.OUTPUT_FILE} written (${uniqueEntries.length} items).`);
    }
    finally {
        try {
            fs.rmSync(tempDir, { recursive: true, force: true });
            console.log(`[PostmanCapture] 🗑  Temp dir cleaned up: ${tempDir}`);
        }
        catch (cleanupErr) {
            console.warn('[PostmanCapture] Could not clean up temp dir:', cleanupErr);
        }
    }
}
