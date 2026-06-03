"use strict";
// spec: specs/login.test.plan.md
// seed: tests/seed.spec.ts
Object.defineProperty(exports, "__esModule", { value: true });
const fixtures_1 = require("../../../playwright-capture/fixtures");
fixtures_1.test.describe('Login Functionality', () => {
    (0, fixtures_1.test)('Happy Path: Successful Login', async ({ page }) => {
        // Navigate to the login page
        await page.goto('http://localhost:5173/login');
        // Enter valid TCKN
        await page.getByTestId('login-tckn-input').fill('12345678901');
        // Enter valid password
        await page.getByTestId('login-password-input').fill('Test1234!');
        // Click login button
        await page.getByTestId('login-submit-button').click();
        // Verify successful login
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/dashboard');
        await (0, fixtures_1.expect)(page.getByTestId('header-user-name')).toBeVisible();
    });
    (0, fixtures_1.test)('Exception: Empty TCKN Field', async ({ page }) => {
        // Navigate to the login page
        await page.goto('http://localhost:5173/login');
        // Leave TCKN empty and enter password
        await page.getByTestId('login-password-input').fill('Test1234!');
        // Try to submit
        await page.getByTestId('login-submit-button').click();
        // Verify error is shown or user stays on login page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Exception: Empty Şifre Field', async ({ page }) => {
        // Navigate to the login page
        await page.goto('http://localhost:5173/login');
        // Enter TCKN but leave password empty
        await page.getByTestId('login-tckn-input').fill('12345678901');
        // Try to submit
        await page.getByTestId('login-submit-button').click();
        // Verify error is shown or user stays on login page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Exception: Both Fields Empty', async ({ page }) => {
        // Navigate to the login page
        await page.goto('http://localhost:5173/login');
        // Try to submit with both fields empty
        await page.getByTestId('login-submit-button').click();
        // Verify error is shown or user stays on login page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Exception: Invalid TCKN Format (Less than 11 digits)', async ({ page }) => {
        // Navigate to the login page
        await page.goto('http://localhost:5173/login');
        // Enter invalid TCKN (less than 11 digits)
        await page.getByTestId('login-tckn-input').fill('12345');
        await page.getByTestId('login-password-input').fill('Test1234!');
        // Try to submit
        await page.getByTestId('login-submit-button').click();
        // Verify error is shown or user stays on login page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
    (0, fixtures_1.test)('Exception: Incorrect Credentials', async ({ page }) => {
        // Navigate to the login page
        await page.goto('http://localhost:5173/login');
        // Enter valid format but incorrect credentials
        await page.getByTestId('login-tckn-input').fill('12345678901');
        await page.getByTestId('login-password-input').fill('WrongPass!');
        // Try to submit
        await page.getByTestId('login-submit-button').click();
        // Verify error is shown and user stays on login page
        await (0, fixtures_1.expect)(page).toHaveURL('http://localhost:5173/login');
    });
});
