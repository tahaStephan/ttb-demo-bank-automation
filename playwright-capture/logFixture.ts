import { test as base, Page, Request, Response } from "@playwright/test";
import fs from "fs";
import path from "path";

type ApiLogEntry = {
  timestamp: string;
  type: "request" | "response" | "requestfailed";
  method?: string;
  url: string;
  status?: number;
  statusText?: string;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  postData?: string | null;
  failure?: string | null;
  durationMs?: number;
};

type Fixtures = {
  apiLogger: void;
};

function isApiCall(url: string): boolean {
  return (
    url.includes("/api/") ||
    url.includes("/graphql") ||
    url.includes("/rest/") ||
    url.includes("api.")
  );
}

export const test = base.extend<Fixtures>({
  apiLogger: [
    async ({ page }, use, testInfo) => {
      const logs: ApiLogEntry[] = [];
      const requestStartTimes = new Map<Request, number>();

      const logsDir = path.join(process.cwd(), "test-results", "api-logs");

      if (!fs.existsSync(logsDir)) {
        fs.mkdirSync(logsDir, { recursive: true });
      }

      const safeTestName = testInfo.title
        .replace(/[^a-zA-Z0-9-_]/g, "_")
        .slice(0, 100);

      const logFilePath = path.join(
        logsDir,
        `${safeTestName}-${Date.now()}.json`
      );

      page.on("request", async (request) => {
        const url = request.url();

        if (!isApiCall(url)) return;

        requestStartTimes.set(request, Date.now());

        logs.push({
          timestamp: new Date().toISOString(),
          type: "request",
          method: request.method(),
          url,
          requestHeaders: request.headers(),
          postData: request.postData(),
        });
      });

      page.on("response", async (response: Response) => {
        const request = response.request();
        const url = response.url();

        if (!isApiCall(url)) return;

        const startedAt = requestStartTimes.get(request);
        const durationMs = startedAt ? Date.now() - startedAt : undefined;

        logs.push({
          timestamp: new Date().toISOString(),
          type: "response",
          method: request.method(),
          url,
          status: response.status(),
          statusText: response.statusText(),
          responseHeaders: response.headers(),
          durationMs,
        });
      });

      page.on("requestfailed", async (request: Request) => {
        const url = request.url();

        if (!isApiCall(url)) return;

        const startedAt = requestStartTimes.get(request);
        const durationMs = startedAt ? Date.now() - startedAt : undefined;

        logs.push({
          timestamp: new Date().toISOString(),
          type: "requestfailed",
          method: request.method(),
          url,
          failure: request.failure()?.errorText ?? null,
          durationMs,
        });
      });

      await use();

      fs.writeFileSync(logFilePath, JSON.stringify(logs, null, 2), "utf-8");

      await testInfo.attach("api-calls-log", {
        path: logFilePath,
        contentType: "application/json",
      });
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";