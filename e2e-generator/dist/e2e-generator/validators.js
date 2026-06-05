"use strict";
// e2e-generator/validators.ts
//
// Unified Validator Engine — algoritmik doğrulayıcılar, value-based tür tespiti,
// hibrit field sınıflandırıcısı ve cross-field tutarlılık kontrolleri.
//
// CHANGELOG:
//  [NEW] validateIban()       — ISO 13616 MOD-97 checksum
//  [NEW] validateTckn()       — TR Kimlik No 10. ve 11. hane algoritması
//  [NEW] validateLuhn()       — ISO/IEC 7812 Luhn MOD-10
//  [NEW] validateVkn()        — TR Vergi Kimlik No MOD-11 checksum
//  [NEW] validateEmail()      — RFC 5322 simplified
//  [NEW] validatePhone()      — E.164 format
//  [NEW] validateUuid()       — RFC 4122 v1-v5
//  [NEW] validateSwiftBic()   — ISO 9362 (8 veya 11 karakter)
//  [NEW] validateIsoDate()    — ISO 8601 subset
//  [NEW] validateAmount()     — Pozitif sayısal string, max 2 ondalık
//  [NEW] detectValueType()    — Değer formatından otomatik tür tespiti
//  [NEW] classifyField()      — Hibrit motor: swagger > hint > key regex > value detection
//  [NEW] validateCrossFields()— İlişkili alanlar arası tutarlılık kontrolü
//  [NEW] generateInvalidIban()— Checksum-bozuk ama formata uyan IBAN üretme
//  [NEW] generateInvalidTckn()— Checksum-bozuk ama formata uyan TCKN üretme
//  [NEW] generateInvalidLuhn()— Checksum-bozuk ama formata uyan kart no üretme
//  [NEW] generateInvalidVkn() — Checksum-bozuk ama formata uyan VKN üretme
Object.defineProperty(exports, "__esModule", { value: true });
exports.FIELD_TYPE_INVALID_VALUES = exports.FIELD_TYPE_POSTMAN_VAR = exports.SWAGGER_FORMAT_TO_FIELD_TYPE = void 0;
exports.validateIban = validateIban;
exports.validateTckn = validateTckn;
exports.validateLuhn = validateLuhn;
exports.detectCardNetwork = detectCardNetwork;
exports.validateVkn = validateVkn;
exports.validateEmail = validateEmail;
exports.validatePhone = validatePhone;
exports.validateUuid = validateUuid;
exports.validateSwiftBic = validateSwiftBic;
exports.validateIsoDate = validateIsoDate;
exports.validateAmount = validateAmount;
exports.looksLikeJwt = looksLikeJwt;
exports.detectValueType = detectValueType;
exports.classifyField = classifyField;
exports.validateCrossFields = validateCrossFields;
exports.generateInvalidIban = generateInvalidIban;
exports.generateInvalidTckn = generateInvalidTckn;
exports.generateInvalidLuhn = generateInvalidLuhn;
exports.generateInvalidVkn = generateInvalidVkn;
exports.buildRuntimeValidatorHelpers = buildRuntimeValidatorHelpers;
const config_1 = require("./config");
// ---------------------------------------------------------------------------
// IBAN — ISO 13616 MOD-97
// ---------------------------------------------------------------------------
/** Country-specific IBAN lengths (ISO 13616). */
const IBAN_LENGTHS = {
    AL: 28, AD: 24, AT: 20, AZ: 28, BH: 22, BY: 28, BE: 16, BA: 20,
    BR: 29, BG: 22, CR: 22, HR: 21, CY: 28, CZ: 24, DK: 18, DO: 28,
    TL: 23, EG: 29, SV: 28, EE: 20, FO: 18, FI: 18, FR: 27, GE: 22,
    DE: 22, GI: 23, GR: 27, GL: 18, GT: 28, HU: 28, IS: 26, IQ: 23,
    IE: 22, IL: 23, IT: 27, JO: 30, KZ: 20, XK: 20, KW: 30, LV: 21,
    LB: 28, LY: 25, LI: 21, LT: 20, LU: 20, MK: 19, MT: 31, MR: 27,
    MU: 30, MC: 27, MD: 24, ME: 22, NL: 18, NO: 15, PK: 24, PS: 29,
    PL: 28, PT: 25, QA: 29, RO: 24, LC: 32, SM: 27, ST: 25, SA: 24,
    RS: 22, SC: 31, SK: 24, SI: 19, ES: 24, SD: 18, SE: 24, CH: 21,
    TN: 24, TR: 26, UA: 29, AE: 23, GB: 22, VA: 22, VG: 24,
};
/**
 * MOD-97 on a numeric string of arbitrary length.
 * Handles BigInt-free environments via iterative modular arithmetic.
 */
function mod97(numericStr) {
    let remainder = 0;
    for (let i = 0; i < numericStr.length; i++) {
        const digit = Number(numericStr[i]);
        if (Number.isNaN(digit))
            return -1;
        remainder = (remainder * 10 + digit) % 97;
    }
    return remainder;
}
/** Convert alphabetic characters to their numeric equivalents (A=10, B=11, …, Z=35). */
function ibanToNumeric(iban) {
    return iban
        .split('')
        .map((ch) => {
        const code = ch.charCodeAt(0);
        if (code >= 65 && code <= 90)
            return String(code - 55); // A-Z → 10-35
        return ch;
    })
        .join('');
}
/**
 * Validates an IBAN using ISO 13616 MOD-97 checksum.
 * Also validates country-specific length where known.
 */
