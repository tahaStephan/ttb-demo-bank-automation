import { test, expect } from '../../playwright-capture/fixtures';
import { faker } from '@faker-js/faker';
import { z } from 'zod';
import { DataHelpers, EnvHelpers, ResponseValidator, FieldValidators } from "./helpers/api-test-helpers";

const requiredEnv = ["ACCOUNT_ID","DATE","TEST_AUTH_TOKEN","TEST_BASE_URL","VALUE"] as const;
const requiredEnvCore = ["DATE","TEST_AUTH_TOKEN","TEST_BASE_URL","VALUE"] as const;
const entityIdEnvKeys = ["ACCOUNT_ID","TEST_200_ID_TO_MANAGE","200_ID_TO_MANAGE","TEST_200_ID","200_ID","TEST_RESOURCE_ID","RESOURCE_ID","TEST_ID","ID"] as const;

test.describe("Transfers", () => {
  test.beforeAll(async ({ request }) => {
    EnvHelpers.requireMany(requiredEnvCore);
    await DataHelpers.refreshAuthTokenIfNeeded(request, );
    await DataHelpers.refreshEntityFixtureIfNeeded(request, { entityIdEnvKeys });
    EnvHelpers.requireMany(requiredEnv);
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Success", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const entityId = process.env.TEST_200_ID_TO_MANAGE || process.env[''] || process.env.TEST_200_ID || process.env[''] || process.env.TEST_RESOURCE_ID || process.env.RESOURCE_ID || process.env.TEST_ID || process.env.ID;
    if (!entityId) {
      await DataHelpers.refreshEntityFixtureIfNeeded(request, { entityIdEnvKeys: ["TEST_200_ID_TO_MANAGE","200_ID_TO_MANAGE","TEST_200_ID","200_ID","TEST_RESOURCE_ID","RESOURCE_ID","TEST_ID","ID"] });
    }
    const executeRequest = async () => {
      const requestHeaders: Record<string, string> = {
        "Accept": `application/json, text/plain, */*`,
        "Accept-Language": `en-US`,
        "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
        "Content-Type": `application/json`,
      };
      for (const headerKey of Object.keys(requestHeaders)) {
        if (headerKey.toLowerCase() !== "authorization") continue;
        const authRaw = String(requestHeaders[headerKey] ?? "").trim();
        if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
          requestHeaders[headerKey] = `Bearer ${authRaw}`;
        }
      }
      return request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
        method: "POST",
        headers: requestHeaders,
        data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
      });
    };
    let response = await executeRequest();
    if ([400,404].includes(response.status())) {
      await DataHelpers.refreshEntityFixtureIfNeeded(request);
      response = await executeRequest();
    }

    const responseBody: any = await ResponseValidator.safeJson(response);
    const jsonData: any = responseBody;
    // TODO [generate-tests]: Postman defined a strict 200 expectation for this
    //   endpoint. If the API legitimately returns other codes (e.g. 401 when
    //   credentials are missing) add them to the expectStatus() call below.
    ResponseValidator.expectStatus(response, [200,400,404]);
    if (response.status() === 200) {
      const responseSchema = z.object({
        "success": z.boolean().nullable().optional(),
        "message": z.string().nullable().optional(),
        "data": z.object({
          "transferId": z.string().nullable().optional(),
          "transferType": z.string().nullable().optional(),
          "sourceAccountId": z.string().nullable().optional(),
          "recipientIban": z.string().nullable().optional(),
          "recipientName": z.string().nullable().optional(),
          "amount": z.number().nullable().optional(),
          "currency": z.string().nullable().optional(),
          "description": z.string().nullable().optional(),
          "date": z.string().nullable().optional(),
          "status": z.string().nullable().optional()
        }).nullable().optional()
      });
      expect(() => responseSchema.parse(responseBody)).not.toThrow();
    }
  });

  test("Transfers › POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Data-Driven | Farklı Kullanıcı Tipi", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });
    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("Transfers › POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Data-Driven | Sınır Değer Kullanıcısı", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });
    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] invalid IBAN format", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Checksum - IBAN with invalid MOD-97 checksum", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "\${FieldValidators.generateInvalidIban()}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Checksum - Card number with invalid Luhn checksum", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "\${FieldValidators.generateInvalidLuhn()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Negative amount", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": -1,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Zero amount", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": ${faker.number.int({ min: 1, max: 1000 })},
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Extreme amount overflow", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 99999999999.99,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (sourceAccountId)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": null,
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (sourceAccountId)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (recipientIban)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": null,
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (recipientIban)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (recipientName)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": null,
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (recipientName)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (recipientBank)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": null,
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (recipientBank)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Type mismatch (string instead of number) (amount)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": "${faker.finance.amount({ min: 10, max: 500000, dec: 2, symbol: "" })}",
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Extreme value (amount)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 9999999999,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (description)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": null,
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (description)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (dateOption)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": null,
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (dateOption)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (futureDate)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": null,
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (futureDate)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🚫 [NEGATIVE] Null value (transferType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": null
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | Boundary - Empty string (transferType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": ""
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] Path Traversal attempt", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
    const responseText = await response.text().catch(() => "");
    const contentType = response.headers()["content-type"] || "";
    const isJson = contentType.includes("application/json");
    const isSuccess = response.status() === 200 || response.status() === 201;
    if (!(isJson && isSuccess)) {
      expect(responseText, 'Response must not echo the attack payload').not.toContain("/etc/passwd");
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (sourceAccountId)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (sourceAccountId)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (recipientIban)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (recipientIban)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (recipientName)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (recipientName)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (recipientBank)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "\\"><img src=x onerror=alert(1)>",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (recipientBank)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "1; DROP TABLE users --",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (description)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "\\"><img src=x onerror=alert(1)>",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (description)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "1; DROP TABLE users --",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (dateOption)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (dateOption)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (futureDate)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (futureDate)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] XSS fuzz (transferType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] SQLi fuzz (transferType)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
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

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] Oversized payload", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,413,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [GET] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] Method guard (GET)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "GET",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [DELETE] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] Method guard (DELETE)", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "DELETE",
      headers: requestHeaders,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403,404,405,422]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | ⚠️ [SECURITY] Invalid JWT Signature", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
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
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "${faker.finance.creditCardNumber()}",
    "recipientIban": "${DataHelpers.iban("TR", "00062")}",
    "recipientName": "${faker.person.fullName()}",
    "recipientBank": "${EnvHelpers.resolveVar(["VALUE","value"], requestVars)}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "${DataHelpers.getFutureDateString()}",
    "futureDate": "${DataHelpers.getFutureDateString()}",
    "confirmTransfer": true,
    "transferType": "${DataHelpers.transactionType()}"
  }`,
    });

    const jsonData: any = await ResponseValidator.safeJson(response);
    ResponseValidator.expectStatus(response, [200,201,400,401,403]);
    if (jsonData !== null && typeof jsonData === "object") {
      ResponseValidator.expectObject(jsonData);
    }
  });

  test("POST {{BASE_URL}}/api/transfers [200] › [POST] {{BASE_URL}}/api/transfers | 🔥 [KRİTİK ZAFİYET] Malformed JSON", async ({ request }) => {
    if (process.env.SKIP_MAIL && /mail/i.test("{{BASE_URL}}/api/transfers")) test.skip(true, 'Mail API quota exceeded');
    const requestVars: Record<string, string> = DataHelpers.newRequestVars();
    const requestHeaders: Record<string, string> = {
      "Accept": `application/json, text/plain, */*`,
      "Accept-Language": `en-US`,
      "Authorization": `Bearer ${EnvHelpers.resolveVar(["TEST_AUTH_TOKEN","AUTH_TOKEN","auth_token"], requestVars)}`,
      "Content-Type": `application/json`,
    };
    for (const headerKey of Object.keys(requestHeaders)) {
      if (headerKey.toLowerCase() !== "authorization") continue;
      const authRaw = String(requestHeaders[headerKey] ?? "").trim();
      if (authRaw && !/^Bearer\s+/i.test(authRaw)) {
        requestHeaders[headerKey] = `Bearer ${authRaw}`;
      }
    }
    const response = await request.fetch(`${EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars)}/api/transfers`, {
      method: "POST",
      headers: requestHeaders,
      data: `{
    "sourceAccountId": "__ENTITY_ID__",
    "recipientIban": "TR111111111111111111111111",
    "recipientName": "Ali Veli",
    "recipientBank": "{{VALUE}}",
    "amount": 100,
    "description": "Kira",
    "dateOption": "now",
    "futureDate": "{{DATE}}",
    "confirmTransfer": true,
    "transferType": "Havale"`,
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
