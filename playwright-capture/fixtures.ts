// playwright-capture/fixtures.ts
//
// CHANGELOG vs önceki sürüm:
//  [BUG-05] removeListener() teardown'da güvenli/idempotent çağrılıyor.
//  [FEAT]   _autoInterceptor başarısız olursa test sonucu etkilenmiyor.
//
//  --- YENİ DÜZELTME ---
//  [FIX-02] Teardown sırası değişti: önce removeListener() (yeni response
//           okuması başlamasın), sonra waitForPending() (uçuştakiler drain
//           edilir), sonra save(). Böylece teardown başladıktan sonra gelen
//           response'lar için entry kaybı önlenir.

import { test as base } from 'playwright-bdd';
import { TestInfo, Page } from '@playwright/test';
import { PostmanCapture, PostmanCaptureOptions } from './PostmanCapture';

// ---------------------------------------------------------------------------
// Fixture type declarations
// ---------------------------------------------------------------------------

export type PostmanFixtures = {
  postmanCapture: PostmanCapture;
  _autoInterceptor: void;
};

export type PostmanFixtureOptions = {
  postmanCaptureOptions: PostmanCaptureOptions;
};

// ---------------------------------------------------------------------------
// Extended test object
// ---------------------------------------------------------------------------

export const test = base.extend<PostmanFixtures & PostmanFixtureOptions>({

  postmanCaptureOptions: [
    {
      // Example playwright.config.ts overrides:
      //   use: {
      //     postmanCaptureOptions: {
      //       captureFailedRequests: false, // sadece happy-path istersen
      //       pendingTimeoutMs: 8000,
      //       resourceTypes: ['fetch', 'xhr', 'websocket'],
      //     }
      //   }
    },
    { option: true },
  ],

  postmanCapture: async (
    { page, postmanCaptureOptions }: { page: Page; postmanCaptureOptions: PostmanCaptureOptions },
    use: (c: PostmanCapture) => Promise<void>,
  ) => {
    const capture = new PostmanCapture(page, postmanCaptureOptions);
    await use(capture);
    // Safety-net removeListener (idempotent).
    capture.removeListener();
  },

  _autoInterceptor: [
    async (
      { postmanCapture }: { postmanCapture: PostmanCapture },
      use: () => Promise<void>,
      testInfo: TestInfo,
    ) => {
      try {
        await use();
      } finally {
        // [FIX-02] 1) Önce listener'ı kaldır: teardown başladıktan sonra YENİ
        //          response okuması tetiklenmesin.
        try {
          postmanCapture.removeListener();
        } catch (err) {
          console.warn(`[PostmanCapture] removeListener failed for "${testInfo.title}":`, err);
        }

        // 2) Uçuştaki (zaten başlamış) body okumalarını drain et.
        try {
          await postmanCapture.waitForPending();
        } catch (err) {
          console.warn(`[PostmanCapture] waitForPending failed for "${testInfo.title}":`, err);
        }

        // 3) Shard dosyasını yaz.
        try {
          await postmanCapture.save(testInfo.testId);
        } catch (err) {
          console.warn(`[PostmanCapture] save failed for "${testInfo.title}":`, err);
        }
      }
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';