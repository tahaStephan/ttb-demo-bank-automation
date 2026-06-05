"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.expect = exports.test = void 0;
const playwright_bdd_1 = require("playwright-bdd");
const PostmanCapture_1 = require("./PostmanCapture");
// ---------------------------------------------------------------------------
// Extended test object
// ---------------------------------------------------------------------------
exports.test = playwright_bdd_1.test.extend({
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
    postmanCapture: async ({ page, postmanCaptureOptions }, use) => {
        const capture = new PostmanCapture_1.PostmanCapture(page, postmanCaptureOptions);
        await use(capture);
        // Safety-net removeListener (idempotent).
        capture.removeListener();
    },
    _autoInterceptor: [
        async ({ postmanCapture }, use, testInfo) => {
            try {
                await use();
            }
            finally {
                // [FIX-02] 1) Önce listener'ı kaldır: teardown başladıktan sonra YENİ
                //          response okuması tetiklenmesin.
                try {
                    postmanCapture.removeListener();
                }
                catch (err) {
                    console.warn(`[PostmanCapture] removeListener failed for "${testInfo.title}":`, err);
                }
                // 2) Uçuştaki (zaten başlamış) body okumalarını drain et.
                try {
                    await postmanCapture.waitForPending();
                }
                catch (err) {
                    console.warn(`[PostmanCapture] waitForPending failed for "${testInfo.title}":`, err);
                }
                // 3) Shard dosyasını yaz.
                try {
                    await postmanCapture.save(testInfo.testId);
                }
                catch (err) {
                    console.warn(`[PostmanCapture] save failed for "${testInfo.title}":`, err);
                }
            }
        },
        { auto: true },
    ],
});
var test_1 = require("@playwright/test");
Object.defineProperty(exports, "expect", { enumerable: true, get: function () { return test_1.expect; } });