function validateIban(value) {
    const raw = String(value ?? '').replace(/\s+/g, '').toUpperCase();
    const fail = (error) => ({
        valid: false,
        countryCode: raw.slice(0, 2),
        checkDigits: raw.slice(2, 4),
        bban: raw.slice(4),
        error,
    });
    if (raw.length < 5)
        return fail('too_short');
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(raw))
        return fail('invalid_format');
    const countryCode = raw.slice(0, 2);
    const checkDigits = raw.slice(2, 4);
    const bban = raw.slice(4);
    // Country-specific length check.
    const expectedLength = IBAN_LENGTHS[countryCode];
    if (expectedLength !== undefined && raw.length !== expectedLength) {
        return fail(`wrong_length_for_${countryCode}`);
    }
    // MOD-97 check: rearrange (BBAN + country + check digits) → numeric → mod97 === 1.
    const rearranged = bban + countryCode + checkDigits;
    const numeric = ibanToNumeric(rearranged);
    const remainder = mod97(numeric);
    if (remainder !== 1)
        return fail('checksum_failed');
    return { valid: true, countryCode, checkDigits, bban };
}
// ---------------------------------------------------------------------------
// TCKN — Turkish Citizen ID
// ---------------------------------------------------------------------------
/**
 * Validates a Turkish Citizen ID Number (TCKN).
 *
 * Rules:
 * - 11 digits, first digit ≠ 0
 * - d10 = ((d1+d3+d5+d7+d9) × 7 − (d2+d4+d6+d8)) mod 10
 * - d11 = (d1+d2+d3+d4+d5+d6+d7+d8+d9+d10) mod 10
 */
function validateTckn(value) {
    const raw = String(value ?? '').trim();
    if (raw.length !== 11)
        return false;
    if (!/^\d{11}$/.test(raw))
        return false;
    if (raw[0] === '0')
        return false;
    const d = raw.split('').map(Number);
    const sumOdd = d[0] + d[2] + d[4] + d[6] + d[8];
    const sumEven = d[1] + d[3] + d[5] + d[7];
    const expected10 = ((sumOdd * 7 - sumEven) % 10 + 10) % 10;
    if (d[9] !== expected10)
        return false;
    const sumFirst10 = d.slice(0, 10).reduce((a, b) => a + b, 0);
    const expected11 = sumFirst10 % 10;
    if (d[10] !== expected11)
        return false;
    return true;
}
// ---------------------------------------------------------------------------
// Luhn — ISO/IEC 7812 (Credit/Debit Card Numbers)
// ---------------------------------------------------------------------------
/**
 * Validates a number using the Luhn (MOD-10) algorithm.
 * Works with credit/debit card numbers (13-19 digits).
 */
function validateLuhn(value) {
    const raw = String(value ?? '').replace(/[\s-]/g, '');
    if (!/^\d{13,19}$/.test(raw))
        return false;
    let sum = 0;
    let alternate = false;
    for (let i = raw.length - 1; i >= 0; i--) {
        let n = Number(raw[i]);
        if (alternate) {
            n *= 2;
            if (n > 9)
                n -= 9;
        }
        sum += n;
        alternate = !alternate;
    }
    return sum % 10 === 0;
}
/** Detects card network from BIN (first 6 digits). */
function detectCardNetwork(value) {
    const raw = String(value ?? '').replace(/[\s-]/g, '');
    if (raw.length < 6)
        return 'unknown';
    const bin2 = Number(raw.slice(0, 2));
    const bin4 = Number(raw.slice(0, 4));
    const bin6 = Number(raw.slice(0, 6));
    // Amex: 34, 37
    if (bin2 === 34 || bin2 === 37)
        return 'amex';
    // Troy: 979200-979299 (6-digit BIN)
    if (bin6 >= 979200 && bin6 <= 979299)
        return 'troy';
    // Troy: 65 prefix within specific ranges
    if (bin4 >= 9792 && bin4 <= 9799)
        return 'troy';
    // Visa: starts with 4
    if (raw[0] === '4')
        return 'visa';
    // Mastercard: 51-55, 2221-2720
    if (bin2 >= 51 && bin2 <= 55)
        return 'mastercard';
    if (bin4 >= 2221 && bin4 <= 2720)
        return 'mastercard';
    // Discover: 6011, 644-649, 65
    if (bin4 === 6011 || (bin4 >= 6440 && bin4 <= 6499) || bin2 === 65)
        return 'discover';
    // JCB: 3528-3589
    if (bin4 >= 3528 && bin4 <= 3589)
        return 'jcb';
    // Diners Club: 300-305, 36, 38
    if ((bin4 >= 3000 && bin4 <= 3059) || bin2 === 36 || bin2 === 38)
        return 'diners';
    // UnionPay: 62
    if (bin2 === 62)
        return 'unionpay';
    // Mir: 2200-2204
    if (bin4 >= 2200 && bin4 <= 2204)
        return 'mir';
    return 'unknown';
}
// ---------------------------------------------------------------------------
// VKN — Turkish Tax ID (Vergi Kimlik Numarası)
// ---------------------------------------------------------------------------
/**
 * Validates a Turkish Tax ID Number (VKN).
 * 10 digits with a modular-arithmetic checksum on digit 10.
 */
