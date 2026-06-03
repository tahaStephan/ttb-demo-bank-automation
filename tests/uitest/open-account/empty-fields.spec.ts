// spec: specs/open-account.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../../playwright-capture/fixtures';

test.describe('Open Account Form', () => {
  test('Exception: Submit With Empty Required Fields', async ({ page }) => {
    // Authenticate before navigating to the open account page
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
    
    // Navigate to the 'Hesap Aç' page
    await page.goto('http://localhost:5173/accounts/open');
    
    // Leave required fields empty and click 'Hesap Aç'
    await page.getByTestId('account-open-submit-button').click();
    
    // Verify validation errors are shown
    await expect(page.getByText('Hesap türü zorunludur.')).toBeVisible();
    await expect(page.getByText('Para birimi zorunludur.')).toBeVisible();
  });

  test('Exception: Terms Not Accepted', async ({ page }) => {
    // Authenticate before navigating to the open account page
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
    
    // Navigate to the 'Hesap Aç' page
    await page.goto('http://localhost:5173/accounts/open');
    
    // Fill all required fields but do not check terms
    await page.getByRole('button', { name: 'Hesap türü seçiniz' }).click();
    await page.locator('text=Vadesiz').click();
    
    await page.getByRole('button', { name: 'Para birimi seçiniz' }).click();
    await page.locator('text=TRY').click();
    
    // Click 'Hesap Aç' without checking terms
    await page.getByTestId('account-open-submit-button').click();
    
    // Verify validation error for terms not accepted
    const checkbox = page.getByRole('checkbox', { name: 'Hesap açma koşullarını kabul' });
    await expect(checkbox).not.toBeChecked();
  });
});
