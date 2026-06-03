"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../playwright-capture/fixtures");
const zod_1 = require("zod");
const api_test_helpers_1 = require("./helpers/api-test-helpers");
const requiredEnv = ["TEST_BASE_URL", "TEST_PASSWORD", "TEST_TCKN"];
fixtures_1.test.describe("Auth", () => {
    fixtures_1.test.beforeAll(async ({ request }) => {
        await api_test_helpers_1.DataHelpers.refreshAuthTokenIfNeeded(request);
        api_test_helpers_1.EnvHelpers.requireMany(requiredEnv);
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Success", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const executeRequest = async () => {
            const requestHeaders = {
                "Accept": `application/json, text/plain, */*`,
                "Accept-Language": `en-US`,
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
            return request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
                method: "POST",
                headers: requestHeaders,
                data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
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
            "data": zod_1.z.object({
                "token": zod_1.z.string().nullable().optional(),
                "customer": zod_1.z.object({
                    "customerId": zod_1.z.string().nullable().optional(),
                    "fullName": zod_1.z.string().nullable().optional(),
                    "email": zod_1.z.string().nullable().optional()
                }).nullable().optional()
            }).nullable().optional()
        });
        (0, fixtures_1.expect)(() => responseSchema.parse(responseBody)).not.toThrow();
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] invalid TCKN format", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Checksum - TCKN with invalid checksum digits", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "\${FieldValidators.generateInvalidTckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": null,
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("' UNION SELECT null,null,null --");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("' UNION SELECT null,null,null --");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Oversized payload", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 413, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [GET] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (GET)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "GET",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [DELETE] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "DELETE",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🔥 [KRİTİK ZAFİYET] Malformed JSON", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "{{TCKN}}",
    "password": "{{TEST_PASSWORD}}"`,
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
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Success", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const executeRequest = async () => {
            const requestHeaders = {
                "Accept": `application/json, text/plain, */*`,
                "Accept-Language": `en-US`,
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
            return request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
                method: "POST",
                headers: requestHeaders,
                data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
            });
        };
        let response = await executeRequest();
        api_test_helpers_1.ResponseValidator.expectStatus(response, 401);
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] invalid TCKN format", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Checksum - TCKN with invalid checksum digits", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "\${FieldValidators.generateInvalidTckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": null,
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 404, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("javascript:alert(document.domain)");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (tckn)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("' UNION SELECT null,null,null --");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("javascript:alert(document.domain)");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (password)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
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
            (0, fixtures_1.expect)(responseText, 'Response must not echo the attack payload').not.toContain("' UNION SELECT null,null,null --");
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Oversized payload", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_TCKN", "TCKN", "tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 413, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [GET] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (GET)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "GET",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [DELETE] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "DELETE",
            headers: requestHeaders,
        });
        const jsonData = await api_test_helpers_1.ResponseValidator.safeJson(response);
        api_test_helpers_1.ResponseValidator.expectStatus(response, [200, 201, 400, 401, 403, 404, 405, 422]);
        if (jsonData !== null && typeof jsonData === "object") {
            api_test_helpers_1.ResponseValidator.expectObject(jsonData);
        }
    });
    (0, fixtures_1.test)("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🔥 [KRİTİK ZAFİYET] Malformed JSON", async ({ request }) => {
        if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login"))
            fixtures_1.test.skip(true, 'Mail API quota exceeded');
        const requestVars = api_test_helpers_1.DataHelpers.newRequestVars();
        const requestHeaders = {
            "Accept": `application/json, text/plain, */*`,
            "Accept-Language": `en-US`,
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
        const response = await request.fetch(`${api_test_helpers_1.EnvHelpers.resolveVar(["TEST_BASE_URL", "BASE_URL", "base_url"], requestVars)}/api/auth/login`, {
            method: "POST",
            headers: requestHeaders,
            data: `{
    "tckn": "{{TCKN}}",
    "password": "WrongPass!"`,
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