function validateVkn(value) {
    const raw = String(value ?? '').trim();
    if (raw.length !== 10)
        return false;
    if (!/^\d{10}$/.test(raw))
        return false;
    const digits = raw.split('').map(Number);
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        const tmp = (digits[i] + (9 - i)) % 10;
        const pow = Math.pow(2, 9 - i) % 9 || 9; // 2^n mod 9, where 0 → 9
        sum += (tmp * pow) % 9;
    }
    const expected = (10 - (sum % 10)) % 10;
    return digits[9] === expected;
}
// ---------------------------------------------------------------------------
// Email — RFC 5322 simplified
// ---------------------------------------------------------------------------
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
function validateEmail(value) {
    const raw = String(value ?? '').trim();
    if (raw.length < 3 || raw.length > 254)
        return false;
    return EMAIL_REGEX.test(raw);
}
// ---------------------------------------------------------------------------
// Phone — E.164 format
// ---------------------------------------------------------------------------
const E164_REGEX = /^\+?[1-9]\d{6,14}$/;
function validatePhone(value, countryCode) {
    const raw = String(value ?? '').replace(/[\s()-]/g, '');
    if (!E164_REGEX.test(raw))
        return false;
    if (countryCode) {
        const normalized = raw.startsWith('+') ? raw.slice(1) : raw;
        const prefix = COUNTRY_PHONE_PREFIXES[countryCode.toUpperCase()];
        if (prefix && !normalized.startsWith(prefix))
            return false;
    }
    return true;
}
const COUNTRY_PHONE_PREFIXES = {
    TR: '90', DE: '49', GB: '44', US: '1', FR: '33', NL: '31',
    IT: '39', ES: '34', CH: '41', AT: '43', BE: '32', SE: '46',
    NO: '47', DK: '45', FI: '358', PL: '48', CZ: '420', RU: '7',
    AE: '971', SA: '966', QA: '974', KW: '965',
};
// ---------------------------------------------------------------------------
// UUID — RFC 4122
// ---------------------------------------------------------------------------
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function validateUuid(value) {
    return UUID_REGEX.test(String(value ?? '').trim());
}
// ---------------------------------------------------------------------------
// SWIFT/BIC — ISO 9362
// ---------------------------------------------------------------------------
const SWIFT_BIC_REGEX = /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/i;
function validateSwiftBic(value) {
    const raw = String(value ?? '').trim().toUpperCase();
    if (!SWIFT_BIC_REGEX.test(raw))
        return false;
    // Country code validation (chars 5-6)
    const countryCode = raw.slice(4, 6);
    return /^[A-Z]{2}$/.test(countryCode);
}
// ---------------------------------------------------------------------------
// ISO Date — ISO 8601 subset
// ---------------------------------------------------------------------------
const ISO_DATE_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/;
function validateIsoDate(value) {
    const raw = String(value ?? '').trim();
    if (!ISO_DATE_REGEX.test(raw))
        return false;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime()))
        return false;
    // Regex zaten geçerli formatı garanti ediyor (YYYY-MM-DD)
    const parts = raw.split('T')[0].split('-');
    const year = Number.parseInt(parts[0], 10);
    const month = Number.parseInt(parts[1], 10) - 1; // JS'de aylar 0-11 arası
    const day = Number.parseInt(parts[2], 10);
    // UTC veya yerel zaman taşmasını kontrol et
    // Hem UTC hem Yerel zaman eşleşmiyorsa kesinlikle taşma vardır (Örn: 2024-02-31)
    const matchesUTC = d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day;
    const matchesLocal = d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    return matchesUTC || matchesLocal;
}
// ---------------------------------------------------------------------------
// Amount — Numeric string, up to 4 decimal places (supports exchange rates)
// ---------------------------------------------------------------------------
const AMOUNT_REGEX = /^-?\d+(\.\d{1,4})?$/;
function validateAmount(value) {
    const raw = String(value ?? '').trim();
    return AMOUNT_REGEX.test(raw) && Number.isFinite(Number(raw));
}
// ---------------------------------------------------------------------------
// JWT detection
// ---------------------------------------------------------------------------
const JWT_REGEX = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
function looksLikeJwt(value) {
    const raw = String(value ?? '').trim();
    if (!JWT_REGEX.test(raw))
        return false;
    // Each segment should be valid base64url and reasonably sized
    const parts = raw.split('.');
    return parts.length === 3 && parts.every((p) => p.length >= 4);
}
/**
 * Detects the semantic type of a value by analyzing its format,
 * without looking at the field key name at all.
 *
 * Detection order is tuned for speed and low false-positive rate.
 */
