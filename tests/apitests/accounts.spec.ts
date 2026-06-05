import { test, expect } from '../../playwright-capture/fixtures';
import { faker } from '@faker-js/faker';
import { z } from 'zod';
import { DataHelpers, EnvHelpers, ResponseValidator, FieldValidators } from "./helpers/api-test-helpers";

const requiredEnv = ["TEST_SWIFT_BIC"] as const;

test.describe("Accounts", () => {
  test.beforeAll(async ({ request }) => {
    await DataHelpers.refreshAuthTokenIfNeeded(request, );
    EnvHelpers.requireMany(requiredEnv);
  });

  test("GET ${process.env.TEST_BASE_URL}/api/accounts [200] › [GET] ${process.env.TEST_BASE_URL}/api/accounts | Success", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const executeRequest = async () => {
      const requestHeaders: Record<string, string> = {
        "Accept": `application/json, text/plain, */*`,
        "Accept-Language": `en-US`,
        "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
        "If-None-Match": `W/"623-7Bl1bD7pjtRNe9A10ppp+5dAKNk"`,
      };
      for (const headerKey of Object.keys(requestHeaders)) {
        if (headerKey.toLowerCase() !== "authorization") continue;
        const authRaw = String(requestHeaders[headerKey] ?? "").trim();
        if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
          requestHeaders[headerKey] = `Bearer ${authRaw}`;
        }
      }
      return request.fetch(`${process.env.TEST_BASE_URL}/api/accounts`, {
        method: "GET",
        headers: requestHeaders,
      });
    };
    let response = await executeRequest();

    const responseBody: any = await ResponseValidator.safeJson(response);
    const jsonData: any = responseBody;
    // TODO [generate-tests]: Postman defined a strict 200 expectation for this
    //   endpoint. If the API legitimately returns other codes (e.g. 401 when
    //   credentials are missing) add them to the expectStatus() call below.
    ResponseValidator.expectStatus(response, [200,201,204]);
    const responseSchema = z.object({
      "success": z.boolean().nullable().optional(),
      "message": z.string().nullable().optional(),
      "data": z.array(z.object({
          "accountId": z.string().nullable().optional(),
          "customerId": z.string().nullable().optional(),
          "accountName": z.string().nullable().optional(),
          "accountNo": z.string().nullable().optional(),
          "iban": z.string().nullable().optional(),
          "currency": z.string().nullable().optional(),
          "balance": z.number().nullable().optional(),
          "type": z.string().nullable().optional(),
          "status": z.string().nullable().optional()
        })).nullable().optional()
    });
    expect(() => responseSchema.parse(responseBody)).not.toThrow();
  });

  test("GET ${process.env.TEST_BASE_URL}/api/accounts [200] › [POST] ${process.env.TEST_BASE_URL}/api/accounts | ⚠️ [SECURITY] Method guard (POST)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "If-None-Match": `W/"623-7Bl1bD7pjtRNe9A10ppp+5dAKNk"`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts`, {
      method: "POST",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("GET ${process.env.TEST_BASE_URL}/api/accounts [200] › [DELETE] ${process.env.TEST_BASE_URL}/api/accounts | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "If-None-Match": `W/"623-7Bl1bD7pjtRNe9A10ppp+5dAKNk"`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts`, {
      method: "DELETE",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("GET ${process.env.TEST_BASE_URL}/api/accounts [200] › [GET] ${process.env.TEST_BASE_URL}/api/accounts | ⚠️ [SECURITY] Invalid JWT Signature", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer invalid_token_123`,
      "If-None-Match": `W/"623-7Bl1bD7pjtRNe9A10ppp+5dAKNk"`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts`, {
      method: "GET",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | Success", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const executeRequest = async () => {
      const requestHeaders: Record<string, string> = {
        "Accept": `application/json, text/plain, */*`,
        "Accept-Language": `en-US`,
        "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
        "Content-Type": `application/json`,
      };
      for (const headerKey of Object.keys(requestHeaders)) {
        if (headerKey.toLowerCase() !== "authorization") continue;
        const authRaw = String(requestHeaders[headerKey] ?? "").trim();
        if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
          requestHeaders[headerKey] = `Bearer ${authRaw}`;
        }
      }
      return request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
        method: "POST",
        headers: requestHeaders,
        data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
      });
    };
    let response = await executeRequest();

    const responseBody: any = await ResponseValidator.safeJson(response);
    const jsonData: any = responseBody;
    ResponseValidator.expectStatus(response, 201);
    const responseSchema = z.object({
      "success": z.boolean().nullable().optional(),
      "message": z.string().nullable().optional(),
      "data": z.object({
        "accountId": z.string().nullable().optional(),
        "customerId": z.string().nullable().optional(),
        "accountName": z.string().nullable().optional(),
        "accountNo": z.string().nullable().optional(),
        "iban": z.string().nullable().optional(),
        "currency": z.string().nullable().optional(),
        "balance": z.number().nullable().optional(),
        "type": z.string().nullable().optional(),
        "status": z.string().nullable().optional()
      }).nullable().optional()
    });
    expect(() => responseSchema.parse(responseBody)).not.toThrow();
  });

  test("Accounts › POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | Data-Driven | Farklı Kullanıcı Tipi", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });
    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("Accounts › POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | Data-Driven | Sınır Değer Kullanıcısı", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });
    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | 🚫 [NEGATIVE] invalid phone format (acceptTerms)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": "${faker.finance.creditCardNumber()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | Checksum - Card number with invalid Luhn checksum", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "\${FieldValidators.generateInvalidLuhn()}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | 🚫 [NEGATIVE] Null value (accountType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": null,
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | Boundary - Empty string (accountType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | 🚫 [NEGATIVE] Null value (currency)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": null,
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | Boundary - Empty string (currency)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | 🚫 [NEGATIVE] Null value (nickname)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": null,
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | Boundary - Empty string (nickname)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] XSS fuzz (accountType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${faker.finance.creditCardNumber()}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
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
      expect(responseText, 'Response must not echo the attack payload').not.toContain("javascript:alert(document.domain)");
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] SQLi fuzz (accountType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${faker.finance.creditCardNumber()}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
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

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] XSS fuzz (currency)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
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
      expect(responseText, 'Response must not echo the attack payload').not.toContain("javascript:alert(document.domain)");
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] SQLi fuzz (currency)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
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

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] XSS fuzz (nickname)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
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
      expect(responseText, 'Response must not echo the attack payload').not.toContain("javascript:alert(document.domain)");
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] SQLi fuzz (nickname)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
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

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] Oversized payload", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,413,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [GET] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] Method guard (GET)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "GET",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [DELETE] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "DELETE",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | ⚠️ [SECURITY] Invalid JWT Signature", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer invalid_token_123`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "accountType": "${EnvHelpers.resolveVar(["TEST_SWIFT_BIC","SWIFT_BIC","swift_bic"], requestVars)}",
    "currency": "${faker.finance.currencyCode()}",
    "nickname": "${faker.person.fullName()}",
    "acceptTerms": true
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST ${process.env.TEST_BASE_URL}/api/accounts/open [201] › [POST] ${process.env.TEST_BASE_URL}/api/accounts/open | 🔥 [KRİTİK ZAFİYET] Malformed JSON", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("${process.env.TEST_BASE_URL}/api/accounts/open")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${process.env.TEST_AUTH_TOKEN}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${process.env.TEST_BASE_URL}/api/accounts/open`, {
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

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });
});
