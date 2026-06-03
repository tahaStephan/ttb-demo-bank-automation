// spec: specs/close-account.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../../playwright-capture/fixtures';

test.describe('Close Account Form', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
  });

  test('Exception: Submit With Empty Required Fields', async ({ page }) => {
    // Navigate to the 'Hesap Kapat' page
    await page.goto('http://localhost:5173/accounts/close');
    
    // Try to submit without selecting anything
    await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
    
    // Verify form is still displayed
    await expect(page).toHaveURL('http://localhost:5173/accounts/close');
  });

  test('Exception: Invalid Account Selection', async ({ page }) => {
    // Navigate to the 'Hesap Kapat' page
    await page.goto('http://localhost:5173/accounts/close');
    
    // Select account
    await page.getByRole('button', { name: 'Hesap seçiniz' }).click();
    await page.locator('[role="option"]').first().click();
    
    // Don't select reason - just try to submit
    await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
    
    // Verify form is still displayed
    await expect(page).toHaveURL('http://localhost:5173/accounts/close');
  });

  test('Exception: Invalid Reason Selection', async ({ page }) => {
    // Navigate to the 'Hesap Kapat' page
    await page.goto('http://localhost:5173/accounts/close');
    
    // Select reason
    await page.getByRole('button', { name: 'Neden seçiniz' }).click();
    await page.locator('[role="option"]').first().click();
    
    // Don't select account - just try to submit
    await page.getByRole('button', { name: 'Hesabı Kapat' }).click();
    
    // Verify form is still displayed
    await expect(page).toHaveURL('http://localhost:5173/accounts/close');
  });
});
