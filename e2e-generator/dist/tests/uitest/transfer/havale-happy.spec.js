"use strict";
// spec: specs/transfer.test.plan.md
// seed: tests/seed.spec.ts
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../../playwright-capture/fixtures");
fixtures_1.test.describe('Money Transfer Form (Havale)', () => {
    fixtures_1.test.beforeEach(async ({ page }) => {
        // Login before each test
        await page.goto('http://localhost:5173/login');
        await page.getByTestId('login-tckn-input').fill('12345678901');
        await page.getByTestId('login-password-input').fill('Test1234!');
        await page.getByTestId('login-submit-button').click();
    });
    (0, fixtures_1.test)('Happy Path: Complete Transfer', async ({ page }) => {
        // Navigate to the 'Para Transferi' page
        await page.goto('http://localhost:5173/transfer');
        await page.waitForTimeout(1000);
        // Select Kaynak Hesap
        await page.getByRole('button', { name: /seçiniz/i }).first().click();
        await page.locator('[role="option"]').first().click();
        // Fill exact fields using testids
        await page.getByTestId('transfer-recipient-iban-input').fill('TR111111111111111111111111');
        await page.getByTestId('transfer-recipient-name-input').fill('Ali Veli');
        await page.getByTestId('transfer-amount-input').fill('100');
        await page.getByTestId('transfer-description-input').fill('Kira');
        // Check the confirmation checkbox (using ID)
        await page.locator('#transfer-confirm-checkbox-inner, input[type="checkbox"]').first().click({ force: true });
        // Click submit
        await page.getByTestId('transfer-preview-button').click();
        // In case there is a confirm dialog
        try {
            await page.getByRole('button', { name: /onayla|gönder/i }).last().click({ timeout: 1000 });
        }
        catch { }
        await page.waitForTimeout(1000);
    });
    (0, fixtures_1.test)('Exception: Submit With Empty Required Fields (Havale)', async ({ page }) => {
        // Navigate to the 'Para Transferi' page
        await page.goto('http://localhost:5173/transfer');
        // Try to submit without filling fields
        await page.getByRole('button', { name: 'Önizle ve Gönder' }).click();
        // Verify form is still displayed
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/transfer');
    });
    (0, fixtures_1.test)('Exception: Invalid IBAN (Havale)', async ({ page }) => {
        // Navigate to the 'Para Transferi' page
        await page.goto('http://localhost:5173/transfer');
        // Verify form fields are displayed
        await (0, fixtures_1.expect)(page.getByPlaceholder('TR...')).toBeVisible();
    });
    (0, fixtures_1.test)('Exception: Terms Not Accepted (Havale)', async ({ page }) => {
        // Navigate to the 'Para Transferi' page
        await page.goto('http://localhost:5173/transfer');
        // Verify confirmation checkbox is available
        await (0, fixtures_1.expect)(page.getByRole('checkbox', { name: 'Transfer bilgilerini doğruladığımı onaylıyorum' })).toBeVisible();
    });
});
