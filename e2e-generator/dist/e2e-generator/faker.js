"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyFakerTokens = applyFakerTokens;
exports.replaceFakerTokens = replaceFakerTokens;
exports.injectFaker = injectFaker;
exports.applyDynamicDateTokens = applyDynamicDateTokens;
exports.injectDynamicDateExpressions = injectDynamicDateExpressions;
exports.replaceDynamicDateTokens = replaceDynamicDateTokens;
exports.replaceOversizedPayloadTokens = replaceOversizedPayloadTokens;
exports.renderMutatedBodyTemplate = renderMutatedBodyTemplate;
exports.buildApiTestHelpersContent = buildApiTestHelpersContent;
exports.writeApiTestHelpers = writeApiTestHelpers;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const faker_1 = require("@faker-js/faker");
const config_1 = require("./config");
const parser_1 = require("./parser");
const validators_1 = require("./validators");
function applyFakerTokens(value, parentKey = '', requestUrl = '') {
    const isPlaceholder = (entry) => typeof entry === 'string' || entry === '' || entry === null || entry === undefined;
    if (Array.isArray(value)) {
        return value.map((entry) => applyFakerTokens(entry, parentKey, requestUrl));
    }
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value)
            .map(([key, entry]) => [key, applyFakerTokens(entry, key, requestUrl)]));
    }
    const isAuthRequest = /\/(login|auth\/token|signin)/i.test(requestUrl);
    const normalizedParentKey = String(parentKey ?? '').trim().toLowerCase();
    if (isAuthRequest) {
        if ((normalizedParentKey === 'username' || config_1.FAKER_USERNAME_PATTERN.test(parentKey)) && isPlaceholder(value)) {
            return '__DUMMY_AUTH_USERNAME__';
        }
        if ((normalizedParentKey === 'password' || config_1.FAKER_PASSWORD_PATTERN.test(parentKey)) && isPlaceholder(value)) {
            return '__DUMMY_AUTH_PASSWORD__';
        }
        if (normalizedParentKey === 'email' || config_1.FAKER_EMAIL_KEY_PATTERN.test(parentKey))
            return value;
    }
    if (typeof value === 'string') {
        const normalizedValue = value.trim().toLowerCase();
        if ((normalizedValue === 'username' || normalizedValue === 'password')
            && normalizedParentKey
            && normalizedParentKey !== 'username'
            && normalizedParentKey !== 'password') {
            console.warn(`[UYARI] Muhtemel login key/value tersligi tespit edildi: key="${parentKey}", value="${value}". ` +
                'Postman request body alanlarini kontrol edin.');
        }
    }
    if (typeof value === 'string') {
        if (value.startsWith('{{')
            || value.startsWith('${')
            || value === ''
            || value.startsWith('Bearer ')
            || /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
            || !isPlaceholder(value)) {
            return value;
        }
        const looksLikeHardcodedCredentialKey = (normalizedParentKey
            && normalizedParentKey !== 'username'
            && normalizedParentKey !== 'password'
            && /\d/.test(normalizedParentKey)
            && !/(user|name|mail|email|pass|pwd|token|id|uuid)/i.test(normalizedParentKey));
        if (looksLikeHardcodedCredentialKey) {
            console.warn(`[UYARI] Muhtemel login key/value tersligi tespit edildi: key="${parentKey}", value="${value}". ` +
                'Postman request body alanlarini kontrol edin.');
            return value;
        }
        if (config_1.FAKER_USERNAME_PATTERN.test(parentKey) && isPlaceholder(value))
            return config_1.FAKER_USERNAME;
        if (config_1.FAKER_PASSWORD_PATTERN.test(parentKey) && isPlaceholder(value))
            return config_1.FAKER_PASSWORD;
        if (config_1.FAKER_CREDIT_CARD_PATTERN.test(parentKey))
            return config_1.FAKER_CREDIT_CARD;
        if (config_1.FAKER_IBAN_PATTERN.test(parentKey))
            return config_1.FAKER_IBAN;
        if (config_1.FAKER_AMOUNT_PATTERN.test(parentKey))
            return config_1.FAKER_AMOUNT;
        if (config_1.FAKER_CURRENCY_PATTERN.test(parentKey))
            return config_1.FAKER_CURRENCY;
        if (config_1.FAKER_DATE_FUTURE_PATTERN.test(parentKey))
            return config_1.FAKER_DATE_FUTURE;
        if (config_1.FAKER_DATE_PAST_PATTERN.test(parentKey))
            return config_1.FAKER_DATE_PAST;
        if (config_1.FAKER_CITY_PATTERN.test(parentKey))
            return config_1.FAKER_CITY;
        if (config_1.FAKER_COUNTRY_PATTERN.test(parentKey))
            return config_1.FAKER_COUNTRY;
        if (config_1.FAKER_ADDRESS_PATTERN.test(parentKey))
            return config_1.FAKER_ADDRESS;
        if (config_1.FAKER_PHONE_PATTERN.test(parentKey))
            return config_1.FAKER_PHONE;
        if (config_1.FAKER_TCKN_PATTERN.test(parentKey))
            return config_1.FAKER_TCKN;
        if (config_1.FAKER_COMPANY_PATTERN.test(parentKey))
            return config_1.FAKER_COMPANY;
        if (config_1.FAKER_IP_PATTERN.test(parentKey))
            return config_1.FAKER_IP;
        if (config_1.FAKER_SWIFT_BIC_PATTERN.test(parentKey))
            return config_1.FAKER_SWIFT_BIC;
        if (config_1.FAKER_VKN_PATTERN.test(parentKey))
            return config_1.FAKER_VKN;
        if (config_1.FAKER_ACCOUNT_TYPE_PATTERN.test(parentKey))
            return config_1.FAKER_ACCOUNT_TYPE;
        if (config_1.FAKER_TRANSACTION_TYPE_PATTERN.test(parentKey))
            return config_1.FAKER_TRANSACTION_TYPE;
        if (config_1.FAKER_MERCHANT_ID_PATTERN.test(parentKey))
            return config_1.FAKER_MERCHANT_ID;
        if (config_1.FAKER_REFERENCE_PATTERN.test(parentKey))
            return config_1.FAKER_REFERENCE;
        if (config_1.FAKER_BRANCH_CODE_PATTERN.test(parentKey))
            return config_1.FAKER_BRANCH_CODE;
        if (config_1.FAKER_ACCOUNT_NUMBER_PATTERN.test(parentKey))
            return config_1.FAKER_ACCOUNT_NUMBER;
        if (config_1.FAKER_EMAIL_KEY_PATTERN.test(parentKey))
            return config_1.FAKER_EMAIL;
        if (config_1.FAKER_NAME_KEY_PATTERN.test(parentKey))
            return config_1.FAKER_NAME;
        if (config_1.FAKER_AVATAR_PATTERN.test(parentKey))
            return config_1.FAKER_AVATAR;
        if (config_1.FAKER_AGE_PATTERN.test(parentKey))
            return config_1.FAKER_AGE;
        if (/^id$/i.test(parentKey))
            return value;
        if (config_1.FAKER_UUID_PATTERN.test(parentKey))
            return config_1.FAKER_UUID;
        if (value.length > 3 && !/^[a-z_]+$/i.test(value))
            return value;
        return value;
    }
    if (typeof value === 'number') {
        if (config_1.FAKER_AGE_PATTERN.test(parentKey))
            return config_1.FAKER_AGE;
        if (value === 0)
            return config_1.FAKER_NUMBER;
    }
    return value;
}
function replaceFakerTokens(stringifiedJson) {
    return String(stringifiedJson ?? '')
        .split(config_1.FAKER_USERNAME)
        .join('${faker.internet.userName()}')
        .split(config_1.FAKER_PASSWORD)
        .join('${faker.internet.password({ length: 10 })}')
        .split(`"${config_1.FAKER_AGE}"`)
        .join('${faker.number.int({ min: 18, max: 70 })}')
        .split(config_1.FAKER_AVATAR)
        .join('${faker.image.avatar()}')
        .split(config_1.FAKER_CREDIT_CARD)
        .join('${faker.finance.creditCardNumber()}')
        .split(config_1.FAKER_IBAN)
        .join(`\${DataHelpers.iban(${JSON.stringify(config_1.TEST_DATA_CONFIG.ibanCountryCode)}, ${JSON.stringify(config_1.TEST_DATA_CONFIG.ibanBankCode)})}`)
        .split(config_1.FAKER_TCKN)
        .join('${DataHelpers.tckn()}')
        .split(config_1.FAKER_AMOUNT)
        .join(`\${faker.finance.amount({ min: ${config_1.TEST_DATA_CONFIG.fakerAmountMin}, max: ${config_1.TEST_DATA_CONFIG.fakerAmountMax}, dec: 2, symbol: "" })}`)
        .split(config_1.FAKER_CURRENCY)
        .join('${faker.finance.currencyCode()}')
        .split(config_1.FAKER_DATE_FUTURE)
        .join(`\${DataHelpers.getFutureDateString(faker.number.int({ min: ${config_1.TEST_DATA_CONFIG.fakeDateFutureMin}, max: ${config_1.TEST_DATA_CONFIG.fakeDateFutureMax} }))}`)
        .split(config_1.FAKER_DATE_PAST)
        .join(`\${DataHelpers.getPastDateString(faker.number.int({ min: ${config_1.TEST_DATA_CONFIG.fakeDatePastMin}, max: ${config_1.TEST_DATA_CONFIG.fakeDatePastMax} }))}`)
        .split(config_1.FAKER_CITY)
        .join('${faker.location.city()}')
        .split(config_1.FAKER_COUNTRY)
        .join('${faker.location.country()}')
        .split(config_1.FAKER_ADDRESS)
        .join('${faker.location.streetAddress()}')
        .split(config_1.FAKER_PHONE)
        .join(`\${\`${config_1.TEST_DATA_CONFIG.phonePrefix}\${faker.string.numeric(${config_1.TEST_DATA_CONFIG.phoneDigits})}\`}`)
        .split(config_1.FAKER_COMPANY)
        .join('${faker.company.name()}')
        .split(config_1.FAKER_UUID)
        .join('${faker.string.uuid()}')
        .split(config_1.FAKER_IP)
        .join('${faker.internet.ipv4()}')
        .split(config_1.FAKER_EMAIL)
        .join('${faker.internet.email()}')
        .split(config_1.FAKER_NAME)
        .join('${faker.person.fullName()}')
        .split(`"${config_1.FAKER_NUMBER}"`)
        .join(`\${faker.number.int({ min: ${config_1.TEST_DATA_CONFIG.fakerNumberMin}, max: ${config_1.TEST_DATA_CONFIG.fakerNumberMax} })}`)
        .split(config_1.FAKER_WORD)
        .join('${faker.word.words(1)}')
        .split(config_1.FAKER_SWIFT_BIC)
        .join(`\${DataHelpers.swiftBic(${JSON.stringify(config_1.TEST_DATA_CONFIG.ibanCountryCode)})}`)
        .split(config_1.FAKER_VKN)
        .join('${DataHelpers.vkn()}')
        .split(config_1.FAKER_ACCOUNT_TYPE)
        .join('${DataHelpers.accountType()}')
        .split(config_1.FAKER_TRANSACTION_TYPE)
        .join('${DataHelpers.transactionType()}')
        .split(config_1.FAKER_MERCHANT_ID)
        .join('${DataHelpers.merchantId()}')
        .split(config_1.FAKER_REFERENCE)
        .join('${FieldValidators.referenceNumber()}')
        .split(config_1.FAKER_BRANCH_CODE)
        .join('${FieldValidators.branchCode()}')
        .split(config_1.FAKER_ACCOUNT_NUMBER)
        .join('${FieldValidators.accountNumber()}')
        .split('__DUMMY_AUTH_USERNAME__')
        .join(`\${process.env.TEST_USERNAME || '${config_1.TEST_DATA_CONFIG.dummyCredentials.username}'}`)
        .split('__DUMMY_AUTH_PASSWORD__')
        .join(`\${process.env.TEST_PASSWORD || '${config_1.TEST_DATA_CONFIG.dummyCredentials.password}'}`);
}
function injectFaker(rawBody, requestUrl = '') {
    let parsedValue = null;
    if (typeof rawBody === 'string') {
        parsedValue = (0, parser_1.tryParseJsonValue)(rawBody);
    }
    else if (rawBody && typeof rawBody === 'object') {
        parsedValue = rawBody;
    }
    if (!parsedValue) {
        return String(rawBody ?? '');
    }
    const tokenized = applyFakerTokens(parsedValue, '', requestUrl);
    const stringified = JSON.stringify(tokenized, null, 2);
    return replaceFakerTokens(stringified);
}
function applyDynamicDateTokens(value, parentKey = '') {
    if (Array.isArray(value)) {
        return value.map((entry) => applyDynamicDateTokens(entry, parentKey));
    }
    if (value && typeof value === 'object') {
        const output = {};
        for (const [key, entry] of Object.entries(value)) {
            output[key] = applyDynamicDateTokens(entry, key);
        }
        return output;
    }
    if (config_1.DATE_KEY_PATTERN.test(parentKey) && value !== null && value !== undefined) {
        const normalizedKey = String(parentKey ?? '').toLowerCase();
        if (/(end|checkout|leave)/i.test(normalizedKey)) {
            return config_1.DYNAMIC_FUTURE_END_DATE_TOKEN;
        }
        if (/(start|checkin|arrival)/i.test(normalizedKey)) {
            return config_1.DYNAMIC_FUTURE_START_DATE_TOKEN;
        }
        return config_1.DYNAMIC_FUTURE_DATE_TOKEN;
    }
    return value;
}
function injectDynamicDateExpressions(rawBody) {
    const parsed = (0, parser_1.tryParseJsonValue)(rawBody);
    if (!parsed)
        return String(rawBody ?? '');
    const mutated = applyDynamicDateTokens(parsed);
    return JSON.stringify(mutated, null, 2);
}
function replaceDynamicDateTokens(value) {
    return String(value ?? '')
        .split(config_1.DYNAMIC_FUTURE_START_DATE_TOKEN)
        .join(`\${DataHelpers.getFutureDateString(${config_1.TEST_DATA_CONFIG.seedStartOffset})}`)
        .split(config_1.DYNAMIC_FUTURE_END_DATE_TOKEN)
        .join(`\${DataHelpers.getFutureDateString(${config_1.TEST_DATA_CONFIG.seedEndOffset})}`)
        .split(config_1.DYNAMIC_FUTURE_DATE_TOKEN)
        .join('${DataHelpers.getFutureDateString()}');
}
function replaceOversizedPayloadTokens(value) {
    return String(value ?? '').split(config_1.OVERSIZED_PAYLOAD_TOKEN).join(`${'A'.repeat(config_1.TEST_DATA_CONFIG.oversizedPayloadSize)}`);
}
function renderMutatedBodyTemplate(rawBody, requestUrl = '') {
    const bodyWithDynamicDates = injectDynamicDateExpressions(rawBody);
    const parsedWithDates = (0, parser_1.tryParseJsonValue)(bodyWithDynamicDates);
    const bodyWithFakerTokens = parsedWithDates
        ? JSON.stringify(applyFakerTokens(parsedWithDates, '', requestUrl), null, 2)
        : String(bodyWithDynamicDates ?? '');
    return replaceOversizedPayloadTokens(replaceFakerTokens(replaceDynamicDateTokens((0, parser_1.postmanVarsToTemplate)(bodyWithFakerTokens, 'requestVars'))));
}
function buildApiTestHelpersContent() {
    return [
        "import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';",
        "import { randomUUID } from 'node:crypto';",
        "import { faker } from '@faker-js/faker';",
        '',
        'export class EnvHelpers {',
        '  static requireEnv(name: string): string {',
        '    const raw = process.env[name];',
        '    const value = String(raw ?? "").trim();',
        '    if (!value || value.toUpperCase().includes("CHANGE_ME")) {',
        '      throw new Error(`[HATA] Zorunlu ortam degiskeni eksik: ${name}`);',
        '    }',
        '    return value;',
        '  }',
        '',
        '  static requireMany(names: readonly string[]): void {',
        '    for (const name of names) {',
        '      this.requireEnv(name);',
        '    }',
        '  }',
        '',
        '  static resolveVar(candidates: readonly string[] | string, runtimeVars: Record<string, string> = {}): string {',
        '    const list = Array.isArray(candidates) ? candidates : [candidates];',
        '    for (const candidate of list) {',
        '      const key = String(candidate ?? "").trim();',
        '      if (!key) continue;',
        '',
        '      if (Object.prototype.hasOwnProperty.call(runtimeVars, key)) {',
        '        return String(runtimeVars[key] ?? "");',
        '      }',
        '',
        '      const envValue = process.env[key];',
        '      if (envValue !== undefined && envValue !== null && String(envValue).trim() !== "") {',
        '        return String(envValue);',
        '      }',
        '    }',
        '',
        '    if (list.length > 0) {',
        '      return this.requireEnv(String(list[0]));',
        '    }',
        '',
        '    throw new Error("[HATA] Ortam degiskeni cozumlenemedi: aday listesi bos");',
        '  }',
        '}',
        '',
        'export class DataHelpers {',
        '  static newRequestVars(initial: Record<string, string> = {}): Record<string, string> {',
        '    return { ...initial };',
        '  }',
        '',
        '  static toString(value: unknown): string {',
        '    if (value === undefined || value === null) return "";',
        '    if (typeof value === "string") return value;',
        '    return String(value);',
        '  }',
        '',
        '  static isoDate(offsetDays = 0): string {',
        '    return this.getFutureDateString(offsetDays);',
        '  }',
        '',
        '  static getFutureDateString(offsetDays = 30): string {',
        '    const d = new Date();',
        '    d.setUTCDate(d.getUTCDate() + offsetDays);',
        '    return d.toISOString().slice(0, 10);',
        '  }',
        '',
        '  static getPastDateString(offsetDays = 7): string {',
        '    const d = new Date();',
        '    d.setUTCDate(d.getUTCDate() - offsetDays);',
        '    return d.toISOString().slice(0, 10);',
        '  }',
        '',
        '  static tckn(): string {',
        '    const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)) as number[];',
        '    if (digits[0] === 0) digits[0] = 1;',
        '    const sumOdd = digits[0]! + digits[2]! + digits[4]! + digits[6]! + digits[8]!;',
        '    const sumEven = digits[1]! + digits[3]! + digits[5]! + digits[7]!;',
        '    const d10 = ((sumOdd * 7 - sumEven) % 10 + 10) % 10;',
        '    const d11 = (digits.reduce((a, b) => a + b, 0) + d10) % 10;',
        '    return digits.join("") + d10 + d11;',
        '  }',
        '',
        '  static validateIban(iban: string): boolean {',
        '    const str = iban.replace(/[^A-Z0-9]/gi, "").toUpperCase();',
        '    const rearranged = str.slice(4) + str.slice(0, 4);',
        '    const numeric = rearranged.split("").map(c => {',
        '      const n = c.charCodeAt(0);',
        '      return n >= 65 && n <= 90 ? String(n - 55) : c;',
        '    }).join("");',
        '    return Number(BigInt(numeric) % 97n) === 1;',
        '  }',
        '',
        '  /** Generates a checksum-invalid IBAN for negative testing */  ',
        '  static generateInvalidIban(countryCode = "TR"): string {',
        '    const lengths: Record<string, number> = { TR: 26, DE: 22, GB: 22, FR: 27, NL: 18, IT: 27, ES: 24 };',
        '    const len = lengths[countryCode] ?? 26;',
        '    const bban = Array.from({ length: len - 4 }, () => Math.floor(Math.random() * 10)).join("");',
        '    const candidate = `${countryCode}00${bban}`;',
        '    // Verify the generated value is actually invalid (edge case safety)',
        '    if (!this.validateIban(candidate)) return candidate;',
        '    // Cosmic-luck fallback: flip last digit to break checksum',
        '    const last = Number(candidate.slice(-1));',
        '    return candidate.slice(0, -1) + String((last + 1) % 10);',
        '  }',
        '',
        '  static iban(countryCode = "TR", bankCode = "00062"): string {',
        '    // Generate a random BBAN: bankCode (5d) + branch (4d) + account (11d)',
        '    const branch = Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join("");',
        '    const account = Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join("");',
        '    const bban = bankCode + branch + account;',
        '    // ISO 7064 mod-97 check digit calculation',
        '    const rearranged = bban + countryCode + "00";',
        '    const numeric = rearranged.split("").map((c: string) => {',
        '      const n = c.charCodeAt(0);',
        '      return n >= 65 && n <= 90 ? String(n - 55) : c;',
        '    }).join("");',
        '    const checkNum = 98 - Number(BigInt(numeric) % 97n);',
        '    const checkDigits = String(checkNum).padStart(2, "0");',
        '    return countryCode + checkDigits + bban;',
        '  }',
        '',
        '  static vkn(): string {',
        '    // Turkish Tax ID (Vergi Kimlik Numaras\u0131) \u2014 10 digits with mod-11 checksum',
        '    const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)) as number[];',
        '    if (digits[0] === 0) digits[0] = Math.floor(Math.random() * 9) + 1;',
        '    let sum = 0;',
        '    for (let i = 0; i < 9; i++) {',
        '      const tmp = (digits[i]! + (9 - i)) % 10;',
        '      const pow = Math.pow(2, 9 - i) % 9 || 9;',
        '      sum += (tmp * pow) % 9;',
        '    }',
        '    const check = (10 - (sum % 10)) % 10;',
        '    return digits.join("") + check;',
        '  }',
        '',
        '  static swiftBic(countryCode = "TR"): string {',
        '    // [HC-FIX-02] Override via SWIFT_BANK_CODES env (comma-separated 4-8 char codes).',
        '    const defaultCodes = ["TGBA", "AKBK", "ISCTR", "GARAN", "YAPIK", "DENIZ", "FINBN", "HSBCT",',
        '      "CHASGB", "BARCGB", "DEUTS", "BNPFR", "CRESUS", "ABNAML", "INGBNL"];',
        '    const envCodes = process.env.SWIFT_BANK_CODES',
        '      ? process.env.SWIFT_BANK_CODES.split(",").map(s => s.trim().toUpperCase()).filter(s => s.length >= 4)',
        '      : null;',
        '    const bankCodes = envCodes && envCodes.length > 0 ? envCodes : defaultCodes;',
        '    const bank = bankCodes[Math.floor(Math.random() * bankCodes.length)];',
        '    const suffix = Array.from({ length: 3 }, () => "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[Math.floor(Math.random() * 36)]).join("");',
        '    return bank + countryCode + suffix;',
        '  }',
        '',
        '  static accountType(): string {',
        '    // [HC-FIX-03] Override via ACCOUNT_TYPE_VALUES env (comma-separated).',
        '    const defaultTypes = ["VADESIZ", "VADELI", "YATIRIM", "D\u00d6VIZ", "ALTIN",',
        '      "CURRENT", "SAVINGS", "INVESTMENT", "FOREX", "DEPOSIT"];',
        '    const envTypes = process.env.ACCOUNT_TYPE_VALUES',
        '      ? process.env.ACCOUNT_TYPE_VALUES.split(",").map(s => s.trim()).filter(Boolean)',
        '      : null;',
        '    const types = envTypes && envTypes.length > 0 ? envTypes : defaultTypes;',
        '    return types[Math.floor(Math.random() * types.length)] ?? defaultTypes[0]!;',
        '  }',
        '',
        '  static transactionType(): string {',
        '    // [HC-FIX-03] Override via TRANSACTION_TYPE_VALUES env (comma-separated).',
        '    const defaultTypes = ["TRANSFER", "EFT", "HAVALE", "SWIFT", "ODEME", "IADE",',
        '      "WIRE", "SEPA", "ACH", "PAYMENT", "REFUND", "CREDIT", "DEBIT"];',
        '    const envTypes = process.env.TRANSACTION_TYPE_VALUES',
        '      ? process.env.TRANSACTION_TYPE_VALUES.split(",").map(s => s.trim()).filter(Boolean)',
        '      : null;',
        '    const types = envTypes && envTypes.length > 0 ? envTypes : defaultTypes;',
        '    return types[Math.floor(Math.random() * types.length)] ?? defaultTypes[0]!;',
        '  }',
        '',
        '  static merchantId(): string {',
        '    // 15-digit terminal/merchant ID',
        '    return Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join("");',
        '  }',
        '',
        '  static uuid(): string {',
        '    return randomUUID();',
        '  }',
        '',
        '  private static readFirstEnv(keys: readonly string[]): string {',
        '    for (const key of keys) {',
        '      const value = String(process.env[key] ?? "").trim();',
        '      if (!value || value.toUpperCase().includes("CHANGE_ME")) continue;',
        '      return value;',
        '    }',
        '    return "";',
        '  }',
        '',
        '  private static toAbsoluteUrl(baseUrl: string, endpoint: string): string {',
        String.raw `    if (/^https?:\/\//i.test(endpoint)) return endpoint;`,
        String.raw `    const normalizedBase = String(baseUrl).replace(/\/+$/, "");`,
        '    const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;',
        '    return `${normalizedBase}${normalizedPath}`;',
        '  }',
        '',
        '  private static collectUuidStrings(input: unknown, bucket: Set<string>, depth = 0): void {',
        '    if (depth > 6 || bucket.size >= 20) return;',
        '    if (input === null || input === undefined) return;',
        '',
        '    if (typeof input === "string") {',
        '      const matches = input.match(/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi);',
        '      if (!matches) return;',
        '      for (const match of matches) {',
        '        bucket.add(match);',
        '      }',
        '      return;',
        '    }',
        '',
        '    if (Array.isArray(input)) {',
        '      for (const item of input) {',
        '        this.collectUuidStrings(item, bucket, depth + 1);',
        '      }',
        '      return;',
        '    }',
        '',
        '    if (typeof input !== "object") return;',
        '',
        '    const record = input as Record<string, unknown>;',
        '    for (const key of ["id", "reservationId", "reservation_id", "reservation", "data"]) {',
        '      if (!(key in record)) continue;',
        '      this.collectUuidStrings(record[key], bucket, depth + 1);',
        '    }',
        '',
        '    for (const value of Object.values(record)) {',
        '      this.collectUuidStrings(value, bucket, depth + 1);',
        '    }',
        '  }',
        '',
        '  static async refreshAuthTokenIfNeeded(',
        '    request: APIRequestContext,',
        '    options: {',
        '      baseUrlEnvKeys?: readonly string[];',
        '      tokenEnvKeys?: readonly string[];',
        '      preferMockbank?: boolean;',
        '    } = {}',
        '  ): Promise<string | null> {',
        '    const tokenEnvKeys = options.tokenEnvKeys ?? ["TEST_AUTH_TOKEN", "AUTH_TOKEN", "TEST_ADMIN_TOKEN", "ADMIN_TOKEN"];',
        '    const credentialPairs = [',
        '      ...(options.preferMockbank ? [{ username: "testuser", password: "password123" }] : []),',
        '      {',
        '        username: this.readFirstEnv(["TEST_ADMIN_EMAIL", "ADMIN_EMAIL"]),',
        '        password: this.readFirstEnv(["TEST_ADMIN_PASSWORD", "ADMIN_PASSWORD"])',
        '      },',
        '      {',
        '        username: this.readFirstEnv(["TEST_USERNAME", "USERNAME", "TEST_ADMIN_USERNAME"]),',
        '        password: this.readFirstEnv(["TEST_PASSWORD", "PASSWORD"])',
        '      },',
        '      ...(options.preferMockbank ? [] : [{ username: "testuser", password: "password123" }])',
        '    ].filter(p => p.username && p.password);',
        '    ',
        '    const supabaseUrl = this.readFirstEnv(["TEST_VITE_SUPABASE_URL", "VITE_SUPABASE_URL", "SUPABASE_URL"]);',
        '    const supabaseKey = this.readFirstEnv(["TEST_VITE_SUPABASE_ANON_KEY", "VITE_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY"]);',
        '    const baseUrl = this.readFirstEnv(options.baseUrlEnvKeys ?? ["TEST_BASE_URL", "BASE_URL", "baseUrl"]);',
        '    ',
        '    for (const { username, password } of credentialPairs) {',
        '      // First try Supabase if configured and we do not prefer mockbank',
        '      if (supabaseUrl && supabaseKey && username.includes("@") && !options.preferMockbank) {',
        '        try {',
        String.raw `          const tokenUrl = ${"`${supabaseUrl.replace(/\\/+$/, \"\")}/auth/v1/token?grant_type=password`"};`,
        '          const response = await request.fetch(tokenUrl, {',
        '            method: "POST",',
        '            headers: {',
        '              "apikey": supabaseKey,',
        '              "Content-Type": "application/json",',
        '              "Accept": "application/json",',
        '            },',
        '            data: { email: username, password }',
        '          });',
        '          ',
        '          if (response.ok()) {',
        '            const data = await response.json().catch(() => null) as any;',
        '            const token = data?.access_token || data?.token || data?.jwt || data?.data?.token;',
        '            if (token) {',
        '              for (const key of tokenEnvKeys) {',
        '                process.env[key] = token;',
        '              }',
        '              return token;',
        '            }',
        '          }',
        '        } catch (e) {',
        '          // Fallback',
        '        }',
        '      }',
        '',
        '      // Try standard API login endpoints as fallback',
        '      if (baseUrl) {',
        '        const loginEndpoints = ["/api/auth/login", "/api/v1/auth/login", "/auth/login", "/api/mockbank/auth/login"];',
        '        for (const endpoint of loginEndpoints) {',
        '          try {',
        '            const targetUrl = this.toAbsoluteUrl(baseUrl, endpoint);',
        '            const response = await request.fetch(targetUrl, {',
        '              method: "POST",',
        '              headers: { "Content-Type": "application/json" },',
        '              data: { email: username, password, username } // Send both email and username just in case',
        '            });',
        '            ',
        '            if (response.ok()) {',
        '              const data = await response.json().catch(() => null) as any;',
        '              const token = data?.access_token || data?.token || data?.jwt || data?.data?.token;',
        '              if (token) {',
        '                for (const key of tokenEnvKeys) {',
        '                  process.env[key] = token;',
        '                }',
        '                return token;',
        '              }',
        '            }',
        '          } catch (e) {',
        '            // Try next',
        '          }',
        '        }',
        '      }',
        '    }',
        '',
        '    return null;',
        '  }',
        '',
        '  static async refreshReservationFixtureIfNeeded(',
        '    request: APIRequestContext,',
        '    options: {',
        '      reservationEnvKeys?: readonly string[];',
        '      staticIdEnvKeys?: readonly string[];',
        '      baseUrlEnvKeys?: readonly string[];',
        '      adminTokenEnvKeys?: readonly string[];',
        '      endpointCandidates?: readonly string[];',
        '      seedEndpointCandidates?: readonly string[];',
        '    } = {},',
        '  ): Promise<string | null> {',
        '    const reservationEnvKeys = options.reservationEnvKeys ?? ["TEST_RESERVATION_ID_TO_MANAGE", "RESERVATION_ID_TO_MANAGE", "TEST_RESERVATION_ID", "RESERVATION_ID"];',
        '    const staticIdEnvKeys = options.staticIdEnvKeys ?? ["TEST_RESERVATION_ID_TO_MANAGE", "RESERVATION_ID_TO_MANAGE", "TEST_RESERVATION_ID", "RESERVATION_ID", "TEST_ID", "ID"];',
        '    const baseUrlEnvKeys = options.baseUrlEnvKeys ?? ["TEST_BASE_URL", "BASE_URL", "baseUrl", "baseurl"];',
        '    const adminTokenEnvKeys = options.adminTokenEnvKeys ?? ["TEST_ADMIN_TOKEN", "ADMIN_TOKEN", "adminToken", "admintoken"];',
        `    const endpointCandidates = options.endpointCandidates ?? ${JSON.stringify(config_1.TEST_DATA_CONFIG.reservationEndpointCandidates)};`,
        `    const seedEndpointCandidates = options.seedEndpointCandidates ?? [process.env.TEST_CREATE_RESERVATION_ENDPOINT || ${JSON.stringify(config_1.TEST_DATA_CONFIG.createReservationEndpoint)}];`,
        '',
        '    const strictEnvKeys = Array.from(new Set([...reservationEnvKeys, ...staticIdEnvKeys]));',
        '    const currentReservationId = this.readFirstEnv(strictEnvKeys);',
        '',
        '    // STRICT BYPASS: if .env already provides any valid ID, do not run discovery calls.',
        '    if (currentReservationId) {',
        '      for (const key of strictEnvKeys) {',
        '        process.env[key] = currentReservationId;',
        '      }',
        '      return currentReservationId;',
        '    }',
        '    const baseUrl = this.readFirstEnv(baseUrlEnvKeys);',
        '    const adminToken = this.readFirstEnv(adminTokenEnvKeys);',
        '',
        '    if (!baseUrl || !adminToken) {',
        '      return currentReservationId || null;',
        '    }',
        '',
        '    for (const endpoint of endpointCandidates) {',
        '      const targetUrl = this.toAbsoluteUrl(baseUrl, String(endpoint ?? ""));',
        '      if (!targetUrl) continue;',
        '',
        '      try {',
        '        const response = await request.fetch(targetUrl, {',
        '          method: "GET",',
        '          headers: {',
        '            "Content-Type": "application/json",',
        '            "Authorization": `Bearer ${adminToken}`,',
        '          },',
        '        });',
        '',
        '        if (!response.ok()) continue;',
        '',
        '        const jsonData = await response.json().catch(() => null) as unknown;',
        '        if (jsonData === null) continue;',
        '',
        '        const uuidCandidates = new Set<string>();',
        '        this.collectUuidStrings(jsonData, uuidCandidates);',
        '',
        '        const ordered = Array.from(uuidCandidates);',
        '        const nextReservationId = ordered.find((value) => value !== currentReservationId) ?? ordered[0] ?? "";',
        '        if (!nextReservationId) continue;',
        '',
        '        for (const key of reservationEnvKeys) {',
        '          process.env[key] = nextReservationId;',
        '        }',
        '',
        '        return nextReservationId;',
        '      } catch {',
        '        // Try next candidate endpoint.',
        '      }',
        '    }',
        '',
        '    for (const seedEndpoint of seedEndpointCandidates) {',
        '      const targetUrl = this.toAbsoluteUrl(baseUrl, String(seedEndpoint ?? ""));',
        '      if (!targetUrl) continue;',
        '',
        `      const generatedPhone = \`${config_1.TEST_DATA_CONFIG.phonePrefix}\${String(Date.now()).slice(-${config_1.TEST_DATA_CONFIG.phoneDigits})}\`;`,
        '      const payload = {',
        `        fullName: \`${faker_1.faker.person.firstName()} \${faker.person.lastName()} E2E\`,`,
        '        phone: generatedPhone,',
        `        startDate: this.getFutureDateString(${config_1.TEST_DATA_CONFIG.seedStartOffset}),`,
        `        endDate: this.getFutureDateString(${config_1.TEST_DATA_CONFIG.seedEndOffset}),`,
        '      };',
        '',
        '      try {',
        '        const response = await request.fetch(targetUrl, {',
        '          method: "POST",',
        '          headers: {',
        '            "Content-Type": "application/json",',
        '          },',
        '          data: JSON.stringify(payload),',
        '        });',
        '        if (!response.ok()) continue;',
        '',
        '        const jsonData = await response.json().catch(() => null) as unknown;',
        '        if (jsonData === null) continue;',
        '',
        '        const uuidCandidates = new Set<string>();',
        '        this.collectUuidStrings(jsonData, uuidCandidates);',
        '        const nextReservationId = Array.from(uuidCandidates)[0] ?? "";',
        '        if (!nextReservationId) continue;',
        '',
        '        for (const key of reservationEnvKeys) {',
        '          process.env[key] = nextReservationId;',
        '        }',
        '',
        '        return nextReservationId;',
        '      } catch {',
        '        // Ignore seed errors and try next endpoint.',
        '      }',
        '    }',
        '',
        '    return currentReservationId || null;',
        '  }',
        '',
        '  static async refreshEntityFixtureIfNeeded(',
        '    request: APIRequestContext,',
        '    options: {',
        '      entityIdEnvKeys?: readonly string[];',
        '      reservationEnvKeys?: readonly string[];',
        '      staticIdEnvKeys?: readonly string[];',
        '      baseUrlEnvKeys?: readonly string[];',
        '      adminTokenEnvKeys?: readonly string[];',
        '      endpointCandidates?: readonly string[];',
        '      seedEndpointCandidates?: readonly string[];',
        '    } = {},',
        '  ): Promise<string | null> {',
        '    const aliasOptions = {',
        '      ...options,',
        '      reservationEnvKeys: options.entityIdEnvKeys ?? options.reservationEnvKeys,',
        '    };',
        '    return this.refreshReservationFixtureIfNeeded(request, aliasOptions);',
        '  }',
        '}',
        '',
        'export class ResponseValidator {',
        '  static expectStatus(response: APIResponse, expected: number | readonly number[]): void {',
        '    const status = response.status();',
        '    if (Array.isArray(expected)) {',
        '      expect(expected).toContain(status);',
        '      return;',
        '    }',
        '',
        '    expect(status).toBe(expected);',
        '  }',
        '',
        '  static expectOk(response: APIResponse): void {',
        '    expect(response.ok()).toBeTruthy();',
        '  }',
        '',
        '  static async safeJson<T = unknown>(response: APIResponse): Promise<T | null> {',
        '    const contentType = response.headers()["content-type"] || "";',
        '    if (!contentType.includes("application/json")) return null;',
        '    return response.json().catch(() => null) as Promise<T | null>;',
        '  }',
        '',
        '  static expectObject(value: unknown): void {',
        '    expect(value).not.toBeNull();',
        '    expect(typeof value).toBe("object");',
        '  }',
        '',
        '  static expectStringField(value: unknown, fieldPath: string): void {',
        '    const fieldValue = this.getFieldByPath(value, fieldPath);',
        '    expect(fieldValue, `[type] ${fieldPath} should exist`).not.toBeUndefined();',
        '    expect(typeof fieldValue).toBe("string");',
        '  }',
        '',
        '  static expectNumberField(value: unknown, fieldPath: string): void {',
        '    const fieldValue = this.getFieldByPath(value, fieldPath);',
        '    expect(fieldValue, `[type] ${fieldPath} should exist`).not.toBeUndefined();',
        '    expect(typeof fieldValue).toBe("number");',
        '  }',
        '',
        '  static expectBooleanField(value: unknown, fieldPath: string): void {',
        '    const fieldValue = this.getFieldByPath(value, fieldPath);',
        '    expect(fieldValue, `[type] ${fieldPath} should exist`).not.toBeUndefined();',
        '    expect(typeof fieldValue).toBe("boolean");',
        '  }',
        '',
        '  private static getFieldByPath(value: unknown, fieldPath: string): unknown {',
        '    if (!fieldPath) return value;',
        '',
        '    const normalizedPath = String(fieldPath)',
        '      .replace(new RegExp("\\\\[(\\\\d+)\\\\]", "g"), ".$1")',
        '      .split(".")',
        '      .map((part) => part.trim())',
        '      .filter(Boolean);',
        '',
        '    let cursor: unknown = value;',
        '    for (const part of normalizedPath) {',
        '      if (cursor === null || cursor === undefined) return undefined;',
        '',
        '      if (Array.isArray(cursor)) {',
        '        const index = Number(part);',
        '        if (!Number.isInteger(index)) return undefined;',
        '        cursor = cursor[index];',
        '        continue;',
        '      }',
        '',
        '      if (typeof cursor !== "object") return undefined;',
        '      cursor = (cursor as Record<string, unknown>)[part];',
        '    }',
        '',
        '    return cursor;',
        '  }',
        '}',
        '',
        ...(0, validators_1.buildRuntimeValidatorHelpers)(),
    ].join('\n');
}
function writeApiTestHelpers(outputRoot) {
    const helperDir = node_path_1.default.resolve(outputRoot, 'helpers');
    node_fs_1.default.mkdirSync(helperDir, { recursive: true });
    const helperPath = node_path_1.default.join(helperDir, 'api-test-helpers.ts');
    node_fs_1.default.writeFileSync(helperPath, buildApiTestHelpersContent(), 'utf8');
    return helperPath;
}
