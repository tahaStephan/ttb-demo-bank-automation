# Money Transfer (Para Transferi) Test Plan

## Application Overview

Test scenarios for the 'Para Transferi' (Money Transfer) page, covering both Havale and EFT, form validation, and submission.

## Test Scenarios

### 1. Money Transfer Form (Havale)

**Seed:** `tests/seed.spec.ts`

#### 1.1. Happy Path: Successful Havale Transfer

**File:** `tests/transfer/havale-happy.spec.ts`

**Steps:**
  1. Navigate to the 'Para Transferi' page and select 'Havale' tab.
    - expect: Havale transfer form is displayed.
  2. Select a valid source account.
    - expect: Source account is selected.
  3. Enter a valid recipient IBAN.
    - expect: Recipient IBAN is entered.
  4. Enter a valid recipient name.
    - expect: Recipient name is entered.
  5. Enter a valid amount.
    - expect: Amount is entered.
  6. (Optional) Enter a description.
    - expect: Description is entered.
  7. Select 'Hemen' (immediate) transfer date.
    - expect: Immediate transfer is selected.
  8. Check the confirmation checkbox.
    - expect: Checkbox is checked.
  9. Click 'Önizle ve Gönder'.
    - expect: Transfer is previewed and submitted successfully.

#### 1.2. Exception: Submit With Empty Required Fields (Havale)

**File:** `tests/transfer/havale-empty-fields.spec.ts`

**Steps:**
  1. Navigate to the 'Para Transferi' page and select 'Havale' tab.
    - expect: Havale transfer form is displayed.
  2. Leave required fields empty and click 'Önizle ve Gönder'.
    - expect: Validation errors are shown for required fields.

#### 1.3. Exception: Invalid IBAN (Havale)

**File:** `tests/transfer/havale-invalid-iban.spec.ts`

**Steps:**
  1. Enter an invalid IBAN and click 'Önizle ve Gönder'.
    - expect: Validation or error message is shown for invalid IBAN.

#### 1.4. Exception: Insufficient Funds (Havale)

**File:** `tests/transfer/havale-insufficient-funds.spec.ts`

**Steps:**
  1. Enter an amount greater than the account balance and click 'Önizle ve Gönder'.
    - expect: Error message is shown for insufficient funds.

#### 1.5. Exception: Terms Not Accepted (Havale)

**File:** `tests/transfer/havale-terms-not-accepted.spec.ts`

**Steps:**
  1. Fill all required fields but do not check the confirmation checkbox. Click 'Önizle ve Gönder'.
    - expect: Validation error is shown for terms not accepted.

#### 1.6. Exception: Backend Error (Havale)

**File:** `tests/transfer/havale-backend-error.spec.ts`

**Steps:**
  1. Simulate a backend error and submit the form.
    - expect: An error message is displayed indicating transfer failed.
