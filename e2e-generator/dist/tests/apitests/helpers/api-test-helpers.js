"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FieldValidators = exports.ResponseValidator = exports.DataHelpers = exports.EnvHelpers = void 0;
const test_1 = require("@playwright/test");
const node_crypto_1 = require("node:crypto");
const faker_1 = require("@faker-js/faker");
class EnvHelpers {
    static requireEnv(name) {
        const raw = process.env[name];
        const value = String(raw ?? "").trim();
        if (!value || value.toUpperCase().includes("CHANGE_ME")) {
            throw new Error(`[HATA] Zorunlu ortam degiskeni eksik: ${name}`);
        }
        return value;
    }
    static requireMany(names) {
        for (const name of names) {
            this.requireEnv(name);
        }
    }
    static resolveVar(candidates, runtimeVars = {}) {
        const list = Array.isArray(candidates) ? candidates : [candidates];
        for (const candidate of list) {
            const key = String(candidate ?? "").trim();
            if (!key)
                continue;
            if (Object.prototype.hasOwnProperty.call(runtimeVars, key)) {
                return String(runtimeVars[key] ?? "");
            }
            const envValue = process.env[key];
            if (envValue !== undefined && envValue !== null && String(envValue).trim() !== "") {
                return String(envValue);
            }
        }
        if (list.length > 0) {
            return this.requireEnv(String(list[0]));
        }
        throw new Error("[HATA] Ortam degiskeni cozumlenemedi: aday listesi bos");
    }
}
exports.EnvHelpers = EnvHelpers;
class DataHelpers {
    static newRequestVars(initial = {}) {
        return { ...initial };
    }
    static toString(value) {
        if (value === undefined || value === null)
            return "";
        if (typeof value === "string")
            return value;
        return String(value);
    }
    static isoDate(offsetDays = 0) {
        return this.getFutureDateString(offsetDays);
    }
    static getFutureDateString(offsetDays = 30) {
        const d = new Date();
        d.setUTCDate(d.getUTCDate() + offsetDays);
        return d.toISOString().slice(0, 10);
    }
    static getPastDateString(offsetDays = 7) {
        const d = new Date();
        d.setUTCDate(d.getUTCDate() - offsetDays);
        return d.toISOString().slice(0, 10);
    }
    static tckn() {
        const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
        if (digits[0] === 0)
            digits[0] = 1;
        const sumOdd = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
        const sumEven = digits[1] + digits[3] + digits[5] + digits[7];
        const d10 = (sumOdd * 7 - sumEven) % 10;
        const d11 = (digits.reduce((a, b) => a + b, 0) + d10) % 10;
        return digits.join("") + d10 + d11;
    }
    static validateIban(iban) {
        const str = iban.replace(/[^A-Z0-9]/gi, "").toUpperCase();
        const rearranged = str.slice(4) + str.slice(0, 4);
        const numeric = rearranged.split("").map(c => {
            const n = c.charCodeAt(0);
            return n >= 65 && n <= 90 ? String(n - 55) : c;
        }).join("");
        return Number(BigInt(numeric) % 97n) === 1;
    }
    /** Generates a checksum-invalid IBAN for negative testing */
    static generateInvalidIban(countryCode = "TR") {
        const lengths = { TR: 26, DE: 22, GB: 22, FR: 27, NL: 18, IT: 27, ES: 24 };
        const len = lengths[countryCode] ?? 26;
        const bban = Array.from({ length: len - 4 }, () => Math.floor(Math.random() * 10)).join("");
        const candidate = `${countryCode}00${bban}`;
        // Verify the generated value is actually invalid (edge case safety)
        if (!this.validateIban(candidate))
            return candidate;
        // Cosmic-luck fallback: flip last digit to break checksum
        const last = Number(candidate.slice(-1));
        return candidate.slice(0, -1) + String((last + 1) % 10);
    }
    static iban(countryCode = "TR", bankCode = "00062") {
        // Generate a random BBAN: bankCode (5d) + branch (4d) + account (11d)
        const branch = Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join("");
        const account = Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join("");
        const bban = bankCode + branch + account;
        // ISO 7064 mod-97 check digit calculation
        const rearranged = bban + countryCode + "00";
        const numeric = rearranged.split("").map((c) => {
            const n = c.charCodeAt(0);
            return n >= 65 && n <= 90 ? String(n - 55) : c;
        }).join("");
        const checkNum = 98 - Number(BigInt(numeric) % 97n);
        const checkDigits = String(checkNum).padStart(2, "0");
        return countryCode + checkDigits + bban;
    }
    static vkn() {
        // Turkish Tax ID (Vergi Kimlik Numarası) — 10 digits with mod-11 checksum
        const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
        if (digits[0] === 0)
            digits[0] = Math.floor(Math.random() * 9) + 1;
        let sum = 0;
        for (let i = 0; i < 9; i++) {
            const power = Math.pow(2, 9 - i) % 9;
            sum += ((digits[i] + power) % 9) * (i % 2 === 0 ? 7 : 1);
        }
        const check = (10 - (sum % 10)) % 10;
        return digits.join("") + check;
    }
    static swiftBic(countryCode = "TR") {
        // [HC-FIX-02] Override via SWIFT_BANK_CODES env (comma-separated 4-8 char codes).
        const defaultCodes = ["TGBA", "AKBK", "ISCTR", "GARAN", "YAPIK", "DENIZ", "FINBN", "HSBCT",
            "CHASGB", "BARCGB", "DEUTS", "BNPFR", "CRESUS", "ABNAML", "INGBNL"];
        const envCodes = process.env.SWIFT_BANK_CODES
            ? process.env.SWIFT_BANK_CODES.split(",").map(s => s.trim().toUpperCase()).filter(s => s.length >= 4)
            : null;
        const bankCodes = envCodes && envCodes.length > 0 ? envCodes : defaultCodes;
        const bank = bankCodes[Math.floor(Math.random() * bankCodes.length)];
        const suffix = Array.from({ length: 3 }, () => "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[Math.floor(Math.random() * 36)]).join("");
        return bank + countryCode + suffix;
    }
    static accountType() {
        // [HC-FIX-03] Override via ACCOUNT_TYPE_VALUES env (comma-separated).
        const defaultTypes = ["VADESIZ", "VADELI", "YATIRIM", "DÖVIZ", "ALTIN",
            "CURRENT", "SAVINGS", "INVESTMENT", "FOREX", "DEPOSIT"];
        const envTypes = process.env.ACCOUNT_TYPE_VALUES
            ? process.env.ACCOUNT_TYPE_VALUES.split(",").map(s => s.trim()).filter(Boolean)
            : null;
        const types = envTypes && envTypes.length > 0 ? envTypes : defaultTypes;
        return types[Math.floor(Math.random() * types.length)] ?? defaultTypes[0];
    }
    static transactionType() {
        // [HC-FIX-03] Override via TRANSACTION_TYPE_VALUES env (comma-separated).
        const defaultTypes = ["TRANSFER", "EFT", "HAVALE", "SWIFT", "ODEME", "IADE",
            "WIRE", "SEPA", "ACH", "PAYMENT", "REFUND", "CREDIT", "DEBIT"];
        const envTypes = process.env.TRANSACTION_TYPE_VALUES
            ? process.env.TRANSACTION_TYPE_VALUES.split(",").map(s => s.trim()).filter(Boolean)
            : null;
        const types = envTypes && envTypes.length > 0 ? envTypes : defaultTypes;
        return types[Math.floor(Math.random() * types.length)] ?? defaultTypes[0];
    }
    static merchantId() {
        // 15-digit terminal/merchant ID
        return Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join("");
    }
    static uuid() {
        return (0, node_crypto_1.randomUUID)();
    }
    static readFirstEnv(keys) {
        for (const key of keys) {
            const value = String(process.env[key] ?? "").trim();
            if (!value || value.toUpperCase().includes("CHANGE_ME"))
                continue;
            return value;
        }
        return "";
    }
    static toAbsoluteUrl(baseUrl, endpoint) {
        if (/^https?:\/\//i.test(endpoint))
            return endpoint;
        const normalizedBase = String(baseUrl).replace(/\/+$/, "");
        const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
        return `${normalizedBase}${normalizedPath}`;
    }
    static collectUuidStrings(input, bucket, depth = 0) {
        if (depth > 6 || bucket.size >= 20)
            return;
        if (input === null || input === undefined)
            return;
        if (typeof input === "string") {
            const matches = input.match(/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi);
            if (!matches)
                return;
            for (const match of matches) {
                bucket.add(match);
            }
            return;
        }
        if (Array.isArray(input)) {
            for (const item of input) {
                this.collectUuidStrings(item, bucket, depth + 1);
            }
            return;
        }
        if (typeof input !== "object")
            return;
        const record = input;
        for (const key of ["id", "reservationId", "reservation_id", "reservation", "data"]) {
            if (!(key in record))
                continue;
            this.collectUuidStrings(record[key], bucket, depth + 1);
        }
        for (const value of Object.values(record)) {
            this.collectUuidStrings(value, bucket, depth + 1);
        }
    }
    static async refreshAuthTokenIfNeeded(request, options = {}) {
        const tokenEnvKeys = options.tokenEnvKeys ?? ["TEST_AUTH_TOKEN", "AUTH_TOKEN", "TEST_ADMIN_TOKEN", "ADMIN_TOKEN"];
        const credentialPairs = [
            ...(options.preferMockbank ? [{ username: "testuser", password: "password123" }] : []),
            {
                username: this.readFirstEnv(["TEST_ADMIN_EMAIL", "ADMIN_EMAIL"]),
                password: this.readFirstEnv(["TEST_ADMIN_PASSWORD", "ADMIN_PASSWORD"])
            },
            {
                username: this.readFirstEnv(["TEST_USERNAME", "USERNAME", "TEST_ADMIN_USERNAME"]),
                password: this.readFirstEnv(["TEST_PASSWORD", "PASSWORD"])
            },
            ...(options.preferMockbank ? [] : [{ username: "testuser", password: "password123" }])
        ].filter(p => p.username && p.password);
        const supabaseUrl = this.readFirstEnv(["TEST_VITE_SUPABASE_URL", "VITE_SUPABASE_URL", "SUPABASE_URL"]);
        const supabaseKey = this.readFirstEnv(["TEST_VITE_SUPABASE_ANON_KEY", "VITE_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY"]);
        const baseUrl = this.readFirstEnv(options.baseUrlEnvKeys ?? ["TEST_BASE_URL", "BASE_URL", "baseUrl"]);
        for (const { username, password } of credentialPairs) {
            // First try Supabase if configured and we do not prefer mockbank
            if (supabaseUrl && supabaseKey && username.includes("@") && !options.preferMockbank) {
                try {
                    const tokenUrl = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/token?grant_type=password`;
                    const response = await request.fetch(tokenUrl, {
                        method: "POST",
                        headers: {
                            "apikey": supabaseKey,
                            "Content-Type": "application/json",
                            "Accept": "application/json",
                        },
                        data: { email: username, password }
                    });
                    if (response.ok()) {
                        const data = await response.json().catch(() => null);
                        const token = data?.access_token || data?.token || data?.jwt || data?.data?.token;
                        if (token) {
                            for (const key of tokenEnvKeys) {
                                process.env[key] = token;
                            }
                            return token;
                        }
                    }
                }
                catch (e) {
                    // Fallback
                }
            }
            // Try standard API login endpoints as fallback
            if (baseUrl) {
                const loginEndpoints = ["/api/auth/login", "/api/v1/auth/login", "/auth/login", "/api/mockbank/auth/login"];
                for (const endpoint of loginEndpoints) {
                    try {
                        const targetUrl = this.toAbsoluteUrl(baseUrl, endpoint);
                        const response = await request.fetch(targetUrl, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            data: { email: username, password, username } // Send both email and username just in case
                        });
                        if (response.ok()) {
                            const data = await response.json().catch(() => null);
                            const token = data?.access_token || data?.token || data?.jwt || data?.data?.token;
                            if (token) {
                                for (const key of tokenEnvKeys) {
                                    process.env[key] = token;
                                }
                                return token;
                            }
                        }
                    }
                    catch (e) {
                        // Try next
                    }
                }
            }
        }
        return null;
    }
    static async refreshReservationFixtureIfNeeded(request, options = {}) {
        const reservationEnvKeys = options.reservationEnvKeys ?? ["TEST_RESERVATION_ID_TO_MANAGE", "RESERVATION_ID_TO_MANAGE", "TEST_RESERVATION_ID", "RESERVATION_ID"];
        const staticIdEnvKeys = options.staticIdEnvKeys ?? ["TEST_RESERVATION_ID_TO_MANAGE", "RESERVATION_ID_TO_MANAGE", "TEST_RESERVATION_ID", "RESERVATION_ID", "TEST_ID", "ID"];
        const baseUrlEnvKeys = options.baseUrlEnvKeys ?? ["TEST_BASE_URL", "BASE_URL", "baseUrl", "baseurl"];
        const adminTokenEnvKeys = options.adminTokenEnvKeys ?? ["TEST_ADMIN_TOKEN", "ADMIN_TOKEN", "adminToken", "admintoken"];
        const endpointCandidates = options.endpointCandidates ?? ["/api/admin/reservations", "/api/reservations", "/api/my-reservations"];
        const seedEndpointCandidates = options.seedEndpointCandidates ?? [process.env.TEST_CREATE_RESERVATION_ENDPOINT || "/api/create-reservation"];
        const strictEnvKeys = Array.from(new Set([...reservationEnvKeys, ...staticIdEnvKeys]));
        const currentReservationId = this.readFirstEnv(strictEnvKeys);
        // STRICT BYPASS: if .env already provides any valid ID, do not run discovery calls.
        if (currentReservationId) {
            for (const key of strictEnvKeys) {
                process.env[key] = currentReservationId;
            }
            return currentReservationId;
        }
        const baseUrl = this.readFirstEnv(baseUrlEnvKeys);
        const adminToken = this.readFirstEnv(adminTokenEnvKeys);
        if (!baseUrl || !adminToken) {
            return currentReservationId || null;
        }
        for (const endpoint of endpointCandidates) {
            const targetUrl = this.toAbsoluteUrl(baseUrl, String(endpoint ?? ""));
            if (!targetUrl)
                continue;
            try {
                const response = await request.fetch(targetUrl, {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${adminToken}`,
                    },
                });
                if (!response.ok())
                    continue;
                const jsonData = await response.json().catch(() => null);
                if (jsonData === null)
                    continue;
                const uuidCandidates = new Set();
                this.collectUuidStrings(jsonData, uuidCandidates);
                const ordered = Array.from(uuidCandidates);
                const nextReservationId = ordered.find((value) => value !== currentReservationId) ?? ordered[0] ?? "";
                if (!nextReservationId)
                    continue;
                for (const key of reservationEnvKeys) {
                    process.env[key] = nextReservationId;
                }
                return nextReservationId;
            }
            catch {
                // Try next candidate endpoint.
            }
        }
        for (const seedEndpoint of seedEndpointCandidates) {
            const targetUrl = this.toAbsoluteUrl(baseUrl, String(seedEndpoint ?? ""));
            if (!targetUrl)
                continue;
            const generatedPhone = `+90${String(Date.now()).slice(-10)}`;
            const payload = {
                fullName: `Manuela ${faker_1.faker.person.lastName()} E2E`,
                phone: generatedPhone,
                startDate: this.getFutureDateString(30),
                endDate: this.getFutureDateString(31),
            };
            try {
                const response = await request.fetch(targetUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    data: JSON.stringify(payload),
                });
                if (!response.ok())
                    continue;
                const jsonData = await response.json().catch(() => null);
                if (jsonData === null)
                    continue;
                const uuidCandidates = new Set();
                this.collectUuidStrings(jsonData, uuidCandidates);
                const nextReservationId = Array.from(uuidCandidates)[0] ?? "";
                if (!nextReservationId)
                    continue;
                for (const key of reservationEnvKeys) {
                    process.env[key] = nextReservationId;
                }
                return nextReservationId;
            }
            catch {
                // Ignore seed errors and try next endpoint.
            }
        }
        return currentReservationId || null;
    }
    static async refreshEntityFixtureIfNeeded(request, options = {}) {
        const aliasOptions = {
            ...options,
            reservationEnvKeys: options.entityIdEnvKeys ?? options.reservationEnvKeys,
        };
        return this.refreshReservationFixtureIfNeeded(request, aliasOptions);
    }
}
exports.DataHelpers = DataHelpers;
class ResponseValidator {
    static expectStatus(response, expected) {
        const status = response.status();
        if (Array.isArray(expected)) {
            (0, test_1.expect)(expected).toContain(status);
            return;
        }
        (0, test_1.expect)(status).toBe(expected);
    }
    static expectOk(response) {
        (0, test_1.expect)(response.ok()).toBeTruthy();
    }
    static async safeJson(response) {
        return response.json().catch(() => null);
    }
    static expectObject(value) {
        (0, test_1.expect)(value).not.toBeNull();
        (0, test_1.expect)(typeof value).toBe("object");
    }
    static expectStringField(value, fieldPath) {
        const fieldValue = this.getFieldByPath(value, fieldPath);
        (0, test_1.expect)(fieldValue, `[type] ${fieldPath} should exist`).not.toBeUndefined();
        (0, test_1.expect)(typeof fieldValue).toBe("string");
    }
    static expectNumberField(value, fieldPath) {
        const fieldValue = this.getFieldByPath(value, fieldPath);
        (0, test_1.expect)(fieldValue, `[type] ${fieldPath} should exist`).not.toBeUndefined();
        (0, test_1.expect)(typeof fieldValue).toBe("number");
    }
    static expectBooleanField(value, fieldPath) {
        const fieldValue = this.getFieldByPath(value, fieldPath);
        (0, test_1.expect)(fieldValue, `[type] ${fieldPath} should exist`).not.toBeUndefined();
        (0, test_1.expect)(typeof fieldValue).toBe("boolean");
    }
    static getFieldByPath(value, fieldPath) {
        if (!fieldPath)
            return value;
        const normalizedPath = String(fieldPath)
            .replace(new RegExp("\\[(\\d+)\\]", "g"), ".$1")
            .split(".")
            .map((part) => part.trim())
            .filter(Boolean);
        let cursor = value;
        for (const part of normalizedPath) {
            if (cursor === null || cursor === undefined)
                return undefined;
            if (Array.isArray(cursor)) {
                const index = Number(part);
                if (!Number.isInteger(index))
                    return undefined;
                cursor = cursor[index];
                continue;
            }
            if (typeof cursor !== "object")
                return undefined;
            cursor = cursor[part];
        }
        return cursor;
    }
}
exports.ResponseValidator = ResponseValidator;
// ── Runtime Validators (auto-generated) ──────────────────────────
class FieldValidators {
    /** IBAN — ISO 13616 MOD-97 checksum */
    static validateIban(value) {
        const raw = value.replace(/\s+/g, "").toUpperCase();
        if (raw.length < 5 || !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(raw))
            return false;
        const bban = raw.slice(4);
        const rearranged = bban + raw.slice(0, 4);
        const numeric = rearranged.split("").map((c) => {
            const n = c.charCodeAt(0);
            return n >= 65 && n <= 90 ? String(n - 55) : c;
        }).join("");
        let remainder = 0;
        for (let i = 0; i < numeric.length; i++) {
            remainder = (remainder * 10 + Number(numeric[i])) % 97;
        }
        return remainder === 1;
    }
    /** TCKN — TR Kimlik No checksum */
    static validateTckn(value) {
        if (value.length !== 11 || !/^\d{11}$/.test(value) || value[0] === "0")
            return false;
        const d = value.split("").map(Number);
        const sumOdd = d[0] + d[2] + d[4] + d[6] + d[8];
        const sumEven = d[1] + d[3] + d[5] + d[7];
        const d10 = ((sumOdd * 7 - sumEven) % 10 + 10) % 10;
        if (d[9] !== d10)
            return false;
        const sumFirst10 = d.slice(0, 10).reduce((a, b) => a + b, 0);
        return d[10] === sumFirst10 % 10;
    }
    /** Luhn — MOD-10 checksum (credit/debit cards) */
    static validateLuhn(value) {
        const raw = value.replace(/[\s-]/g, "");
        if (!/^\d{13,19}$/.test(raw))
            return false;
        let sum = 0, alt = false;
        for (let i = raw.length - 1; i >= 0; i--) {
            let n = Number(raw[i]);
            if (alt) {
                n *= 2;
                if (n > 9)
                    n -= 9;
            }
            sum += n;
            alt = !alt;
        }
        return sum % 10 === 0;
    }
    /** VKN — TR Vergi Kimlik No checksum */
    static validateVkn(value) {
        if (value.length !== 10 || !/^\d{10}$/.test(value))
            return false;
        const d = value.split("").map(Number);
        let sum = 0;
        for (let i = 0; i < 9; i++) {
            const tmp = (d[i] + (9 - i)) % 10;
            const pow = Math.pow(2, 9 - i) % 9 || 9;
            sum += (tmp * pow) % 9;
        }
        return d[9] === (10 - (sum % 10)) % 10;
    }
    /** SWIFT/BIC — ISO 9362 format */
    static validateSwiftBic(value) {
        const raw = value.trim().toUpperCase();
        return /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(raw);
    }
    /** Generates a checksum-invalid IBAN for negative testing */
    static generateInvalidIban(countryCode = "TR") {
        const lengths = { TR: 26, DE: 22, GB: 22, FR: 27, NL: 18, IT: 27, ES: 24 };
        const len = lengths[countryCode] ?? 26;
        const bban = Array.from({ length: len - 4 }, () => Math.floor(Math.random() * 10)).join("");
        return `${countryCode}00${bban}`;
    }
    /** Generates a checksum-invalid TCKN for negative testing */
    static generateInvalidTckn() {
        const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
        if (d[0] === 0)
            d[0] = 1;
        const sumOdd = d[0] + d[2] + d[4] + d[6] + d[8];
        const sumEven = d[1] + d[3] + d[5] + d[7];
        const correct10 = ((sumOdd * 7 - sumEven) % 10 + 10) % 10;
        const broken10 = (correct10 + 1) % 10;
        const sum10 = d.reduce((a, b) => a + b, 0) + broken10;
        return d.join("") + broken10 + (sum10 % 10);
    }
    /** Generates a Luhn-invalid card number for negative testing */
    static generateInvalidLuhn() {
        const d = [4, 5, 3, 2];
        for (let i = 4; i < 15; i++)
            d.push(Math.floor(Math.random() * 10));
        let sum = 0, alt = true;
        for (let i = d.length - 1; i >= 0; i--) {
            let n = d[i];
            if (alt) {
                n *= 2;
                if (n > 9)
                    n -= 9;
            }
            sum += n;
            alt = !alt;
        }
        d.push(((10 - (sum % 10)) % 10 + 1) % 10);
        return d.join("");
    }
    /** Generates a checksum-invalid VKN for negative testing */
    static generateInvalidVkn() {
        const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
        if (d[0] === 0)
            d[0] = Math.floor(Math.random() * 9) + 1;
        let sum = 0;
        for (let i = 0; i < 9; i++) {
            const tmp = (d[i] + (9 - i)) % 10;
            const pow = Math.pow(2, 9 - i) % 9 || 9;
            sum += (tmp * pow) % 9;
        }
        const correct = (10 - (sum % 10)) % 10;
        return d.join("") + ((correct + 1) % 10);
    }
    /** Referans numarasi uretici */
    static referenceNumber(length = 12) {
        return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");
    }
    /** Sube kodu uretici */
    static branchCode(length = 4) {
        return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("").padStart(length, "0");
    }
    /** Hesap numarasi uretici */
    static accountNumber(length = 10) {
        return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");
    }
}
exports.FieldValidators = FieldValidators;
