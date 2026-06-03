"use strict";
// spec: specs/dashboard.test.plan.md
// seed: tests/seed.spec.ts
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../../playwright-capture/fixtures");
fixtures_1.test.describe('Dashboard Navigation', () => {
    fixtures_1.test.beforeEach(async ({ page }) => {
        // Login before each test
        await page.goto('http://localhost:5173/login');
        await page.getByTestId('login-tckn-input').fill('12345678901');
        await page.getByTestId('login-password-input').fill('Test1234!');
        await page.getByTestId('login-submit-button').click();
    });
    (0, fixtures_1.test)('Navigate to Home (Ana Sayfa)', async ({ page }) => {
        // Click the 'Ana Sayfa' link in the sidebar navigation
        await page.getByRole('link', { name: 'Ana Sayfa' }).click();
        // Verify user remains on or is redirected to the dashboard home page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/dashboard');
    });
    (0, fixtures_1.test)('Navigate to My Accounts (Hesaplarım)', async ({ page }) => {
        // Click the 'Hesaplarım' link in the sidebar navigation
        await page.getByRole('link', { name: 'Hesaplarım' }).click();
        // Verify user is redirected to the accounts overview page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts');
        await (0, fixtures_1.expect)(page.getByText('Hoş Geldiniz')).toBeVisible();
    });
    (0, fixtures_1.test)('Navigate to Open Account (Hesap Aç)', async ({ page }) => {
        // Click the 'Hesap Aç' link in the sidebar navigation
        await page.getByRole('link', { name: 'Hesap Aç' }).click();
        // Verify user is redirected to the open account page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts/open');
    });
    (0, fixtures_1.test)('Navigate to Close Account (Hesap Kapat)', async ({ page }) => {
        // Click the 'Hesap Kapat' link in the sidebar navigation
        await page.getByRole('link', { name: 'Hesap Kapat' }).click();
        // Verify user is redirected to the close account page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/accounts/close');
    });
    (0, fixtures_1.test)('Navigate to Money Transfer (Para Transferi)', async ({ page }) => {
        // Click the 'Para Transferi' link in the sidebar navigation
        await page.getByRole('link', { name: 'Para Transferi' }).click();
        // Verify user is redirected to the money transfer page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/transfer');
    });
    (0, fixtures_1.test)('Navigate to Loan Application (Kredi Başvurusu)', async ({ page }) => {
        // Click the 'Kredi Başvurusu' link in the sidebar navigation
        await page.getByRole('link', { name: 'Kredi Başvurusu' }).click();
        // Verify user is redirected to the loan application page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/loans/apply');
    });
});
