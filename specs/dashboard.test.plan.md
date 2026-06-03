# Dashboard Test Plan

## Application Overview

This plan covers the main dashboard and navigation features for 'Test Test Bankası (TTB)' after successful login. It includes test scenarios for navigation, account management, money transfer, and loan application.

## Test Scenarios

### 1. Dashboard Navigation

**Seed:** `tests/seed.spec.ts`

#### 1.1. Navigate to Home (Ana Sayfa)

**File:** `tests/dashboard/navigation-home.spec.ts`

**Steps:**
  1. Click the 'Ana Sayfa' link in the sidebar navigation.
    - expect: User remains on or is redirected to the dashboard home page.

#### 1.2. Navigate to My Accounts (Hesaplarım)

**File:** `tests/dashboard/navigation-accounts.spec.ts`

**Steps:**
  1. Click the 'Hesaplarım' link in the sidebar navigation.
    - expect: User is redirected to the accounts overview page.

#### 1.3. Navigate to Open Account (Hesap Aç)

**File:** `tests/dashboard/navigation-open-account.spec.ts`

**Steps:**
  1. Click the 'Hesap Aç' link in the sidebar navigation.
    - expect: User is redirected to the open account page.

#### 1.4. Navigate to Close Account (Hesap Kapat)

**File:** `tests/dashboard/navigation-close-account.spec.ts`

**Steps:**
  1. Click the 'Hesap Kapat' link in the sidebar navigation.
    - expect: User is redirected to the close account page.

#### 1.5. Navigate to Money Transfer (Para Transferi)

**File:** `tests/dashboard/navigation-transfer.spec.ts`

**Steps:**
  1. Click the 'Para Transferi' link in the sidebar navigation.
    - expect: User is redirected to the money transfer page.

#### 1.6. Navigate to Loan Application (Kredi Başvurusu)

**File:** `tests/dashboard/navigation-loan-application.spec.ts`

**Steps:**
  1. Click the 'Kredi Başvurusu' link in the sidebar navigation.
    - expect: User is redirected to the loan application page.
