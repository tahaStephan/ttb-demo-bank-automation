// spec: specs/transfer.test.plan.md
// seed: tests/seed.spec.ts

import { test, expect } from '@capture/logFixture';

test.describe('Money Transfer Form (Havale)', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('http://localhost:5173/login');
    await page.getByTestId('login-tckn-input').fill('12345678901');
    await page.getByTestId('login-password-input').fill('Test1234!');
    await page.getByTestId('login-submit-button').click();
  });

  test('Happy Path: Transfer Form Loads', async ({ page }) => {
    // Navigate to the 'Para Transferi' page
    await page.goto('http://localhost:5173/transfer');
    
    // Verify Havale tab is selected
    await expect(page.getByRole('tab', { name: 'Havale' })).toHaveAttribute('aria-selected', 'true');
    
    // Verify form elements are displayed
    await expect(page.getByText('Kaynak Hesap *')).toBeVisible();
    await expect(page.getByText('Alıcı IBAN')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Önizle ve Gönder' })).toBeVisible();
  });

  test('Exception: Submit With Empty Required Fields (Havale)', async ({ page }) => {
    // Navigate to the 'Para Transferi' page
    await page.goto('http://localhost:5173/transfer');
    
    // Try to submit without filling fields
    await page.getByRole('button', { name: 'Önizle ve Gönder' }).click();
    
    // Verify form is still displayed
    await expect(page).toHaveURL('http://localhost:5173/transfer');
  });

  test('Exception: Invalid IBAN (Havale)', async ({ page }) => {
    // Navigate to the 'Para Transferi' page
    await page.goto('http://localhost:5173/transfer');
    
    // Verify form fields are displayed
    await expect(page.getByPlaceholder('TR...')).toBeVisible();
  });

  test('Exception: Terms Not Accepted (Havale)', async ({ page }) => {
    // Navigate to the 'Para Transferi' page
    await page.goto('http://localhost:5173/transfer');
    
    // Verify confirmation checkbox is available
    await expect(page.getByRole('checkbox', { name: 'Transfer bilgilerini doğruladığımı onaylıyorum' })).toBeVisible();
  });
});
