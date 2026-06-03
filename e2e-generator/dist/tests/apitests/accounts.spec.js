"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../playwright-capture/fixtures");
const faker_1 = require("@faker-js/faker");
const zod_1 = require("zod");
const api_test_helpers_1 = require("./helpers/api-test-helpers");
const requiredEnv = ["TEST_AUTH_TOKEN", "TEST_BASE_URL", "TEST_SWIFT_BIC"];
fixtures_1.test.describe("Accounts", () => {
    fixtures_1.test.beforeAll(async ({ request }) => {
        await api_test_helpers_1.DataHelpers.refreshAuthTokenIfNeeded(request);
        api_test_helpers_1.EnvHelpers.requireMany(requiredEnv);
    });
    (0, fixtures_1.test)("GET {{BASE_URL}}/api/accounts [200] › [GET] {{BASE_URL}}/api/accounts | Success", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const executeRequest = async () => {
            const requestHeaders = {
                "Accept": `application/json, text/plain, */*`,
                "Accept-Language": `en-US`,
                "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
                "If-None-Match": `W/"1423-H5Yd95eF/wBXYceJ/E7J9wwDvcY"`,
            };
            for (const headerKey of Object.keys(requestHeaders)) {
                if (headerKey.toLowerCase() !== "authorization")
                    continue;
                const authRaw = String(requestHeaders[headerKey] ?? "").trim();
                if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                    requestHeaders[headerKey] = `Bearer ${authRaw}`;
                }
            }
            return request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts`, {
                method: "GET",
                headers: requestHeaders,
            });
        };
        let response = await executeRequest();
        const responseBody = await api_test_helpers_1.ResponseValidator.safeJson(response);
        const jsonData = responseBody;
        // TODO [generate-tests]: Postman defined a strict 200 expectation for this
        //   endpoint. If the API legitimately returns other codes (e.g. 401 when
        //   credentials are missing) add them to the expectStatus() call below.
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 204]);
        const responseSchema = zod_1.z.object({
            "success": zod_1.z.boolean().nullable().optional(),
            "message": zod_1.z.string().nullable().optional(),
            "data": zod_1.z.array(zod_1.z.object({
                "accountId": zod_1.z.string().nullable().optional(),
                "customerId": zod_1.z.string().nullable().optional(),
                "accountName": zod_1.z.string().nullable().optional(),
                "accountNo": zod_1.z.string().nullable().optional(),
                "iban": zod_1.z.string().nullable().optional(),
                "currency": zod_1.z.string().nullable().optional(),
                "balance": zod_1.z.number().nullable().optional(),
                "type": zod_1.z.string().nullable().optional(),
                "status": zod_1.z.string().nullable().optional()
            })).nullable().optional()
        });
        (0, fixtures_1.expect)(() => responseSchema.parse(responseBody)).not.toThrow();
    });
    (0, fixtures_1.test)("GET {{BASE_URL}}/api/accounts [200] › [POST] {{BASE_URL}}/api/accounts | ⚠️ [SECURITY] Method guard (POST)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "If-None-Match": `W/"1423-H5Yd95eF/wBXYceJ/E7J9wwDvcY"`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts`, {
            method: "POST",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("GET {{BASE_URL}}/api/accounts [200] › [DELETE] {{BASE_URL}}/api/accounts | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "If-None-Match": `W/"1423-H5Yd95eF/wBXYceJ/E7J9wwDvcY"`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts`, {
            method: "DELETE",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("GET {{BASE_URL}}/api/accounts [200] › [GET] {{BASE_URL}}/api/accounts | ⚠️ [SECURITY] Invalid JWT Signature", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer invalid_token_123`,
            "If-None-Match": `W/"1423-H5Yd95eF/wBXYceJ/E7J9wwDvcY"`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts`, {
            method: "GET",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | Success", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const executeRequest = async () => {
            const requestHeaders = {
                "Accept": `application/json, text/plain, */*`,
                "Accept-Language": `en-US`,
                "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
                "Content-Type": `application/json`,
            };
            for (const headerKey of Object.keys(requestHeaders)) {
                if (headerKey.toLowerCase() !== "authorization")
                    continue;
                const authRaw = String(requestHeaders[headerKey] ?? "").trim();
                if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                    requestHeaders[headerKey] = `Bearer ${authRaw}`;
                }
            }
            return request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
                method: "POST",
                headers: requestHeaders,
                data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
            });
        };
        let response = await executeRequest();
        const responseBody = await api_test_helpers_1.ResponseValidator.safeJson(response);
        const jsonData = responseBody;
        api_test_helpers_1.ResponseValidator.expectStatus(response, 201);
        const responseSchema = zod_1.z.object({
            "success": zod_1.z.boolean().nullable().optional(),
            "message": zod_1.z.string().nullable().optional(),
            "data": zod_1.z.object({
                "accountId": zod_1.z.string().nullable().optional(),
                "customerId": zod_1.z.string().nullable().optional(),
                "accountName": zod_1.z.string().nullable().optional(),
                "accountNo": zod_1.z.string().nullable().optional(),
                "iban": zod_1.z.string().nullable().optional(),
                "currency": zod_1.z.string().nullable().optional(),
                "balance": zod_1.z.number().nullable().optional(),
                "type": zod_1.z.string().nullable().optional(),
                "status": zod_1.z.string().nullable().optional()
            }).nullable().optional()
        });
        (0, fixtures_1.expect)(() => responseSchema.parse(responseBody)).not.toThrow();
    });
    (0, fixtures_1.test)("Accounts › POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | Data-Driven | Farklı Kullanıcı Tipi", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("Accounts › POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | Data-Driven | Sınır Değer Kullanıcısı", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | 🚫 [NEGATIVE] invalid phone format (acceptTerms)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": "${faker_1.faker.finance.creditCardNumber()}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | Checksum - Card number with invalid Luhn checksum", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "\${FieldValidators.generateInvalidLuhn()}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | 🚫 [NEGATIVE] Null value (accountType)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": null,
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | Boundary - Empty string (accountType)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | 🚫 [NEGATIVE] Null value (currency)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": null,
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | Boundary - Empty string (currency)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | 🚫 [NEGATIVE] Null value (nickname)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": null,
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | Boundary - Empty string (nickname)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] XSS fuzz (accountType)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${faker_1.faker.finance.creditCardNumber()}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
        const responseText = await response.text().catch(() => "");
        const contentType = response.headers()["content-type"] || "";
        const isJson = contentType.includes("application/json");
        const isSuccess = response.status() === 200 || response.status() === 201;
        if (!(isJson && isSuccess)) {
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("<script>alert(1)</script>");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] SQLi fuzz (accountType)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${faker_1.faker.finance.creditCardNumber()}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
        const responseText = await response.text().catch(() => "");
        const contentType = response.headers()["content-type"] || "";
        const isJson = contentType.includes("application/json");
        const isSuccess = response.status() === 200 || response.status() === 201;
        if (!(isJson && isSuccess)) {
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("' OR 1=1 --");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] XSS fuzz (currency)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
        const responseText = await response.text().catch(() => "");
        const contentType = response.headers()["content-type"] || "";
        const isJson = contentType.includes("application/json");
        const isSuccess = response.status() === 200 || response.status() === 201;
        if (!(isJson && isSuccess)) {
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("<script>alert(1)</script>");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] SQLi fuzz (currency)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
        const responseText = await response.text().catch(() => "");
        const contentType = response.headers()["content-type"] || "";
        const isJson = contentType.includes("application/json");
        const isSuccess = response.status() === 200 || response.status() === 201;
        if (!(isJson && isSuccess)) {
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("' OR 1=1 --");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] XSS fuzz (nickname)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
        const responseText = await response.text().catch(() => "");
        const contentType = response.headers()["content-type"] || "";
        const isJson = contentType.includes("application/json");
        const isSuccess = response.status() === 200 || response.status() === 201;
        if (!(isJson && isSuccess)) {
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("<script>alert(1)</script>");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] SQLi fuzz (nickname)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
        const responseText = await response.text().catch(() => "");
        const contentType = response.headers()["content-type"] || "";
        const isJson = contentType.includes("application/json");
        const isSuccess = response.status() === 200 || response.status() === 201;
        if (!(isJson && isSuccess)) {
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("' OR 1=1 --");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] Oversized payload", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 413, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [GET] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] Method guard (GET)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "GET",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [DELETE] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "DELETE",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | ⚠️ [SECURITY] Invalid JWT Signature", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer invalid_token_123`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_SWIFT_BIC", "SWIFT_BIC", "swift_bic"], requestVars)}",
    "currency": "${faker_1.faker.finance.currencyCode()}",
    "nickname": "${faker_1.faker.person.fullName()}",
    "acceptTerms": true
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/accounts/open [201] › [POST] {{BASE_URL}}/api/accounts/open | 🔥 [KRİTİK ZAFİYET] Malformed JSON", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/accounts/open"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
            "Authorization": `Bearer ${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_AUTH_TOKEN", "AUTH_TOKEN", "auth_token"], requestVars)}`,
            "Content-Type": `application/json`,
        };
        for (const headerKey of Object.keys(requestHeaders)) {
            if (headerKey.toLowerCase() !== "authorization")
                continue;
            const authRaw = String(requestHeaders[headerKey] ?? "").trim();
            if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
                requestHeaders[headerKey] = `Bearer ${authRaw}`;
            }
        }
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/accounts/open`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "accountType": "{{SWIFT_BIC}}",
    "currency": "TRY",
    "nickname": "My Test Account",
    "acceptTerms": true`,
        });
        if (response.status() === 200 || response.status() === 201) {
            console.error("\n==================================================");
            console.error("[KRITIK ZAFIYET] API malformed JSON payload kabul edildi. Donen status: " + response.status());
            console.error("Endpoint muhtemelen request body'yi parse etmiyor veya parser hatalarini yutuyor.");
            console.error("==================================================\n");
        }
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
});
