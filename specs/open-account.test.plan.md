# Open Account (Hesap Aç) Test Plan

## Application Overview

Test scenarios for the 'Hesap Aç' (Open Account) page, covering account creation form, validation, and submission.

## Test Scenarios

### 1. Open Account Form

**Seed:** `tests/seed.spec.ts`

#### 1.1. Happy Path: Open New Account

**File:** `tests/open-account/happy.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Aç' page.
    - expect: Open account form is displayed.
  2. Select a valid account type from the 'Hesap Türü' dropdown.
    - expect: Account type is selected.
  3. Select a valid currency from the 'Para Birimi' dropdown.
    - expect: Currency is selected.
  4. (Optional) Enter a name in the 'Hesap Adı' field.
    - expect: Account name is entered.
  5. Check the 'Hesap açma koşullarını kabul ediyorum.' checkbox.
    - expect: Checkbox is checked.
  6. Click the 'Hesap Aç' button.
    - expect: Account is created and user is redirected or sees a success message.

#### 1.2. Exception: Submit With Empty Required Fields

**File:** `tests/open-account/empty-fields.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Aç' page.
    - expect: Open account form is displayed.
  2. Leave required fields empty and click 'Hesap Aç'.
    - expect: Validation errors are shown for required fields.

#### 1.3. Exception: Invalid Account Type

**File:** `tests/open-account/invalid-account-type.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Aç' page.
    - expect: Open account form is displayed.
  2. Select an invalid or unsupported account type and click 'Hesap Aç'.
    - expect: Validation or error message is shown for invalid account type.

#### 1.4. Exception: Invalid Currency

**File:** `tests/open-account/invalid-currency.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Aç' page.
    - expect: Open account form is displayed.
  2. Select an invalid or unsupported currency and click 'Hesap Aç'.
    - expect: Validation or error message is shown for invalid currency.

#### 1.5. Exception: Terms Not Accepted

**File:** `tests/open-account/terms-not-accepted.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Aç' page.
    - expect: Open account form is displayed.
  2. Fill all required fields but do not check the terms checkbox. Click 'Hesap Aç'.
    - expect: Validation error is shown for terms not accepted.

#### 1.6. Exception: Backend Error on Account Creation

**File:** `tests/open-account/backend-error.spec.ts`

**Steps:**
  1. Simulate a backend error and submit the form.
    - expect: An error message is displayed indicating account creation failed.
