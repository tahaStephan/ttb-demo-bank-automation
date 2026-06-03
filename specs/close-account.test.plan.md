# Close Account (Hesap Kapat) Test Plan

## Application Overview

Test scenarios for the 'Hesap Kapat' (Close Account) page, covering account closure form, validation, and submission.

## Test Scenarios

### 1. Close Account Form

**Seed:** `tests/seed.spec.ts`

#### 1.1. Happy Path: Close an Account

**File:** `tests/close-account/happy.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Kapat' page.
    - expect: Close account form is displayed.
  2. Select a valid account from the 'Hesap Seçiniz' dropdown.
    - expect: Account is selected.
  3. Select a valid reason from the 'Kapatma Nedeni' dropdown.
    - expect: Reason is selected.
  4. Check the 'Bu hesabı kapatmak istediğimi onaylıyorum.' checkbox.
    - expect: Checkbox is checked.
  5. Click the 'Hesabı Kapat' button.
    - expect: Account is closed and user is redirected or sees a success message.

#### 1.2. Exception: Submit With Empty Required Fields

**File:** `tests/close-account/empty-fields.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Kapat' page.
    - expect: Close account form is displayed.
  2. Leave required fields empty and click 'Hesabı Kapat'.
    - expect: Validation errors are shown for required fields.

#### 1.3. Exception: Invalid Account Selection

**File:** `tests/close-account/invalid-account.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Kapat' page.
    - expect: Close account form is displayed.
  2. Select an invalid or unsupported account and click 'Hesabı Kapat'.
    - expect: Validation or error message is shown for invalid account selection.

#### 1.4. Exception: Invalid Reason Selection

**File:** `tests/close-account/invalid-reason.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Kapat' page.
    - expect: Close account form is displayed.
  2. Select an invalid or unsupported reason and click 'Hesabı Kapat'.
    - expect: Validation or error message is shown for invalid reason selection.

#### 1.5. Exception: Terms Not Accepted

**File:** `tests/close-account/terms-not-accepted.spec.ts`

**Steps:**
  1. Navigate to the 'Hesap Kapat' page.
    - expect: Close account form is displayed.
  2. Fill all required fields but do not check the confirmation checkbox. Click 'Hesabı Kapat'.
    - expect: Validation error is shown for terms not accepted.

#### 1.6. Exception: Backend Error on Account Closure

**File:** `tests/close-account/backend-error.spec.ts`

**Steps:**
  1. Simulate a backend error and submit the form.
    - expect: An error message is displayed indicating account closure failed.
