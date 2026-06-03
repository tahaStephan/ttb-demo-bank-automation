// playwright-capture/fixtures.ts
//
// CHANGELOG vs önceki sürüm:
//  [BUG-05] removeListener() artık _autoInterceptor teardown sırasında da
//           açıkça çağrılıyor. Playwright'ın auto-fixture teardown sırası
//           garanti edilmediği için her iki teardown noktasında da çağrılması
//           güvenlidir — page.off() tekrar çağrıldığında idempotent davranır.
//  [FEAT]   _autoInterceptor başarısız olursa test sonucu etkilenmiyor;
//           save() ve removeListener() ayrı try/catch bloklarında korunuyor.

import { test as base } from 'playwright-bdd';
import { TestInfo, Page } from '@playwright/test';
import { PostmanCapture, PostmanCaptureOptions } from './PostmanCapture';

// ---------------------------------------------------------------------------
// Fixture type declarations
// ---------------------------------------------------------------------------

export type PostmanFixtures = {
  /** Direct handle to this test's PostmanCapture instance (optional use). */
  postmanCapture: PostmanCapture;

  /**
   * Hidden auto-fixture.
   * Runs automatically in every test without any import-side changes –
   * the only requirement is that the test imports `test` from this file.
   */
  _autoInterceptor: void;
};

export type PostmanFixtureOptions = {
  /**
   * Forwarded verbatim to new PostmanCapture(page, options).
   * Override globally in playwright.config.ts → use.postmanCaptureOptions
   * or per-test with test.use({ postmanCaptureOptions: { ... } }).
   */
  postmanCaptureOptions: PostmanCaptureOptions;
};

// ---------------------------------------------------------------------------
// Extended test object
// ---------------------------------------------------------------------------

export const test = base.extend<PostmanFixtures & PostmanFixtureOptions>({

  // ── Option fixture (configurable from playwright.config.ts) ──────────────
  postmanCaptureOptions: [
    {
      // baseUrl falls back to process.env.BASE_URL inside PostmanCapture,
      // so leaving this empty is safe as long as the env-var is set.
      //
      // Example playwright.config.ts overrides:
      //   use: {
      //     postmanCaptureOptions: {
      //       captureFailedRequests: true,   // capture 4xx/5xx too
      //       pendingTimeoutMs: 8000,        // wait up to 8 s for slow bodies
      //       resourceTypes: ['fetch', 'xhr', 'websocket'],
      //     }
      //   }
    },
    { option: true },
  ],

  // ── postmanCapture fixture ────────────────────────────────────────────────
  // Creates one PostmanCapture per test and immediately attaches the
  // page.on('response') listener.
  //
  // [BUG-05] removeListener() is called here as the primary teardown point.
  // _autoInterceptor also calls it as a safety net because Playwright does
  // not guarantee auto-fixture teardown order relative to named fixtures.
  // page.off() is idempotent — calling it twice is safe.
  postmanCapture: async (
    { page, postmanCaptureOptions }: { page: Page; postmanCaptureOptions: PostmanCaptureOptions },
    use: (c: PostmanCapture) => Promise<void>,
  ) => {
    const capture = new PostmanCapture(page, postmanCaptureOptions);
    await use(capture);
    // Primary removeListener call — runs when the named fixture tears down.
    capture.removeListener();
  },

  // ── _autoInterceptor fixture ──────────────────────────────────────────────
  // { auto: true } makes Playwright inject this into every test automatically
  // without the test author needing to destructure it.
  //
  // Execution order:
  //   1. Test starts
  //   2. use() hands control to the test body
  //   3. Test finishes (pass or fail)
  //   4. waitForPending() drains any late-arriving response bodies (with timeout)
  //   5. removeListener() is called as safety net before save()
  //   6. save() persists the shard file for global-teardown to consume
  //
  // Failures in steps 4-6 are caught and warned — they must never fail
  // a test that would otherwise have passed.
  _autoInterceptor: [
    async (
      { postmanCapture }: { postmanCapture: PostmanCapture },
      use: () => Promise<void>,
      testInfo: TestInfo,
    ) => {
      // Let the test run.
      await use();

      // [BANK-05] Drain late-arriving async body reads with timeout guard.
      try {
        await postmanCapture.waitForPending();
      } catch (err) {
        console.warn(
          `[PostmanCapture] waitForPending failed for "${testInfo.title}":`,
          err,
        );
      }

      // [BUG-05] Safety-net removeListener before save — ensures the listener
      // is gone even if the named fixture teardown runs after this block.
      try {
        postmanCapture.removeListener();
      } catch (err) {
        console.warn(
          `[PostmanCapture] removeListener failed for "${testInfo.title}":`,
          err,
        );
      }

      // Persist — never throw so a capture failure can't fail a passing test.
      try {
        await postmanCapture.save(testInfo.testId);
      } catch (err) {
        console.warn(
          `[PostmanCapture] save failed for "${testInfo.title}":`,
          err,
        );
      }
    },
    { auto: true },
  ],
});

// Re-export expect so spec files need only a single import source.
export { expect } from '@playwright/test';