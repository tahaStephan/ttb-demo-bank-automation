// spec: specs/open-account.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../../playwright-capture/fixtures';

test.describe('Open Account Form', () => {
  test('Happy Path: Open New Account', async ({ page }) => {
    // Authenticate before navigating to the open account page
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
    
    // Navigate to the 'Hesap Aç' page
    await page.goto('http://localhost:5173/accounts/open');
    await expect(page).toHaveURL('http://localhost:5173/accounts/open');
    
    // Select a valid account type from the 'Hesap Türü' dropdown
    await page.getByRole('button', { name: 'Hesap türü seçiniz' }).click();
    await page.locator('text=Vadesiz').click();
    
    // Select a valid currency from the 'Para Birimi' dropdown
    await page.getByRole('button', { name: 'Para birimi seçiniz' }).click();
    await page.locator('text=TRY').click();
    
    // Enter a name in the 'Hesap Adı' field
    await page.getByTestId('account-open-nickname-input').fill('My Test Account');
    
    // Check the 'Hesap açma koşullarını kabul ediyorum.' checkbox
    await page.getByRole('checkbox', { name: 'Hesap açma koşullarını kabul' }).click();
    
    // Click the 'Hesap Aç' button
    await page.getByTestId('account-open-submit-button').click();
    
    // Verify account is created and success modal is displayed
    await expect(page.getByTestId('operation-success-message')).toBeVisible();
  });
});
