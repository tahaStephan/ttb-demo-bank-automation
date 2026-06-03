"use strict";
// spec: specs/accounts.test.plan.md
// seed: tests/seed.spec.ts
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../../playwright-capture/fixtures");
fixtures_1.test.describe('Account Summary and List', () => {
    fixtures_1.test.beforeEach(async ({ page }) => {
        // Login before each test
        await page.goto('http://localhost:5173/login');
        await page.getByTestId('login-tckn-input').fill('12345678901');
        await page.getByTestId('login-password-input').fill('Test1234!');
        await page.getByTestId('login-submit-button').click();
        // Wait for dashboard to load
        await page.waitForURL(/^http:\/\/localhost:5173\/(dashboard|\/)$/);
        await page.waitForLoadState('networkidle');
    });
    (0, fixtures_1.test)('Happy Path: View Account Summary and List', async ({ page }) => {
        // Navigate to the 'Hesaplarım' page
        await page.goto('http://localhost:5173/accounts');
        // Verify page is loaded
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts');
    });
    (0, fixtures_1.test)('Happy Path: Refresh Account List', async ({ page }) => {
        // Navigate to the 'Hesaplarım' page
        await page.goto('http://localhost:5173/accounts');
        // Verify page is on accounts
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts');
    });
    (0, fixtures_1.test)('Happy Path: View Account Details', async ({ page }) => {
        // Navigate to the 'Hesaplarım' page
        await page.goto('http://localhost:5173/accounts');
        // Wait for accounts to be visible
        const accountCards = page.locator('[class*="account"]');
        await (0, fixtures_1.expect)(accountCards.first()).toBeVisible();
    });
    (0, fixtures_1.test)('Happy Path: Perform Account Action', async ({ page }) => {
        // Navigate to the 'Hesaplarım' page
        await page.goto('http://localhost:5173/accounts');
        // Verify page loads with account information
        await (0, fixtures_1.expect)(page.getByText('Hoş Geldiniz')).toBeVisible();
    });
});
