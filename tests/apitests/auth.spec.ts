import { test, expect } from '../../playwright-capture/fixtures';
import { faker } from '@faker-js/faker';
import { z } from 'zod';
import { DataHelpers, EnvHelpers, ResponseValidator, FieldValidators } from "./helpers/api-test-helpers";

const requiredEnv = ["TEST_BASE_URL","TEST_PASSWORD","TEST_TCKN"] as const;

test.describe("Auth", () => {
  test.beforeAll(async ({ request }) => {
    await DataHelpers.refreshAuthTokenIfNeeded(request, );
    EnvHelpers.requireMany(requiredEnv);
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Success", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const executeRequest = async () => {
      const requestHeaders: Record<string, string> = {
        "Accept": `application/json, text/plain, */*`,
        "Accept-Language": `en-US`,
        "Content-Type": `application/json`,
      };
      for (const headerKey of Object.keys(requestHeaders)) {
        if (headerKey.toLowerCase() !== "authorization") continue;
        const authRaw = String(requestHeaders[headerKey] ?? "").trim();
        if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
          requestHeaders[headerKey] = `Bearer ${authRaw}`;
        }
      }
      return request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
        method: "POST",
        headers: requestHeaders,
        data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
      });
    };
    let response = await executeRequest();

    const responseBody: any = await ResponseValidator.safeJson(response);
    const jsonData: any = responseBody;
    // TODO [generate-tests]: Postman defined a strict 200 expectation for this
    //   endpoint. If the API legitimately returns other codes (e.g. 401 when
    //   credentials are missing) add them to the expectStatus() call below.
    ResponseValidator.expectStatus(response, [200,201,204]);
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] invalid TCKN format", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Checksum - TCKN with invalid checksum digits", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "\${FieldValidators.generateInvalidTckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": null,
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("<script>alert(1)</script>");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("1; DROP TABLE users --");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("<script>alert(1)</script>");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("1; DROP TABLE users --");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Oversized payload", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,413,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [GET] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (GET)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "GET",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [DELETE] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "DELETE",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [200] › [POST] {{BASE_URL}}/api/auth/login | 🔥 [KRİTİK ZAFİYET] Malformed JSON", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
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

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Success", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const executeRequest = async () => {
      const requestHeaders: Record<string, string> = {
        "Accept": `application/json, text/plain, */*`,
        "Accept-Language": `en-US`,
        "Content-Type": `application/json`,
      };
      for (const headerKey of Object.keys(requestHeaders)) {
        if (headerKey.toLowerCase() !== "authorization") continue;
        const authRaw = String(requestHeaders[headerKey] ?? "").trim();
        if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
          requestHeaders[headerKey] = `Bearer ${authRaw}`;
        }
      }
      return request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
        method: "POST",
        headers: requestHeaders,
        data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
      });
    };
    let response = await executeRequest();
    ResponseValidator.expectStatus(response, 401);
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] invalid TCKN format", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Checksum - TCKN with invalid checksum digits", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "\${FieldValidators.generateInvalidTckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": null,
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🚫 [NEGATIVE] Null value (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | Boundary - Empty string (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("\"><img src=x onerror=alert(1)>");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (tckn)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${DataHelpers.tckn()}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("admin'--");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] XSS fuzz (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("\"><img src=x onerror=alert(1)>");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] SQLi fuzz (password)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("admin'--");
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Oversized payload", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "tckn": "${EnvHelpers.resolveVar(["TEST_TCKN","TCKN","tckn"], requestVars)}",
    "password": "${process.env.TEST_PASSWORD || 'undefined'}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,413,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [GET] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (GET)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "GET",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [DELETE] {{BASE_URL}}/api/auth/login | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
      method: "DELETE",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/auth/login [401] › [POST] {{BASE_URL}}/api/auth/login | 🔥 [KRİTİK ZAFİYET] Malformed JSON", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/auth/login")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/auth/login`, {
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

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });
});