function detectValueType(value) {
    if (value === null || value === undefined) {
        return { detectedType: null, confidence: 'low', isValid: false };
    }
    const raw = String(value).trim();
    if (!raw)
        return { detectedType: null, confidence: 'low', isValid: false };
    // 1. UUID — very distinctive format, near-zero false positives
    if (UUID_REGEX.test(raw)) {
        return { detectedType: 'uuid', confidence: 'high', isValid: true };
    }
    // 2. Email — "@" is a strong signal
    if (raw.includes('@') && validateEmail(raw)) {
        return { detectedType: 'email', confidence: 'high', isValid: true };
    }
    // 3. JWT — three base64url segments
    if (looksLikeJwt(raw)) {
        return { detectedType: 'jwt', confidence: 'medium', isValid: true };
    }
    // 4. IBAN — 2 letters + 2 digits + alphanumeric
    if (/^[A-Z]{2}\d{2}[A-Z0-9]{4,}$/i.test(raw.replace(/\s/g, ''))) {
        const result = validateIban(raw);
        return {
            detectedType: 'iban',
            confidence: result.valid ? 'high' : 'medium',
            isValid: result.valid,
            metadata: { countryCode: result.countryCode, checkDigits: result.checkDigits },
        };
    }
    // 5. SWIFT/BIC — 8 or 11 alpha-numeric
    if (/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/i.test(raw)) {
        const valid = validateSwiftBic(raw);
        return { detectedType: 'swift_bic', confidence: valid ? 'high' : 'medium', isValid: valid };
    }
    // 6. ISO date
    if (ISO_DATE_REGEX.test(raw)) {
        const valid = validateIsoDate(raw);
        return { detectedType: 'iso_date', confidence: valid ? 'high' : 'medium', isValid: valid };
    }
    // Only digits from here (avoid testing non-numeric strings against numeric validators)
    const digitsOnly = raw.replace(/[\s-]/g, '');
    if (/^\d+$/.test(digitsOnly)) {
        // 7. TCKN — exactly 11 digits, first ≠ 0
        if (digitsOnly.length === 11 && digitsOnly[0] !== '0') {
            const valid = validateTckn(digitsOnly);
            if (valid) {
                return { detectedType: 'tckn', confidence: 'high', isValid: true };
            }
            // Could still be a phone number — continue checking
        }
        // 8. VKN — exactly 10 digits
        if (digitsOnly.length === 10) {
            const valid = validateVkn(digitsOnly);
            if (valid) {
                return { detectedType: 'vkn', confidence: 'medium', isValid: true };
            }
        }
        // 9. Luhn (card number) — 13-19 digits
        if (digitsOnly.length >= 13 && digitsOnly.length <= 19) {
            const valid = validateLuhn(digitsOnly);
            if (valid) {
                const network = detectCardNetwork(digitsOnly);
                return {
                    detectedType: 'luhn',
                    confidence: network !== 'unknown' ? 'high' : 'medium',
                    isValid: true,
                    metadata: { cardNetwork: network },
                };
            }
        }
    }
    // 10. Phone — starts with + or country code
    if (/^\+/.test(raw) && validatePhone(raw)) {
        return { detectedType: 'phone', confidence: 'medium', isValid: true };
    }
    // 11. Amount — numeric with optional decimals
    if (AMOUNT_REGEX.test(raw) && raw.length <= 20) {
        const num = Number(raw);
        if (Number.isFinite(num) && num > 0) {
            return { detectedType: 'amount', confidence: 'low', isValid: true };
        }
    }
    return { detectedType: null, confidence: 'low', isValid: false };
}
// ---------------------------------------------------------------------------
// Swagger format → FieldType mapping
// ---------------------------------------------------------------------------
exports.SWAGGER_FORMAT_TO_FIELD_TYPE = {
    'email': 'email',
    'uuid': 'uuid',
    'date-time': 'iso_date',
    'date': 'iso_date',
    'iban': 'iban',
    'tckn': 'tckn',
    'credit-card': 'luhn',
    'luhn': 'luhn',
    'card-number': 'luhn',
    'vkn': 'vkn',
    'tax-id': 'vkn',
    'phone': 'phone',
    'telephone': 'phone',
    'mobile': 'phone',
    'swift': 'swift_bic',
    'swift-bic': 'swift_bic',
    'bic': 'swift_bic',
    'currency': 'currency',
    'amount': 'amount',
    'money': 'amount',
    'decimal': 'amount',
    'ipv4': 'ip',
    'ipv6': 'ip',
    'ip': 'ip',
    'uri': 'unknown',
    'url': 'unknown',
    'password': 'password',
    'byte': 'unknown',
    'binary': 'unknown',
};
const KEY_PATTERN_ENTRIES = [
    { pattern: config_1.FAKER_IBAN_PATTERN, fieldType: 'iban' },
    { pattern: config_1.FAKER_TCKN_PATTERN, fieldType: 'tckn' },
    { pattern: config_1.FAKER_CREDIT_CARD_PATTERN, fieldType: 'luhn' },
    { pattern: config_1.FAKER_VKN_PATTERN, fieldType: 'vkn' },
    { pattern: config_1.FAKER_SWIFT_BIC_PATTERN, fieldType: 'swift_bic' },
    { pattern: config_1.FAKER_EMAIL_KEY_PATTERN, fieldType: 'email' },
    { pattern: config_1.FAKER_PHONE_PATTERN, fieldType: 'phone' },
    { pattern: config_1.FAKER_UUID_PATTERN, fieldType: 'uuid' },
    { pattern: config_1.FAKER_AMOUNT_PATTERN, fieldType: 'amount' },
    { pattern: config_1.FAKER_CURRENCY_PATTERN, fieldType: 'currency' },
    { pattern: config_1.FAKER_IP_PATTERN, fieldType: 'ip' },
    { pattern: config_1.DATE_KEY_PATTERN, fieldType: 'iso_date' },
    { pattern: config_1.FAKER_DATE_FUTURE_PATTERN, fieldType: 'iso_date' },
    { pattern: config_1.FAKER_DATE_PAST_PATTERN, fieldType: 'iso_date' },
    { pattern: config_1.FAKER_USERNAME_PATTERN, fieldType: 'username' },
    { pattern: config_1.FAKER_PASSWORD_PATTERN, fieldType: 'password' },
    { pattern: config_1.FAKER_AGE_PATTERN, fieldType: 'age' },
    { pattern: config_1.FAKER_AVATAR_PATTERN, fieldType: 'avatar' },
    { pattern: config_1.FAKER_CITY_PATTERN, fieldType: 'city' },
    { pattern: config_1.FAKER_COUNTRY_PATTERN, fieldType: 'country' },
    { pattern: config_1.FAKER_ADDRESS_PATTERN, fieldType: 'address' },
    { pattern: config_1.FAKER_COMPANY_PATTERN, fieldType: 'company' },
    { pattern: config_1.FAKER_NAME_KEY_PATTERN, fieldType: 'name' },
    { pattern: config_1.FAKER_ACCOUNT_TYPE_PATTERN, fieldType: 'account_type' },
    { pattern: config_1.FAKER_TRANSACTION_TYPE_PATTERN, fieldType: 'transaction_type' },
    { pattern: config_1.FAKER_MERCHANT_ID_PATTERN, fieldType: 'merchant_id' },
    // New patterns added by this PR
    { pattern: /(reference|ref_?no|dekont|receipt|transaction_?ref|transfer_?ref|islem_?referans|sira_?no|seq_?no)/i, fieldType: 'reference' },
    { pattern: /(branch|sube|sube_?kodu|branch_?code|branch_?no|filiale|sucursal|agence)/i, fieldType: 'branch_code' },
    { pattern: /(hesap_?numarasi|account_?number|acc_?no|acc_?number|rekening_?nummer)/i, fieldType: 'account_number' },
];
function classifyByKeyRegex(key) {
    if (!key)
        return null;
    for (const entry of KEY_PATTERN_ENTRIES) {
        if (entry.pattern.test(key))
            return entry.fieldType;
    }
    return null;
}
// ---------------------------------------------------------------------------
// Postman variable & faker token mappings per field type
// ---------------------------------------------------------------------------
exports.FIELD_TYPE_POSTMAN_VAR = {
    iban: 'IBAN',
    tckn: 'TCKN',
    luhn: 'CARD_NUMBER',
    vkn: 'VKN',
    swift_bic: 'SWIFT_BIC',
    merchant_id: 'MERCHANT_ID',
    email: 'EMAIL',
    phone: 'PHONE',
    uuid: 'UUID',
    amount: 'AMOUNT',
    currency: 'CURRENCY',
    account_number: 'ACCOUNT_NUMBER',
    reference: 'REFERENCE',
};
exports.FIELD_TYPE_INVALID_VALUES = {
    iban: 'TR0000000000000000000000',
    tckn: '99999999999',
    luhn: '4532015112830367', // Luhn-invalid
    vkn: '0000000001', // checksum-invalid
    email: 'bad-email-format',
    phone: 'invalid-phone',
    swift_bic: 'XXXX00XXX',
    amount: '-1',
    uuid: '00000000-0000-0000-0000-000000000000',
};
/**
 * Classifies a field using a priority chain:
 *   1. Swagger `format` (highest priority — explicit annotation)
 *   2. Hint `x-field-type` (user override)
 *   3. Key regex (existing pattern matching, now expanded)
 *   4. Value detection (new algorithmic detection)
 *   5. Combined: key regex + value cross-check for confidence boost
 */
