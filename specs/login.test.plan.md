# Login Page Test Plan

## Application Overview

This plan covers the login functionality at http://localhost:5173/login for 'Test Test Bankası (TTB)'. The login form requires a TCKN (Turkish ID Number) and a password (Şifre).

## Test Scenarios

### 1. Login Functionality

**Seed:** `tests/seed.spec.ts`

#### 1.1. Happy Path: Successful Login

**File:** `tests/login/successful-login.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Enter '12345678901' in the TCKN field.
    - expect: TCKN field contains the entered value.
  3. Enter 'Test1234!' in the Şifre field.
    - expect: Şifre field contains the entered value.
  4. Click the 'Giriş Yap' button.
    - expect: User is successfully logged in and redirected to the dashboard or home page.

#### 1.2. Exception: Empty TCKN Field

**File:** `tests/login/empty-tckn.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Leave the TCKN field empty.
    - expect: TCKN field is empty.
  3. Enter 'Test1234!' in the Şifre field.
    - expect: Şifre field contains the entered value.
  4. Click the 'Giriş Yap' button.
    - expect: An error message is displayed indicating that the TCKN field is required.

#### 1.3. Exception: Empty Şifre Field

**File:** `tests/login/empty-password.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Enter '12345678901' in the TCKN field.
    - expect: TCKN field contains the entered value.
  3. Leave the Şifre field empty.
    - expect: Şifre field is empty.
  4. Click the 'Giriş Yap' button.
    - expect: An error message is displayed indicating that the Şifre field is required.

#### 1.4. Exception: Both Fields Empty

**File:** `tests/login/empty-fields.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Leave both TCKN and Şifre fields empty.
    - expect: Both fields are empty.
  3. Click the 'Giriş Yap' button.
    - expect: Error messages are displayed for both fields.

#### 1.5. Exception: Invalid TCKN Format (Less than 11 digits)

**File:** `tests/login/invalid-tckn-format.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Enter '12345' in the TCKN field.
    - expect: TCKN field contains the entered value.
  3. Enter 'Test1234!' in the Şifre field.
    - expect: Şifre field contains the entered value.
  4. Click the 'Giriş Yap' button.
    - expect: An error message is displayed indicating invalid TCKN format.

#### 1.6. Exception: Invalid Şifre Format (Missing special character)

**File:** `tests/login/invalid-password-format.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Enter '12345678901' in the TCKN field.
    - expect: TCKN field contains the entered value.
  3. Enter 'Test1234' in the Şifre field.
    - expect: Şifre field contains the entered value.
  4. Click the 'Giriş Yap' button.
    - expect: An error message is displayed indicating password requirements.

#### 1.7. Exception: Incorrect Credentials

**File:** `tests/login/incorrect-credentials.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Enter '12345678901' in the TCKN field.
    - expect: TCKN field contains the entered value.
  3. Enter 'WrongPass!' in the Şifre field.
    - expect: Şifre field contains the entered value.
  4. Click the 'Giriş Yap' button.
    - expect: An error message is displayed indicating incorrect credentials.

#### 1.8. UI/UX: Show/Hide Password Toggle

**File:** `tests/login/show-hide-password.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Enter any value in the Şifre field.
    - expect: Şifre field contains the entered value.
  3. Click the 'Show Password' toggle.
    - expect: The password visibility toggles between hidden and visible.

#### 1.9. Navigation: Become a Customer Link

**File:** `tests/login/become-customer-link.spec.ts`

**Steps:**
  1. Navigate to the login page.
    - expect: Login page is displayed.
  2. Click the 'Müşterimiz değil misiniz? Hemen başvurun' link.
    - expect: User is redirected to the customer registration page.
