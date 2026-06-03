// spec: specs/dashboard.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../../playwright-capture/fixtures';

test.describe('Dashboard Navigation and Logout', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
  });

  test('Happy Path: Logout from Dashboard', async ({ page }) => {
    // Verify user is logged in on dashboard
    await expect(page).toHaveURL('http://localhost:5173/dashboard');
    
    // Click logout button
    await page.getByRole('button', { name: 'Çıkış' }).click();
    
    // Verify user is redirected to login page
    await expect(page).toHaveURL('http://localhost:5173/login');
  });

  test('Happy Path: Logout from Accounts Page', async ({ page }) => {
    // Navigate to accounts page
    await page.getByRole('link', { name: 'Hesaplarım' }).click();
    await expect(page).toHaveURL('http://localhost:5173/accounts');
    
    // Click logout button
    await page.getByRole('button', { name: 'Çıkış' }).click();
    
    // Verify user is redirected to login page
    await expect(page).toHaveURL('http://localhost:5173/login');
  });

  test('Navigation: Access User Profile Information', async ({ page }) => {
    // Verify user name is displayed in the header
    await expect(page.getByTestId('header-user-name')).toBeVisible();
  });

  test('Session: Verify Multiple Page Navigation', async ({ page }) => {
    // Navigate through multiple pages
    await page.getByRole('link', { name: 'Hesaplarım' }).click();
    await expect(page).toHaveURL('http://localhost:5173/accounts');
    
    await page.getByRole('link', { name: 'Para Transferi' }).click();
    await expect(page).toHaveURL('http://localhost:5173/transfer');
    
    await page.getByRole('link', { name: 'Kredi Başvurusu' }).click();
    await expect(page).toHaveURL('http://localhost:5173/loans/apply');
    
    // Verify user is still logged in
    await expect(page.getByText('Kerem Test')).toBeVisible();
  });
});