function classifyField(key, value, options) {
    const unknown = {
        fieldType: 'unknown',
        source: 'key_regex',
        confidence: 'low',
        isValueValid: null,
        postmanVariable: null,
        invalidTestValue: null,
    };
    // 1. Swagger format
    if (options?.swaggerFormat) {
        const normalized = options.swaggerFormat.trim().toLowerCase();
        const mapped = exports.SWAGGER_FORMAT_TO_FIELD_TYPE[normalized];
        if (mapped && mapped !== 'unknown') {
            return {
                fieldType: mapped,
                source: 'swagger_format',
                confidence: 'high',
                isValueValid: validateFieldValue(mapped, value),
                postmanVariable: exports.FIELD_TYPE_POSTMAN_VAR[mapped] ?? null,
                invalidTestValue: exports.FIELD_TYPE_INVALID_VALUES[mapped] ?? null,
            };
        }
    }
    // 2. Hint
    if (options?.hint) {
        const hintType = options.hint.trim().toLowerCase();
        if (hintType && hintType !== 'unknown') {
            return {
                fieldType: hintType,
                source: 'hint',
                confidence: 'high',
                isValueValid: validateFieldValue(hintType, value),
                postmanVariable: exports.FIELD_TYPE_POSTMAN_VAR[hintType] ?? null,
                invalidTestValue: exports.FIELD_TYPE_INVALID_VALUES[hintType] ?? null,
            };
        }
    }
    // 3. Key regex
    const keyType = classifyByKeyRegex(key);
    // 4. Value detection
    const valueResult = (typeof value === 'string' && value.length > 0)
        ? detectValueType(value)
        : { detectedType: null, confidence: 'low', isValid: false };
    // 5. Combined logic
    if (keyType && valueResult.detectedType) {
        // Both agree → high confidence
        if (keyType === valueResult.detectedType) {
            return {
                fieldType: keyType,
                source: 'combined',
                confidence: 'high',
                isValueValid: valueResult.isValid,
                postmanVariable: exports.FIELD_TYPE_POSTMAN_VAR[keyType] ?? null,
                invalidTestValue: exports.FIELD_TYPE_INVALID_VALUES[keyType] ?? null,
                metadata: valueResult.metadata,
            };
        }
        // Key regex wins in conflict (more intentional), but note the disagreement
        return {
            fieldType: keyType,
            source: 'key_regex',
            confidence: 'medium',
            isValueValid: validateFieldValue(keyType, value),
            postmanVariable: exports.FIELD_TYPE_POSTMAN_VAR[keyType] ?? null,
            invalidTestValue: exports.FIELD_TYPE_INVALID_VALUES[keyType] ?? null,
            metadata: { valueDetectedAs: valueResult.detectedType },
        };
    }
    // Only key regex matched
    if (keyType) {
        return {
            fieldType: keyType,
            source: 'key_regex',
            confidence: 'medium',
            isValueValid: validateFieldValue(keyType, value),
            postmanVariable: exports.FIELD_TYPE_POSTMAN_VAR[keyType] ?? null,
            invalidTestValue: exports.FIELD_TYPE_INVALID_VALUES[keyType] ?? null,
        };
    }
    // Only value detection matched
    if (valueResult.detectedType) {
        return {
            fieldType: valueResult.detectedType,
            source: 'value_detection',
            confidence: valueResult.confidence,
            isValueValid: valueResult.isValid,
            postmanVariable: exports.FIELD_TYPE_POSTMAN_VAR[valueResult.detectedType] ?? null,
            invalidTestValue: exports.FIELD_TYPE_INVALID_VALUES[valueResult.detectedType] ?? null,
            metadata: valueResult.metadata,
        };
    }
    return unknown;
}
/**
 * Runs the appropriate validator for a given field type.
 */
