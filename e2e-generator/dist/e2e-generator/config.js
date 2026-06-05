"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FAKER_AVATAR_PATTERN = exports.FAKER_AGE_PATTERN = exports.FAKER_PASSWORD_PATTERN = exports.FAKER_USERNAME_PATTERN = exports.FAKER_NAME_KEY_PATTERN = exports.FAKER_EMAIL_KEY_PATTERN = exports.DATE_KEY_PATTERN = exports.FAKER_ACCOUNT_NUMBER = exports.FAKER_BRANCH_CODE = exports.FAKER_REFERENCE = exports.FAKER_MERCHANT_ID = exports.FAKER_TRANSACTION_TYPE = exports.FAKER_ACCOUNT_TYPE = exports.FAKER_VKN = exports.FAKER_SWIFT_BIC = exports.FAKER_AVATAR = exports.FAKER_AGE = exports.FAKER_PASSWORD = exports.FAKER_USERNAME = exports.FAKER_TCKN = exports.FAKER_IP = exports.FAKER_UUID = exports.FAKER_COMPANY = exports.FAKER_PHONE = exports.FAKER_ADDRESS = exports.FAKER_COUNTRY = exports.FAKER_CITY = exports.FAKER_DATE_PAST = exports.FAKER_DATE_FUTURE = exports.FAKER_CURRENCY = exports.FAKER_AMOUNT = exports.FAKER_IBAN = exports.FAKER_CREDIT_CARD = exports.FAKER_NUMBER = exports.FAKER_WORD = exports.FAKER_NAME = exports.FAKER_EMAIL = exports.OVERSIZED_PAYLOAD_TOKEN = exports.DYNAMIC_FUTURE_END_DATE_TOKEN = exports.DYNAMIC_FUTURE_START_DATE_TOKEN = exports.DYNAMIC_FUTURE_DATE_TOKEN = exports.HINTS_MAX_PAYLOAD_LENGTH = exports.HINTS_END = exports.HINTS_START = exports.STATUS_CODES = exports.TEST_DATA_CONFIG = exports.SQLI_FUZZ_PAYLOAD = exports.XSS_FUZZ_PAYLOAD = exports.SQLI_FUZZ_PAYLOADS = exports.XSS_FUZZ_PAYLOADS = void 0;
exports.generationSettings = exports.KNOWN_DUMMY_UUIDS = exports.ID_OR_UUID_KEY_PATTERN = exports.TAX_KEY_PATTERN = exports.IBAN_KEY_PATTERN = exports.TCKN_KEY_PATTERN = exports.PHONE_KEY_PATTERN = exports.EMAIL_KEY_PATTERN = exports.FAKER_ACCOUNT_NUMBER_PATTERN = exports.FAKER_BRANCH_CODE_PATTERN = exports.FAKER_REFERENCE_PATTERN = exports.FAKER_MERCHANT_ID_PATTERN = exports.FAKER_TRANSACTION_TYPE_PATTERN = exports.FAKER_ACCOUNT_TYPE_PATTERN = exports.FAKER_VKN_PATTERN = exports.FAKER_SWIFT_BIC_PATTERN = exports.FAKER_TCKN_PATTERN = exports.FAKER_IP_PATTERN = exports.FAKER_UUID_PATTERN = exports.FAKER_COMPANY_PATTERN = exports.FAKER_PHONE_PATTERN = exports.FAKER_ADDRESS_PATTERN = exports.FAKER_COUNTRY_PATTERN = exports.FAKER_CITY_PATTERN = exports.FAKER_DATE_PAST_PATTERN = exports.FAKER_DATE_FUTURE_PATTERN = exports.FAKER_CURRENCY_PATTERN = exports.FAKER_AMOUNT_PATTERN = exports.FAKER_IBAN_PATTERN = exports.FAKER_CREDIT_CARD_PATTERN = void 0;
exports.pickFuzzPayload = pickFuzzPayload;
exports.extractHintsPayload = extractHintsPayload;
exports.parseHintBoolean = parseHintBoolean;
exports.parseHintString = parseHintString;
exports.parseHintInteger = parseHintInteger;
exports.parseHintStatuses = parseHintStatuses;
exports.parseHintMethods = parseHintMethods;
exports.normalizeItemHints = normalizeItemHints;
exports.parseItemHints = parseItemHints;
exports.inferSoftValidationFieldFromScript = inferSoftValidationFieldFromScript;
exports.inferSoftValidationFieldFromSampleResponses = inferSoftValidationFieldFromSampleResponses;
exports.inferRuntimeHints = inferRuntimeHints;
exports.XSS_FUZZ_PAYLOADS = [
    '<script>alert(1)</script>',
    '"><img src=x onerror=alert(1)>',
    'javascript:alert(document.domain)',
    "'><svg onload=alert(1)>",
];
exports.SQLI_FUZZ_PAYLOADS = [
    "' OR 1=1 --",
    '1; DROP TABLE users --',
    "' UNION SELECT null,null,null --",
    "admin'--",
];
exports.XSS_FUZZ_PAYLOAD = exports.XSS_FUZZ_PAYLOADS[0];
exports.SQLI_FUZZ_PAYLOAD = exports.SQLI_FUZZ_PAYLOADS[0];
function pickFuzzPayload(payloads) {
    if (payloads.length === 0)
        return '';
    return payloads[Math.floor(Math.random() * payloads.length)];
}
exports.TEST_DATA_CONFIG = {
    phonePrefix: process.env.PHONE_COUNTRY_PREFIX || '+90',
    phoneDigits: (() => { const v = Number.parseInt(process.env.PHONE_DIGIT_COUNT ?? '', 10); return Number.isNaN(v) ? 10 : v; })(),
    guestCountMin: (() => { const v = Number.parseInt(process.env.GUEST_COUNT_MIN ?? '', 10); return Number.isNaN(v) ? 1 : v; })(),
    guestCountMax: (() => { const v = Number.parseInt(process.env.GUEST_COUNT_MAX ?? '', 10); return Number.isNaN(v) ? 8 : v; })(),
    reservationStartOffset: (() => { const v = Number.parseInt(process.env.RESERVATION_START_OFFSET_DAYS ?? '', 10); return Number.isNaN(v) ? 60 : v; })(),
    reservationEndOffset: (() => { const v = Number.parseInt(process.env.RESERVATION_END_OFFSET_DAYS ?? '', 10); return Number.isNaN(v) ? 65 : v; })(),
    seedStartOffset: (() => { const v = Number.parseInt(process.env.SEED_START_OFFSET_DAYS ?? '', 10); return Number.isNaN(v) ? 30 : v; })(),
    seedEndOffset: (() => { const v = Number.parseInt(process.env.SEED_END_OFFSET_DAYS ?? '', 10); return Number.isNaN(v) ? 31 : v; })(),
    fakeDateFutureMin: (() => { const v = Number.parseInt(process.env.FAKER_DATE_FUTURE_MIN_DAYS ?? '', 10); return Number.isNaN(v) ? 30 : v; })(),
    fakeDateFutureMax: (() => { const v = Number.parseInt(process.env.FAKER_DATE_FUTURE_MAX_DAYS ?? '', 10); return Number.isNaN(v) ? 60 : v; })(),
    fakeDatePastMin: (() => { const v = Number.parseInt(process.env.FAKER_DATE_PAST_MIN_DAYS ?? '', 10); return Number.isNaN(v) ? 1 : v; })(),
    fakeDatePastMax: (() => { const v = Number.parseInt(process.env.FAKER_DATE_PAST_MAX_DAYS ?? '', 10); return Number.isNaN(v) ? 15 : v; })(),
    fakerNumberMin: (() => { const v = Number.parseInt(process.env.FAKER_NUMBER_MIN ?? '', 10); return Number.isNaN(v) ? 1 : v; })(),
    fakerNumberMax: (() => { const v = Number.parseInt(process.env.FAKER_NUMBER_MAX ?? '', 10); return Number.isNaN(v) ? 1000 : v; })(),
    reservationEndpointCandidates: (process.env.RESERVATION_ENDPOINT_CANDIDATES
        || '/api/admin/reservations,/api/reservations,/api/my-reservations')
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean),
    createReservationEndpoint: process.env.CREATE_RESERVATION_ENDPOINT || '/api/create-reservation',
    transactionEndpointCandidates: (process.env.TRANSACTION_ENDPOINT_CANDIDATES
        || '/api/transactions,/api/v1/transactions,/api/banking/transactions')
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean),
    accountEndpointCandidates: (process.env.ACCOUNT_ENDPOINT_CANDIDATES
        || '/api/accounts,/api/v1/accounts,/api/banking/accounts')
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean),
    ibanCountryCode: process.env.IBAN_COUNTRY_CODE || 'TR',
    ibanBankCode: process.env.IBAN_BANK_CODE || '00062',
    fakerAmountMin: (() => { const v = Number.parseFloat(process.env.FAKER_AMOUNT_MIN ?? ''); return Number.isNaN(v) ? 10 : v; })(),
    fakerAmountMax: (() => { const v = Number.parseFloat(process.env.FAKER_AMOUNT_MAX ?? ''); return Number.isNaN(v) ? 500000 : v; })(),
    oversizedPayloadSize: Number.parseInt(process.env.OVERSIZED_PAYLOAD_SIZE ?? '', 10) || 3000,
    dummyCredentials: {
        username: process.env.TEST_USERNAME || 'dummy_user',
        password: process.env.TEST_PASSWORD || 'dummy_pass',
    },
};
exports.STATUS_CODES = {
    success: [200, 201, 204],
    validation: [400, 422],
    auth: [401, 403],
    notFound: [404],
    methodNotAllowed: [405],
    payloadTooLarge: [413],
    defaultNegative: {
        adaptive: [200, 201, 400, 401, 404, 422],
        strict: [400, 404, 422],
        softValidation: [200, 201, 400, 404, 422],
    },
    fuzz: {
        adaptive: [200, 201, 400, 401, 403, 422],
        strict: [400, 401, 403, 422],
    },
    pathTraversal: {
        adaptive: [200, 201, 400, 401, 403, 404, 422],
        strict: [400, 401, 403, 404, 422],
    },
    oversized: {
        adaptive: [200, 201, 400, 401, 403, 404, 413, 422],
        strict: [400, 401, 403, 404, 413, 422],
    },
    methodGuard: {
        adaptive: [200, 201, 400, 401, 403, 404, 405, 422],
        strict: [400, 401, 404, 405],
    },
    invalidJwt: {
        adaptive: [200, 201, 400, 401, 403],
        strict: [400, 401, 403],
    },
    malformedJson: {
        adaptive: [200, 201, 400, 401, 403, 422],
        strict: [400, 401, 403, 422],
    },
    defaultScenarioFallback: [400, 401, 422],
    smartDeleteExpected: [200, 204],
    compatibilityFallback: {
        withAuth: [400, 401, 403, 404, 422],
        noAuth: [400, 422],
    },
    relaxedStrict400: [200, 400, 422],
    retryNotFound: [200, 404],
    createVariant: [200, 201, 400, 401, 403, 422],
    checksumInvalid: {
        adaptive: [200, 201, 400, 422],
        strict: [400, 422],
    },
    crossField: {
        adaptive: [200, 201, 400, 422],
        strict: [400, 422],
    },
    amountBoundary: {
        adaptive: [200, 201, 400, 422],
        strict: [400, 422],
    },
};
exports.HINTS_START = '<!--x-generate-tests:';
exports.HINTS_END = '-->';
exports.HINTS_MAX_PAYLOAD_LENGTH = 4096;
function extractHintsPayload(desc) {
    const text = String(desc ?? '');
    const start = text.indexOf(exports.HINTS_START);
    if (start === -1)
        return '';
    const payloadStart = start + exports.HINTS_START.length;
    const end = text.indexOf(exports.HINTS_END, payloadStart);
    if (end === -1)
        return '';
    const payload = text.slice(payloadStart, end).trim();
    if (payload.length < 2)
        return '';
    if (payload[0] !== '{' || payload[payload.length - 1] !== '}')
        return '';
    if (payload.length > exports.HINTS_MAX_PAYLOAD_LENGTH)
        return '';
    return payload;
}
function parseHintBoolean(value, fallback = false) {
    if (typeof value === 'boolean')
        return value;
    const normalized = String(value ?? '').trim().toLowerCase();
    if (!normalized)
        return fallback;
    if (['true', '1', 'yes', 'y', 'on'].includes(normalized))
        return true;
    if (['false', '0', 'no', 'n', 'off'].includes(normalized))
        return false;
    return fallback;
}
function parseHintString(value, fallback = '') {
    const normalized = String(value ?? '').trim();
    return normalized || fallback;
}
function parseHintInteger(value, options = {}) {
    const { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER, fallback = 0 } = options;
    const parsed = Number(value);
    if (!Number.isInteger(parsed))
        return fallback;
    if (parsed < min || parsed > max)
        return fallback;
    return parsed;
}
function parseHintStatuses(candidate) {
    if (!Array.isArray(candidate))
        return null;
    const parsed = [];
    for (const entry of candidate) {
        const status = Number(entry);
        if (!Number.isInteger(status) || status < 100 || status > 599)
            continue;
        if (parsed.includes(status))
            continue;
        parsed.push(status);
    }
    return parsed.length > 0 ? parsed : null;
}
function parseHintMethods(candidate) {
    if (!Array.isArray(candidate))
        return null;
    const allowed = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
    const parsed = [];
    for (const entry of candidate) {
        const method = String(entry ?? '').trim().toUpperCase();
        if (!method || !allowed.has(method))
            continue;
        if (parsed.includes(method))
            continue;
        parsed.push(method);
    }
    return parsed.length > 0 ? parsed : null;
}
function normalizeItemHints(rawHints) {
    const source = rawHints && typeof rawHints === 'object' && !Array.isArray(rawHints)
        ? rawHints
        : {};
    const normalized = { ...source };
    const booleanHintKeys = [
        'x-soft-validation',
        'x-fuzz-assert-valid-false-on-200',
        'x-skip-phone-negative',
        'x-disable-auto-negative-tests',
        'x-skip-xss-fuzz',
        'x-skip-sqli-fuzz',
        'x-skip-path-traversal',
        'x-skip-oversized-payload',
        'x-skip-method-guard',
        'x-skip-invalid-jwt-negative',
    ];
    for (const key of booleanHintKeys) {
        if (!Object.prototype.hasOwnProperty.call(source, key))
            continue;
        normalized[key] = parseHintBoolean(source[key], false);
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-soft-validation-field')) {
        normalized['x-soft-validation-field'] = parseHintString(source['x-soft-validation-field'], 'valid');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-invalid-email-value')) {
        normalized['x-invalid-email-value'] = parseHintString(source['x-invalid-email-value'], 'bad-email-format');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-invalid-phone-value')) {
        normalized['x-invalid-phone-value'] = parseHintString(source['x-invalid-phone-value'], 'invalid-phone');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-invalid-tckn-value')) {
        normalized['x-invalid-tckn-value'] = parseHintString(source['x-invalid-tckn-value'], '99999999999');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-invalid-iban-value')) {
        normalized['x-invalid-iban-value'] = parseHintString(source['x-invalid-iban-value'], 'TR0000000000000000000000');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-invalid-tax-value')) {
        normalized['x-invalid-tax-value'] = parseHintString(source['x-invalid-tax-value'], '0000000000');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-xss-payload')) {
        normalized['x-xss-payload'] = parseHintString(source['x-xss-payload'], exports.XSS_FUZZ_PAYLOAD);
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-sqli-payload')) {
        normalized['x-sqli-payload'] = parseHintString(source['x-sqli-payload'], exports.SQLI_FUZZ_PAYLOAD);
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-path-traversal-payload')) {
        normalized['x-path-traversal-payload'] = parseHintString(source['x-path-traversal-payload'], '../../../etc/passwd');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-path-traversal-forbidden-substring')) {
        normalized['x-path-traversal-forbidden-substring'] = parseHintString(source['x-path-traversal-forbidden-substring'], '/etc/passwd');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-invalid-jwt-token-value')) {
        normalized['x-invalid-jwt-token-value'] = parseHintString(source['x-invalid-jwt-token-value'], 'Bearer invalid_token_123');
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-fuzz-max-string-paths')) {
        normalized['x-fuzz-max-string-paths'] = parseHintInteger(source['x-fuzz-max-string-paths'], {
            min: 1,
            max: 500,
            fallback: 50,
        });
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-negative-max-scenarios')) {
        normalized['x-negative-max-scenarios'] = parseHintInteger(source['x-negative-max-scenarios'], {
            min: 1,
            max: 5000,
            fallback: 500,
        });
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-fuzz-expected-statuses')) {
        const parsed = parseHintStatuses(source['x-fuzz-expected-statuses']);
        if (parsed)
            normalized['x-fuzz-expected-statuses'] = parsed;
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-method-guard-expected-statuses')) {
        const parsed = parseHintStatuses(source['x-method-guard-expected-statuses']);
        if (parsed)
            normalized['x-method-guard-expected-statuses'] = parsed;
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-method-guard-methods')) {
        const parsed = parseHintMethods(source['x-method-guard-methods']);
        if (parsed)
            normalized['x-method-guard-methods'] = parsed;
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-invalid-jwt-expected-statuses')) {
        const parsed = parseHintStatuses(source['x-invalid-jwt-expected-statuses']);
        if (parsed)
            normalized['x-invalid-jwt-expected-statuses'] = parsed;
    }
    // [BUG-FIX] Bağımsız path-traversal ve oversized status hint'leri
    if (Object.prototype.hasOwnProperty.call(source, 'x-path-traversal-expected-statuses')) {
        const parsed = parseHintStatuses(source['x-path-traversal-expected-statuses']);
        if (parsed)
            normalized['x-path-traversal-expected-statuses'] = parsed;
    }
    if (Object.prototype.hasOwnProperty.call(source, 'x-oversized-expected-statuses')) {
        const parsed = parseHintStatuses(source['x-oversized-expected-statuses']);
        if (parsed)
            normalized['x-oversized-expected-statuses'] = parsed;
    }
    return normalized;
}
function parseItemHints(item) {
    const desc = String(item?.description || item?.request?.description || '');
    const payload = extractHintsPayload(desc);
    if (!payload)
        return {};
    try {
        return normalizeItemHints(JSON.parse(payload));
    }
    catch {
        const name = String(item?.name ?? '').trim() || 'unknown';
        console.warn(`[WARN] "${name}" icin x-generate-tests ipuclari ayristirilamadi: ${payload}`);
        return {};
    }
}
exports.DYNAMIC_FUTURE_DATE_TOKEN = '__COPILOT_FUTURE_DATE__';
exports.DYNAMIC_FUTURE_START_DATE_TOKEN = '__COPILOT_FUTURE_START_DATE__';
exports.DYNAMIC_FUTURE_END_DATE_TOKEN = '__COPILOT_FUTURE_END_DATE__';
exports.OVERSIZED_PAYLOAD_TOKEN = '__COPILOT_OVERSIZED_PAYLOAD__';
exports.FAKER_EMAIL = '__COPILOT_FAKER_EMAIL__';
exports.FAKER_NAME = '__COPILOT_FAKER_NAME__';
exports.FAKER_WORD = '__COPILOT_FAKER_WORD__';
exports.FAKER_NUMBER = '__COPILOT_FAKER_NUMBER__';
exports.FAKER_CREDIT_CARD = '__COPILOT_FAKER_CREDIT_CARD__';
exports.FAKER_IBAN = '__COPILOT_FAKER_IBAN__';
exports.FAKER_AMOUNT = '__COPILOT_FAKER_AMOUNT__';
exports.FAKER_CURRENCY = '__COPILOT_FAKER_CURRENCY__';
exports.FAKER_DATE_FUTURE = '__COPILOT_FAKER_DATE_FUTURE__';
exports.FAKER_DATE_PAST = '__COPILOT_FAKER_DATE_PAST__';
exports.FAKER_CITY = '__COPILOT_FAKER_CITY__';
exports.FAKER_COUNTRY = '__COPILOT_FAKER_COUNTRY__';
exports.FAKER_ADDRESS = '__COPILOT_FAKER_ADDRESS__';
exports.FAKER_PHONE = '__COPILOT_FAKER_PHONE__';
exports.FAKER_COMPANY = '__COPILOT_FAKER_COMPANY__';
exports.FAKER_UUID = '__COPILOT_FAKER_UUID__';
exports.FAKER_IP = '__COPILOT_FAKER_IP__';
exports.FAKER_TCKN = '__COPILOT_FAKER_TCKN__';
exports.FAKER_USERNAME = '__COPILOT_FAKER_USERNAME__';
exports.FAKER_PASSWORD = '__COPILOT_FAKER_PASSWORD__';
exports.FAKER_AGE = '__COPILOT_FAKER_AGE__';
exports.FAKER_AVATAR = '__COPILOT_FAKER_AVATAR__';
exports.FAKER_SWIFT_BIC = '__COPILOT_FAKER_SWIFT_BIC__';
exports.FAKER_VKN = '__COPILOT_FAKER_VKN__';
exports.FAKER_ACCOUNT_TYPE = '__COPILOT_FAKER_ACCOUNT_TYPE__';
exports.FAKER_TRANSACTION_TYPE = '__COPILOT_FAKER_TRANSACTION_TYPE__';
exports.FAKER_MERCHANT_ID = '__COPILOT_FAKER_MERCHANT_ID__';
exports.FAKER_REFERENCE = '__COPILOT_FAKER_REFERENCE__';
exports.FAKER_BRANCH_CODE = '__COPILOT_FAKER_BRANCH_CODE__';
exports.FAKER_ACCOUNT_NUMBER = '__COPILOT_FAKER_ACCOUNT_NUMBER__';
exports.DATE_KEY_PATTERN = /(date|start|end|tarih|fecha|datum|data|дата)/i;
exports.FAKER_EMAIL_KEY_PATTERN = /(mail|email|eposta|correo|e_mail|emailaddress)/i;
exports.FAKER_NAME_KEY_PATTERN = /(name|fullname|full_name|first|last|surname|ad|soyad|isim|nombre|nom|nachname|vorname|nome)/i;
exports.FAKER_USERNAME_PATTERN = /(username|uname|kullanici_?adi|login_?name|loginname|account_?name)/i;
exports.FAKER_PASSWORD_PATTERN = /(password|pass|pwd|sifre|parola|passwd|passwort|mot_?de_?passe|contrasena)/i;
exports.FAKER_AGE_PATTERN = /(age|yas|edad|alter|age_?years)/i;
exports.FAKER_AVATAR_PATTERN = /(avatar|image|profile_?pic|foto|photo|picture|thumbnail)/i;
exports.FAKER_CREDIT_CARD_PATTERN = /(card|cc|pan|credit_?card|kart_?no|card_?number|cardno|debit_?card|card_?pan|masked_?pan|primary_?account_?number|issuer_?card|kart_?numara|kartno|kredi_?kart)/i;
exports.FAKER_IBAN_PATTERN = /(iban|account_?no|bank_?account|hesap_?no|compte|kontonummer|rekening|alacakli_?hesap|beneficiary_?account|sender_?account|receiver_?account|creditor_?account|debtor_?account|remittance_?account|source_?iban|target_?iban|from_?iban|to_?iban|payer_?iban|payee_?iban)/i;
exports.FAKER_AMOUNT_PATTERN = /(amount|balance|price|total|subtotal|tax|fee|tutar|fiyat|miktar|montant|importe|betrag|monto|valor|prix|prezzo|komisyon|commission|masraf|charge|interest|faiz|bakiye|alacak|borc|credit_?amount|debit_?amount|net_?amount|gross_?amount|installment|taksit|vade_?tutari)/i;
exports.FAKER_CURRENCY_PATTERN = /(currency|money_?type|para_?birimi|devise|waehrung|moneda|valuta|moeda|currency_?code|iso_?currency)/i;
exports.FAKER_DATE_FUTURE_PATTERN = /(checkout|departure|end_?date|expire|valid_?until|donus|bitis|expiry|expiration|valid_?thru|valid_?to)/i;
exports.FAKER_DATE_PAST_PATTERN = /(checkin|arrival|start_?date|birth|created_?at|dob|dogum|baslangic|issued_?at|issue_?date|born_?at)/i;
exports.FAKER_CITY_PATTERN = /(city|town|sehir|ilce|ciudad|ville|stadt|citta|cidade)/i;
exports.FAKER_COUNTRY_PATTERN = /(country|nation|ulke|pais|pays|land|paese)/i;
exports.FAKER_ADDRESS_PATTERN = /(address|street|location|zip|postal|adres|cadde|sokak|direccion|adresse|strasse|indirizzo|endereco)/i;
exports.FAKER_PHONE_PATTERN = /(phone|mobile|cell|tel|contact_?no|telefon|cep|gsm|phone_?number|phone_?no|msisdn)/i;
exports.FAKER_COMPANY_PATTERN = /(company|org|business|employer|sirket|firma|empresa|societe|unternehmen|azienda|empresa)/i;
exports.FAKER_UUID_PATTERN = /(uuid|guid|\bid\b|token)/i;
exports.FAKER_IP_PATTERN = /(ip_?address|client_?ip|ip_?addr|remote_?addr|source_?ip)/i;
exports.FAKER_TCKN_PATTERN = /(tckn|tc_?no|identity|kimlik|national_?id|id_?number|cin_?no|tc_?kimlik|citizen_?id|personal_?id|id_?no|nufus_?cuzdani|bireysel_?id|individual_?id)/i;
exports.FAKER_SWIFT_BIC_PATTERN = /(swift|bic|swift_?bic|bic_?code|swift_?code|correspondent_?bank|muhabir_?banka|intermediary_?bank|routing_?code)/i;
exports.FAKER_VKN_PATTERN = /(vkn|vergi_?no|tax_?id|vergino|tax_?number|taxpayer_?id|vat_?number|vat_?id|fiscal_?id|vergi_?kimlik|tax_?registration|tax_?payer|tax_?code|matrah)/i;
exports.FAKER_ACCOUNT_TYPE_PATTERN = /(account_?type|hesap_?turu|hesap_?tipi|tipo_?cuenta|type_?compte|kontenart|account_?category)/i;
exports.FAKER_TRANSACTION_TYPE_PATTERN = /(transaction_?type|islem_?turu|transfer_?type|tipo_?transaccion|type_?transaction|payment_?type|transfer_?method)/i;
exports.FAKER_MERCHANT_ID_PATTERN = /(merchant_?id|terminal_?id|pos_?id|isyeri_?no|acquirer_?id|merchant_?code|store_?id)/i;
exports.FAKER_REFERENCE_PATTERN = /(reference|ref_?no|dekont|receipt|transaction_?ref|transfer_?ref|islem_?referans|sira_?no|seq_?no)/i;
exports.FAKER_BRANCH_CODE_PATTERN = /(branch|sube|sube_?kodu|branch_?code|branch_?no|filiale|sucursal|agence)/i;
exports.FAKER_ACCOUNT_NUMBER_PATTERN = /(hesap_?numarasi|account_?number|acc_?no|acc_?number|rekening_?nummer)/i;
exports.EMAIL_KEY_PATTERN = /(mail|email|eposta)/i;
exports.PHONE_KEY_PATTERN = /(phone|telefon|cep|gsm)/i;
exports.TCKN_KEY_PATTERN = /(tckn|tc_?no|identity|kimlik)/i;
exports.IBAN_KEY_PATTERN = /(iban|hesap_?no)/i;
exports.TAX_KEY_PATTERN = /(vergi|tax)/i;
exports.ID_OR_UUID_KEY_PATTERN = /(id|uuid)/i;
exports.KNOWN_DUMMY_UUIDS = new Set([
    '00000000-0000-4000-8000-000000000000',
    '00000000-0000-0000-0000-000000000000',
]);
exports.generationSettings = {
    runtimeStatusMode: 'adaptive',
    adminIdRefresh: true,
};
function inferSoftValidationFieldFromScript(scriptText) {
    const script = String(scriptText ?? '');
    const SOFT_VALIDATION_FIELD_RE = /valid|success|result/i;
    const explicitFalseMatch = script.match(/pm\.expect\(\s*jsonData\.([A-Za-z_$][\w$]*)\s*\)\.to\.eql\(\s*false\s*\)/);
    if (explicitFalseMatch?.[1]) {
        const field = explicitFalseMatch[1];
        if (SOFT_VALIDATION_FIELD_RE.test(field))
            return field;
        return '';
    }
    const m = script.match(/jsonData\.(valid|isValid|success|isSuccess|result|isResult)\b/);
    return m ? m[1] : '';
}
function inferSoftValidationFieldFromSampleResponses(item) {
    const responseItems = Array.isArray(item?.response) ? item.response : [];
    for (const responseItem of responseItems) {
        try {
            const parsed = JSON.parse(String(responseItem?.body ?? ''));
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.valid === 'boolean') {
                return 'valid';
            }
        }
        catch {
            continue;
        }
    }
    return '';
}
function inferRuntimeHints(item, explicitHints = {}) {
    if (Object.prototype.hasOwnProperty.call(explicitHints, 'x-soft-validation'))
        return {};
    const scriptText = Array.isArray(item?.event)
        ? item.event.filter((e) => e?.listen === 'test').map((e) => e?.script?.exec?.join('\n') ?? '').join('\n')
        : '';
    const inferredField = inferSoftValidationFieldFromScript(scriptText) || inferSoftValidationFieldFromSampleResponses(item);
    if (!inferredField)
        return {};
    const inferred = {
        'x-soft-validation': true,
        'x-soft-validation-field': inferredField,
    };
    if (!Object.prototype.hasOwnProperty.call(explicitHints, 'x-fuzz-assert-valid-false-on-200')) {
        inferred['x-fuzz-assert-valid-false-on-200'] = true;
    }
    return inferred;
}
