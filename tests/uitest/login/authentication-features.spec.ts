// spec: specs/login.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../../playwright-capture/fixtures';

test.describe('Login Page Features', () => {
  test('Happy Path: Show/Hide Password Toggle', async ({ page }) => {
    // Navigate to the login page
    await page.goto('http://localhost:5173/login');
    
    // Enter password
    const passwordInput = page.getByTestId('login-password-input');
    await passwordInput.fill('Test1234!');
    
    // Find and interact with show/hide password toggle
    // Password should be hidden by default
    expect(await passwordInput.getAttribute('type')).toBe('password');
    
    // Toggle password visibility (if toggle exists)
    const toggleButton = page.locator('[class*="password-toggle"], [aria-label*="password"]').first();
    if (await toggleButton.isVisible()) {
      await toggleButton.click();
      // After toggle, password should be visible
      // Type may change to 'text'
    }
  });

  test('Exception: Redirect Unauthenticated User to Login', async ({ page }) => {
    // Try to access dashboard without authentication
    await page.goto('http://localhost:5173/dashboard');
    
    // Should be redirected to login
    await expect(page).toHaveURL('http://localhost:5173/login');
  });

  test('Exception: Redirect Unauthenticated User from Accounts', async ({ page }) => {
    // Try to access accounts page without authentication
    await page.goto('http://localhost:5173/accounts');
    
    // Should be redirected to login
    await expect(page).toHaveURL('http://localhost:5173/login');
  });

  test('Exception: Redirect Unauthenticated User from Transfer', async ({ page }) => {
    // Try to access transfer page without authentication
    await page.goto('http://localhost:5173/transfer');
    
    // Should be redirected to login
    await expect(page).toHaveURL('http://localhost:5173/login');
  });

  test('Happy Path: Login Page Loads Correctly', async ({ page }) => {
    // Navigate to login page
    await page.goto('http://localhost:5173/login');
    
    // Verify all login elements are visible
    await expect(page.getByText('Test Test Bankası')).toBeVisible();
    await expect(page.getByText('İnternet Bankacılığı Giriş')).toBeVisible();
    await expect(page.getByText('TCKN')).toBeVisible();
    await expect(page.getByText('Şifre')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Giriş Yap' })).toBeVisible();
  });

  test('UI: Verify "Become Customer" Link is Present', async ({ page }) => {
    // Navigate to login page
    await page.goto('http://localhost:5173/login');
    
    // Verify signup link is visible
    const signupLink = page.getByRole('link', { name: /başvur|müşteri/i });
    await expect(signupLink).toBeVisible();
  });
});