function validateFieldValue(fieldType, value) {
    if (value === null || value === undefined)
        return null;
    const raw = String(value).trim();
    if (!raw)
        return null;
    // Don't validate Postman template variables
    if (/^\{\{.*\}\}$/.test(raw))
        return null;
    switch (fieldType) {
        case 'iban': return validateIban(raw).valid;
        case 'tckn': return validateTckn(raw);
        case 'luhn': return validateLuhn(raw);
        case 'vkn': return validateVkn(raw);
        case 'email': return validateEmail(raw);
        case 'phone': return validatePhone(raw);
        case 'uuid': return validateUuid(raw);
        case 'swift_bic': return validateSwiftBic(raw);
        case 'iso_date': return validateIsoDate(raw);
        case 'amount': return validateAmount(raw);
        default: return null;
    }
}
/**
 * Validates cross-field consistency rules for banking domain objects.
 *
 * Rules:
 * - IBAN country + currency consistency
 * - startDate < endDate
 * - senderIban ≠ receiverIban
 * - amount must be positive if present
 * - card fields should appear together (number + expiry + cvv)
 */
function validateCrossFields(obj) {
    const violations = [];
    if (!obj || typeof obj !== 'object' || Array.isArray(obj))
        return violations;
    const entries = Object.entries(obj);
    const lowerMap = new Map();
    for (const [k, v] of entries) {
        lowerMap.set(k.toLowerCase(), { key: k, value: v });
    }
    // Helper to find a field by pattern
    const findField = (pattern) => {
        for (const [lower, entry] of lowerMap) {
            if (pattern.test(lower))
                return entry;
        }
        return null;
    };
    // ── Rule 1: IBAN country + currency consistency ───────────────────────
    const ibanField = findField(/iban|hesap_?no|bank_?account/);
    const currencyField = findField(/currency|doviz|para_?birimi/);
    if (ibanField && currencyField) {
        const ibanStr = String(ibanField.value ?? '').replace(/\s/g, '').toUpperCase();
        const currencyStr = String(currencyField.value ?? '').trim().toUpperCase();
        if (ibanStr.length >= 2 && currencyStr.length === 3) {
            const ibanCountry = ibanStr.slice(0, 2);
            const COUNTRY_CURRENCY = {
                TR: ['TRY'], DE: ['EUR'], GB: ['GBP'], US: ['USD'], FR: ['EUR'],
                NL: ['EUR'], IT: ['EUR'], ES: ['EUR'], CH: ['CHF'],
                SA: ['SAR'], AE: ['AED'], QA: ['QAR'], KW: ['KWD'],
            };
            const expected = COUNTRY_CURRENCY[ibanCountry];
            if (expected && !expected.includes(currencyStr)) {
                violations.push({
                    field1: ibanField.key,
                    field2: currencyField.key,
                    rule: 'iban-currency-mismatch',
                    message: `IBAN ulke kodu (${ibanCountry}) ile para birimi (${currencyStr}) uyumsuz. Beklenen: ${expected.join('/')}`,
                    severity: 'warning',
                });
            }
        }
    }
    // ── Rule 2: startDate < endDate ──────────────────────────────────────
    const startDateField = findField(/start_?date|checkin|arrival|baslangic/);
    const endDateField = findField(/end_?date|checkout|departure|bitis/);
    if (startDateField && endDateField) {
        const startStr = String(startDateField.value ?? '').trim();
        const endStr = String(endDateField.value ?? '').trim();
        if (validateIsoDate(startStr) && validateIsoDate(endStr)) {
            const start = new Date(startStr);
            const end = new Date(endStr);
            if (start >= end) {
                violations.push({
                    field1: startDateField.key,
                    field2: endDateField.key,
                    rule: 'date-range-invalid',
                    message: `Baslangic tarihi (${startStr}) bitis tarihinden (${endStr}) once olmali.`,
                    severity: 'error',
                });
            }
        }
    }
    // ── Rule 3: senderIban ≠ receiverIban ────────────────────────────────
    const senderIban = findField(/sender_?iban|from_?iban|source_?iban|gonderen_?iban|payer_?iban|debtor/);
    const receiverIban = findField(/receiver_?iban|to_?iban|target_?iban|alici_?iban|payee_?iban|creditor/);
    if (senderIban && receiverIban) {
        const s = String(senderIban.value ?? '').replace(/\s/g, '').toUpperCase();
        const r = String(receiverIban.value ?? '').replace(/\s/g, '').toUpperCase();
        if (s && r && s === r) {
            violations.push({
                field1: senderIban.key,
                field2: receiverIban.key,
                rule: 'same-sender-receiver-iban',
                message: `Gonderen ve alici IBAN ayni olamaz: ${s}`,
                severity: 'error',
            });
        }
    }
    // ── Rule 4: amount must be positive ──────────────────────────────────
    const amountField = findField(/amount|tutar|miktar|balance|bakiye/);
    if (amountField) {
        const amountStr = String(amountField.value ?? '').trim();
        const amountNum = Number(amountStr);
        if (Number.isFinite(amountNum) && amountNum < 0) {
            violations.push({
                field1: amountField.key,
                field2: '',
                rule: 'negative-amount',
                message: `Tutar negatif olamaz: ${amountStr}`,
                severity: 'warning',
            });
        }
    }
    // ── Rule 5: card fields should appear together ───────────────────────
    const cardNumber = findField(/card_?number|card_?no|pan|kart_?no/);
    const expiryDate = findField(/expir|valid_?until|valid_?thru|son_?kullanma/);
    const cvv = findField(/cvv|cvc|cvn|guvenlik_?kodu|security_?code/);
    if (cardNumber) {
        if (!expiryDate) {
            violations.push({
                field1: cardNumber.key,
                field2: 'expiry_date',
                rule: 'card-missing-expiry',
                message: `Kart numarasi (${cardNumber.key}) var ama son kullanma tarihi alani bulunamadi.`,
                severity: 'warning',
            });
        }
        if (!cvv) {
            violations.push({
                field1: cardNumber.key,
                field2: 'cvv',
                rule: 'card-missing-cvv',
                message: `Kart numarasi (${cardNumber.key}) var ama CVV/CVC alani bulunamadi.`,
                severity: 'warning',
            });
        }
    }
    return violations;
}
// ---------------------------------------------------------------------------
// Invalid Value Generators (format-correct but checksum-broken)
// ---------------------------------------------------------------------------
/**
 * Generates an IBAN that looks structurally correct but has a wrong checksum.
 * Useful for negative tests that verify the API actually validates checksums.
 */
