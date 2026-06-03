# My Accounts (Hesaplarım) Test Plan

## Application Overview

Test scenarios for the 'Hesaplarım' (My Accounts) page, covering account summary, account cards, and account actions.

## Test Scenarios

### 1. Account Summary and List

**Seed:** `tests/seed.spec.ts`

#### 1.1. Happy Path: View Account Summary and List

**File:** `tests/accounts/summary-happy.spec.ts`

**Steps:**
  1. Navigate to the 'Hesaplarım' page.
  
    - expect: Account summary and list of accounts are displayed.

#### 1.2. Happy Path: Refresh Account List

**File:** `tests/accounts/refresh-happy.spec.ts`

**Steps:**
  1. Click the 'Yenile' (Refresh) button.
    - expect: Account list and balances are refreshed.

#### 1.3. Happy Path: View Account Details

**File:** `tests/accounts/account-details-happy.spec.ts`

**Steps:**
  1. Click the details button () on an account card.
    - expect: Account details are displayed for the selected account.

#### 1.4. Happy Path: Perform Account Action

**File:** `tests/accounts/account-actions-happy.spec.ts`

**Steps:**
  1. Click the action button () on an account card.
    - expect: Action menu or modal is displayed for the selected account.

#### 1.5. Exception: No Accounts Available

**File:** `tests/accounts/empty-accounts.spec.ts`

**Steps:**
  1. Navigate to the 'Hesaplarım' page with no accounts for the user.
    - expect: A message is displayed indicating no accounts are available.

#### 1.6. Exception: Refresh Fails

**File:** `tests/accounts/refresh-error.spec.ts`

**Steps:**
  1. Simulate a network error and click the 'Yenile' button.
    - expect: An error message is displayed indicating the refresh failed.

#### 1.7. Exception: Account Details Fail to Load

**File:** `tests/accounts/account-details-error.spec.ts`

**Steps:**
  1. Simulate a backend error and click the details button () on an account card.
    - expect: An error message is displayed indicating account details could not be loaded.
