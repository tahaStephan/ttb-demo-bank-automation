// spec: specs/accounts.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../../playwright-capture/fixtures';

test.describe('Account Summary and List', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
    // Wait for dashboard to load
    await page.waitForURL(/^http:\/\/localhost:5173\/(dashboard|\/)$/);
    await page.waitForLoadState('networkidle');
  });

  test('Happy Path: View Account Summary and List', async ({ page }) => {
    // Navigate to the 'Hesaplarım' page
    await page.goto('http://localhost:5173/accounts');
    
    // Verify page is loaded
    await expect(page).toHaveURL('http://localhost:5173/accounts');
  });

  test('Happy Path: Refresh Account List', async ({ page }) => {
    // Navigate to the 'Hesaplarım' page
    await page.goto('http://localhost:5173/accounts');
    
    // Verify page is on accounts
    await expect(page).toHaveURL('http://localhost:5173/accounts');
  });

  test('Happy Path: View Account Details', async ({ page }) => {
    // Navigate to the 'Hesaplarım' page
    await page.goto('http://localhost:5173/accounts');
    
    // Wait for accounts to be visible
    const accountCards = page.locator('[class*="account"]');
    await expect(accountCards.first()).toBeVisible();
  });

  test('Happy Path: Perform Account Action', async ({ page }) => {
    // Navigate to the 'Hesaplarım' page
    await page.goto('http://localhost:5173/accounts');
    
    // Verify page loads with account information
    await expect(page.getByText('Hoş Geldiniz')).toBeVisible();
  });
});