function generateInvalidIban(countryCode = 'TR') {
    const length = IBAN_LENGTHS[countryCode] ?? 26;
    const bbanLength = length - 4;
    const bban = Array.from({ length: bbanLength }, () => Math.floor(Math.random() * 10)).join('');
    // Use check digits "00" which will almost certainly fail MOD-97
    const candidate = `${countryCode}00${bban}`;
    // Verify it actually IS invalid (edge case safety)
    if (!validateIban(candidate).valid)
        return candidate;
    // If by cosmic luck it's valid, break it by changing last digit
    const broken = candidate.slice(0, -1) + String((Number(candidate.slice(-1)) + 1) % 10);
    return broken;
}
/**
 * Generates a TCKN that has 11 digits, first ≠ 0, but broken checksum.
 */
function generateInvalidTckn() {
    const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
    if (digits[0] === 0)
        digits[0] = 1;
    // Calculate correct d10 and then break it
    const sumOdd = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
    const sumEven = digits[1] + digits[3] + digits[5] + digits[7];
    const correct10 = ((sumOdd * 7 - sumEven) % 10 + 10) % 10;
    const broken10 = (correct10 + 1) % 10;
    const sumFirst10 = digits.reduce((a, b) => a + b, 0) + broken10;
    const d11 = sumFirst10 % 10;
    return digits.join('') + broken10 + d11;
}
/**
 * Generates a card number that looks valid (16 digits, known BIN) but fails Luhn.
 */
function generateInvalidLuhn() {
    // Start with Visa BIN
    const digits = [4, 5, 3, 2];
    for (let i = 4; i < 15; i++) {
        digits.push(Math.floor(Math.random() * 10));
    }
    // Calculate what the Luhn check digit should be
    let sum = 0;
    let alternate = true;
    for (let i = digits.length - 1; i >= 0; i--) {
        let n = digits[i];
        if (alternate) {
            n *= 2;
            if (n > 9)
                n -= 9;
        }
        sum += n;
        alternate = !alternate;
    }
    const correctCheckDigit = (10 - (sum % 10)) % 10;
    // Add a broken check digit
    digits.push((correctCheckDigit + 1) % 10);
    return digits.join('');
}
/**
 * Generates a VKN that has 10 digits but broken checksum.
 */
function generateInvalidVkn() {
    const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
    if (digits[0] === 0)
        digits[0] = Math.floor(Math.random() * 9) + 1;
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        const tmp = (digits[i] + (9 - i)) % 10;
        const pow = Math.pow(2, 9 - i) % 9 || 9;
        sum += (tmp * pow) % 9;
    }
    const correctCheck = (10 - (sum % 10)) % 10;
    const brokenCheck = (correctCheck + 1) % 10;
    return digits.join('') + brokenCheck;
}
// ---------------------------------------------------------------------------
// Runtime helper code generation (for api-test-helpers.ts)
// ---------------------------------------------------------------------------
/**
 * Returns the TypeScript source code for runtime validators
 * to be embedded in the generated api-test-helpers.ts file.
 */
