# Loan Application (Kredi Başvurusu) Test Plan

## Application Overview

Test scenarios for the 'Kredi Başvurusu' (Loan Application) page, covering loan application form, validation, and submission.

## Test Scenarios

### 1. Loan Application Form

**Seed:** `tests/seed.spec.ts`

#### 1.1. Happy Path: Submit Loan Application

**File:** `tests/loan-application/happy.spec.ts`

**Steps:**
  1. Navigate to the 'Kredi Başvurusu' page.
    - expect: Loan application form is displayed.
  2. Select a valid loan type from the 'Kredi Türü' dropdown.
    - expect: Loan type is selected.
  3. Select a valid term from the 'Vade (Ay)' dropdown.
    - expect: Term is selected.
  4. Enter a valid requested amount.
    - expect: Requested amount is entered.
  5. Enter a valid monthly income.
    - expect: Monthly income is entered.
  6. Select a valid employment status from the 'Çalışma Durumu' dropdown.
    - expect: Employment status is selected.
  7. Enter a valid profession.
    - expect: Profession is entered.
  8. Enter a valid current monthly debt payment.
    - expect: Current monthly debt payment is entered.
  9. Enter a valid loan usage purpose.
    - expect: Loan usage purpose is entered.
  10. Enter a valid phone number.
    - expect: Phone number is entered.
  11. Enter a valid email address.
    - expect: Email address is entered.
  12. Check both required checkboxes for credit inquiry and terms acceptance.
    - expect: Both checkboxes are checked.
  13. Click the 'Başvuru Yap' button.
    - expect: Loan application is submitted and user sees a success message or is redirected.

#### 1.2. Exception: Submit With Empty Required Fields

**File:** `tests/loan-application/empty-fields.spec.ts`

**Steps:**
  1. Navigate to the 'Kredi Başvurusu' page.
    - expect: Loan application form is displayed.
  2. Leave required fields empty and click 'Başvuru Yap'.
    - expect: Validation errors are shown for required fields.

#### 1.3. Exception: Invalid Email Address

**File:** `tests/loan-application/invalid-email.spec.ts`

**Steps:**
  1. Enter an invalid email address and click 'Başvuru Yap'.
    - expect: Validation or error message is shown for invalid email.

#### 1.4. Exception: Invalid Phone Number

**File:** `tests/loan-application/invalid-phone.spec.ts`

**Steps:**
  1. Enter an invalid phone number and click 'Başvuru Yap'.
    - expect: Validation or error message is shown for invalid phone number.

#### 1.5. Exception: Terms Not Accepted

**File:** `tests/loan-application/terms-not-accepted.spec.ts`

**Steps:**
  1. Fill all required fields but do not check one or both required checkboxes. Click 'Başvuru Yap'.
    - expect: Validation error is shown for terms not accepted.

#### 1.6. Exception: Backend Error on Application

**File:** `tests/loan-application/backend-error.spec.ts`

**Steps:**
  1. Simulate a backend error and submit the form.
    - expect: An error message is displayed indicating loan application failed.
