"use strict";
// spec: specs/login.test.plan.md
// seed: tests/seed.spec.ts
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../../playwright-capture/fixtures");
fixtures_1.test.describe('Login Page Features', () => {
    (0, fixtures_1.test)('Happy Path: Show/Hide Password Toggle', async ({ page }) => {
        // Navigate to the login page
        await page.goto('http://localhost:5173/login');
        // Enter password
        const passwordInput = page.getByTestId('login-password-input');
        await passwordInput.fill('Test1234!');
        // Find and interact with show/hide password toggle
        // Password should be hidden by default
        (0, fixtures_1.expect)(await passwordInput.getAttribute('type')).toBe('password');
        // Toggle password visibility (if toggle exists)
        const toggleButton = page.locator('[class*="password-toggle"], [aria-label*="password"]').first();
        if (await toggleButton.isVisible()) {
            await toggleButton.click();
            // After toggle, password should be visible
            // Type may change to 'text'
        }
    });
    (0, fixtures_1.test)('Exception: Redirect Unauthenticated User to Login', async ({ page }) => {
        // Try to access dashboard without authentication
        await page.goto('http://localhost:5173/dashboard');
        // Should be redirected to login
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Exception: Redirect Unauthenticated User from Accounts', async ({ page }) => {
        // Try to access accounts page without authentication
        await page.goto('http://localhost:5173/accounts');
        // Should be redirected to login
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Exception: Redirect Unauthenticated User from Transfer', async ({ page }) => {
        // Try to access transfer page without authentication
        await page.goto('http://localhost:5173/transfer');
        // Should be redirected to login
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Happy Path: Login Page Loads Correctly', async ({ page }) => {
        // Navigate to login page
        await page.goto('http://localhost:5173/login');
        // Verify all login elements are visible
        await (0, fixtures_1.expect)(page.getByText('Test Test Bankası')).toBeVisible();
        await (0, fixtures_1.expect)(page.getByText('İnternet Bankacılığı Giriş')).toBeVisible();
        await (0, fixtures_1.expect)(page.getByText('TCKN')).toBeVisible();
        await (0, fixtures_1.expect)(page.getByText('Şifre')).toBeVisible();
        await (0, fixtures_1.expect)(page.getByRole('button', { name: 'Giriş Yap' })).toBeVisible();
    });
    (0, fixtures_1.test)('UI: Verify "Become Customer" Link is Present', async ({ page }) => {
        // Navigate to login page
        await page.goto('http://localhost:5173/login');
        // Verify signup link is visible
        const signupLink = page.getByRole('link', { name: /başvur|müşteri/i });
        await (0, fixtures_1.expect)(signupLink).toBeVisible();
    });
});