function buildRuntimeValidatorHelpers() {
    return [
        '',
        '// ── Runtime Validators (auto-generated) ──────────────────────────',
        'export class FieldValidators {',
        '  /** IBAN — ISO 13616 MOD-97 checksum */  ',
        '  static validateIban(value: string): boolean {',
        '    const raw = value.replace(/\\s+/g, "").toUpperCase();',
        '    if (raw.length < 5 || !/^[A-Z]{2}\\d{2}[A-Z0-9]+$/.test(raw)) return false;',
        '    const bban = raw.slice(4);',
        '    const rearranged = bban + raw.slice(0, 4);',
        '    const numeric = rearranged.split("").map((c: string) => {',
        '      const n = c.charCodeAt(0);',
        '      return n >= 65 && n <= 90 ? String(n - 55) : c;',
        '    }).join("");',
        '    let remainder = 0;',
        '    for (let i = 0; i < numeric.length; i++) {',
        '      remainder = (remainder * 10 + Number(numeric[i])) % 97;',
        '    }',
        '    return remainder === 1;',
        '  }',
        '',
        '  /** TCKN — TR Kimlik No checksum */  ',
        '  static validateTckn(value: string): boolean {',
        '    if (value.length !== 11 || !/^\\d{11}$/.test(value) || value[0] === "0") return false;',
        '    const d = value.split("").map(Number);',
        '    const sumOdd = d[0]! + d[2]! + d[4]! + d[6]! + d[8]!;',
        '    const sumEven = d[1]! + d[3]! + d[5]! + d[7]!;',
        '    const d10 = ((sumOdd * 7 - sumEven) % 10 + 10) % 10;',
        '    if (d[9] !== d10) return false;',
        '    const sumFirst10 = d.slice(0, 10).reduce((a: number, b: number) => a + b, 0);',
        '    return d[10] === sumFirst10 % 10;',
        '  }',
        '',
        '  /** Luhn — MOD-10 checksum (credit/debit cards) */  ',
        '  static validateLuhn(value: string): boolean {',
        '    const raw = value.replace(/[\\s-]/g, "");',
        '    if (!/^\\d{13,19}$/.test(raw)) return false;',
        '    let sum = 0, alt = false;',
        '    for (let i = raw.length - 1; i >= 0; i--) {',
        '      let n = Number(raw[i]);',
        '      if (alt) { n *= 2; if (n > 9) n -= 9; }',
        '      sum += n; alt = !alt;',
        '    }',
        '    return sum % 10 === 0;',
        '  }',
        '',
        '  /** VKN — TR Vergi Kimlik No checksum */  ',
        '  static validateVkn(value: string): boolean {',
        '    if (value.length !== 10 || !/^\\d{10}$/.test(value)) return false;',
        '    const d = value.split("").map(Number);',
        '    let sum = 0;',
        '    for (let i = 0; i < 9; i++) {',
        '      const tmp = (d[i]! + (9 - i)) % 10;',
        '      const pow = Math.pow(2, 9 - i) % 9 || 9;',
        '      sum += (tmp * pow) % 9;',
        '    }',
        '    return d[9] === (10 - (sum % 10)) % 10;',
        '  }',
        '',
        '  /** SWIFT/BIC — ISO 9362 format */  ',
        '  static validateSwiftBic(value: string): boolean {',
        '    const raw = value.trim().toUpperCase();',
        '    return /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(raw);',
        '  }',
        '',
        '  /** Generates a checksum-invalid IBAN for negative testing */  ',
        '  static generateInvalidIban(countryCode = "TR"): string {',
        '    const lengths: Record<string, number> = { TR: 26, DE: 22, GB: 22, FR: 27, NL: 18, IT: 27, ES: 24 };',
        '    const len = lengths[countryCode] ?? 26;',
        '    const bban = Array.from({ length: len - 4 }, () => Math.floor(Math.random() * 10)).join("");',
        '    return `${countryCode}00${bban}`;',
        '  }',
        '',
        '  /** Generates a checksum-invalid TCKN for negative testing */  ',
        '  static generateInvalidTckn(): string {',
        '    const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));',
        '    if (d[0] === 0) d[0] = 1;',
        '    const sumOdd = d[0]! + d[2]! + d[4]! + d[6]! + d[8]!;',
        '    const sumEven = d[1]! + d[3]! + d[5]! + d[7]!;',
        '    const correct10 = ((sumOdd * 7 - sumEven) % 10 + 10) % 10;',
        '    const broken10 = (correct10 + 1) % 10;',
        '    const sum10 = d.reduce((a: number, b: number) => a + b, 0) + broken10;',
        '    return d.join("") + broken10 + (sum10 % 10);',
        '  }',
        '',
        '  /** Generates a Luhn-invalid card number for negative testing */  ',
        '  static generateInvalidLuhn(): string {',
        '    const d = [4, 5, 3, 2];',
        '    for (let i = 4; i < 15; i++) d.push(Math.floor(Math.random() * 10));',
        '    let sum = 0, alt = true;',
        '    for (let i = d.length - 1; i >= 0; i--) {',
        '      let n = d[i]!; if (alt) { n *= 2; if (n > 9) n -= 9; }',
        '      sum += n; alt = !alt;',
        '    }',
        '    d.push(((10 - (sum % 10)) % 10 + 1) % 10);',
        '    return d.join("");',
        '  }',
        '',
        '  /** Generates a checksum-invalid VKN for negative testing */  ',
        '  static generateInvalidVkn(): string {',
        '    const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));',
        '    if (d[0] === 0) d[0] = Math.floor(Math.random() * 9) + 1;',
        '    let sum = 0;',
        '    for (let i = 0; i < 9; i++) {',
        '      const tmp = (d[i]! + (9 - i)) % 10;',
        '      const pow = Math.pow(2, 9 - i) % 9 || 9;',
        '      sum += (tmp * pow) % 9;',
        '    }',
        '    const correct = (10 - (sum % 10)) % 10;',
        '    return d.join("") + ((correct + 1) % 10);',
        '  }',
        '',
        '  /** Referans numarasi uretici */  ',
        '  static referenceNumber(length = 12): string {',
        '    return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");',
        '  }',
        '',
        '  /** Sube kodu uretici */  ',
        '  static branchCode(length = 4): string {',
        '    return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("").padStart(length, "0");',
        '  }',
        '',
        '  /** Hesap numarasi uretici */  ',
        '  static accountNumber(length = 10): string {',
        '    return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");',
        '  }',
        '}',
    ];
}
