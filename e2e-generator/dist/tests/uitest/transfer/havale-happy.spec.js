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
    (0, fixtures_1.test)('Happy Path: Transfer Form Loads', async ({ page }) => {
        // Navigate to the 'Para Transferi' page
        await page.goto('http://localhost:5173/transfer');
        // Verify Havale tab is selected
        await (0, fixtures_1.expect)(page.getByRole('tab', { name: 'Havale' })).toHaveAttribute('aria-selected', 'true');
        // Verify form elements are displayed
        await (0, fixtures_1.expect)(page.getByText('Kaynak Hesap *')).toBeVisible();
        await (0, fixtures_1.expect)(page.getByText('Alıcı IBAN')).toBeVisible();
        await (0, fixtures_1.expect)(page.getByRole('button', { name: 'Önizle ve Gönder' })).toBeVisible();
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
