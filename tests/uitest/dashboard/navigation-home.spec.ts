// spec: specs/dashboard.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../../playwright-capture/fixtures';

test.describe('Dashboard Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
  });

  test('Navigate to Home (Ana Sayfa)', async ({ page }) => {
    // Click the 'Ana Sayfa' link in the sidebar navigation
    await page.getByRole('link', { name: 'Ana Sayfa' }).click();
    
    // Verify user remains on or is redirected to the dashboard home page
    await expect(page).toHaveURL('http://localhost:5173/dashboard');
  });

  test('Navigate to My Accounts (Hesaplarım)', async ({ page }) => {
    // Click the 'Hesaplarım' link in the sidebar navigation
    await page.getByRole('link', { name: 'Hesaplarım' }).click();
    
    // Verify user is redirected to the accounts overview page
    await expect(page).toHaveURL('http://localhost:5173/accounts');
    await expect(page.getByText('Hoş Geldiniz')).toBeVisible();
  });

  test('Navigate to Open Account (Hesap Aç)', async ({ page }) => {
    // Click the 'Hesap Aç' link in the sidebar navigation
    await page.getByRole('link', { name: 'Hesap Aç' }).click();
    
    // Verify user is redirected to the open account page
    await expect(page).toHaveURL('http://localhost:5173/accounts/open');
  });

  test('Navigate to Close Account (Hesap Kapat)', async ({ page }) => {
    // Click the 'Hesap Kapat' link in the sidebar navigation
    await page.getByRole('link', { name: 'Hesap Kapat' }).click();
    
    // Verify user is redirected to the close account page
    await expect(page).toHaveURL('http://localhost:5173/accounts/close');
  });

  test('Navigate to Money Transfer (Para Transferi)', async ({ page }) => {
    // Click the 'Para Transferi' link in the sidebar navigation
    await page.getByRole('link', { name: 'Para Transferi' }).click();
    
    // Verify user is redirected to the money transfer page
    await expect(page).toHaveURL('http://localhost:5173/transfer');
  });

  test('Navigate to Loan Application (Kredi Başvurusu)', async ({ page }) => {
    // Click the 'Kredi Başvurusu' link in the sidebar navigation
    await page.getByRole('link', { name: 'Kredi Başvurusu' }).click();
    
    // Verify user is redirected to the loan application page
    await expect(page).toHaveURL('http://localhost:5173/loans/apply');
  });
});
