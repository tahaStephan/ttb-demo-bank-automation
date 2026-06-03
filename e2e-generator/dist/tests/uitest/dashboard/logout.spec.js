"use strict";
// spec: specs/dashboard.test.plan.md
// seed: tests/seed.spec.ts
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../../playwright-capture/fixtures");
fixtures_1.test.describe('Dashboard Navigation and Logout', () => {
    fixtures_1.test.beforeEach(async ({ page }) => {
        // Login before each test
        await page.goto('http://localhost:5173/login');
        await page.getByTestId('login-tckn-input').fill('12345678901');
        await page.getByTestId('login-password-input').fill('Test1234!');
        await page.getByTestId('login-submit-button').click();
    });
    (0, fixtures_1.test)('Happy Path: Logout from Dashboard', async ({ page }) => {
        // Verify user is logged in on dashboard
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/dashboard');
        // Click logout button
        await page.getByRole('button', { name: 'Çıkış' }).click();
        // Verify user is redirected to login page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Happy Path: Logout from Accounts Page', async ({ page }) => {
        // Navigate to accounts page
        await page.getByRole('link', { name: 'Hesaplarım' }).click();
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts');
        // Click logout button
        await page.getByRole('button', { name: 'Çıkış' }).click();
        // Verify user is redirected to login page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Navigation: Access User Profile Information', async ({ page }) => {
        // Verify user name is displayed in the header
        await (0, fixtures_1.expect)(page.getByTestId('header-user-name')).toBeVisible();
    });
    (0, fixtures_1.test)('Session: Verify Multiple Page Navigation', async ({ page }) => {
        // Navigate through multiple pages
        await page.getByRole('link', { name: 'Hesaplarım' }).click();
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts');
        await page.getByRole('link', { name: 'Para Transferi' }).click();
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/transfer');
        await page.getByRole('link', { name: 'Kredi Başvurusu' }).click();
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/loans/apply');
        // Verify user is still logged in
        await (0, fixtures_1.expect)(page.getByText('Kerem Test')).toBeVisible();
    });
});
