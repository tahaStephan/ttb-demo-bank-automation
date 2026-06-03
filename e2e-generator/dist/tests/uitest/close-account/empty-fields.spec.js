"use strict";
// spec: specs/close-account.test.plan.md
// seed: tests/seed.spec.ts
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../../playwright-capture/fixtures");
fixtures_1.test.describe('Close Account Form', () => {
    fixtures_1.test.beforeEach(async ({ page }) => {
        // Login before each test
        await page.goto('http://localhost:5173/login');
        await page.getByTestId('login-tckn-input').fill('12345678901');
        await page.getByTestId('login-password-input').fill('Test1234!');
        await page.getByTestId('login-submit-button').click();
    });
    (0, fixtures_1.test)('Exception: Submit With Empty Required Fields', async ({ page }) => {
        // Navigate to the 'Hesap Kapat' page
        await page.goto('http://localhost:5173/accounts/close');
        // Try to submit without selecting anything
        await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
        // Verify form is still displayed
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts/close');
    });
    (0, fixtures_1.test)('Exception: Invalid Account Selection', async ({ page }) => {
        // Navigate to the 'Hesap Kapat' page
        await page.goto('http://localhost:5173/accounts/close');
        // Select account
        await page.getByRole('button', { name: 'Hesap seçiniz' }).click();
        await page.locator('[role="option"]').first().click();
        // Don't select reason - just try to submit
        await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
        // Verify form is still displayed
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts/close');
    });
    (0, fixtures_1.test)('Exception: Invalid Reason Selection', async ({ page }) => {
        // Navigate to the 'Hesap Kapat' page
        await page.goto('http://localhost:5173/accounts/close');
        // Select reason
        await page.getByRole('button', { name: 'Neden seçiniz' }).click();
        await page.locator('[role="option"]').first().click();
        // Don't select account - just try to submit
        await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
        // Verify form is still displayed
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts/close');
    });
});
