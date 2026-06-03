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
    (0, fixtures_1.test)('Happy Path: Close an Account', async ({ page }) => {
        // Navigate to the 'Hesap Kapat' page
        await page.goto('http://localhost:5173/accounts/close');
        // Select a valid account from dropdown
        await page.getByRole('button', { name: 'Hesap seçiniz' }).click();
        await page.locator('[role="option"]').first().click();
        // Select a valid reason from dropdown
        await page.getByRole('button', { name: 'Neden seçiniz' }).click();
        await page.locator('[role="option"]').first().click();
        // Check the confirmation checkbox
        await page.getByRole('checkbox', { name: 'Bu hesabı kapatmak istediğimi onaylıyorum' }).click();
        // Click the 'Hesabı Kapat' button
        await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
    });
    (0, fixtures_1.test)('Exception: Submit With Empty Required Fields', async ({ page }) => {
        // Navigate to the 'Hesap Kapat' page
        await page.goto('http://localhost:5173/accounts/close');
        // Try to submit without selecting anything
        await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
        // Verify form is still displayed
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts/close');
    });
    (0, fixtures_1.test)('Exception: Terms Not Accepted', async ({ page }) => {
        // Navigate to the 'Hesap Kapat' page
        await page.goto('http://localhost:5173/accounts/close');
        // Select account and reason but don't check confirmation
        await page.getByRole('button', { name: 'Hesap seçiniz' }).click();
        await page.locator('[role="option"]').first().click();
        await page.getByRole('button', { name: 'Neden seçiniz' }).click();
        await page.locator('[role="option"]').first().click();
        // Try to submit without checking checkbox
        await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
        // Verify checkbox is not checked
        const checkbox = page.getByRole('checkbox', { name: 'Bu hesabı kapatmak istediğimi onaylıyorum' });
        await (0, fixtures_1.expect)(checkbox).not.toBeChecked();
    });
});
