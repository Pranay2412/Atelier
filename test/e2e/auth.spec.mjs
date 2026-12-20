import { test, expect } from '@playwright/test';
import { TEST_ACCOUNTS, TEST_PASSWORD } from '../test-data.mjs';
import { expectDashboardLink, login, logout } from './helpers.mjs';

test('customer registration and login', async ({ page }) => {
  const email = `customer-${Date.now()}@test.local`;
  await page.goto('/register');
  await page.getByLabel('Name').fill('New Test Customer');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByLabel('I am joining as').selectOption('customer');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/dashboard');
  await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible();
});

test('invalid login is reported', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(TEST_ACCOUNTS.customer.email);
  await page.getByLabel('Password').fill('WrongPassword123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid');
});

test('customer login, role navigation and logout', async ({ page }) => {
  await login(page, 'customer');
  await expectDashboardLink(page);
  await logout(page);
  await page.goto('/dashboard');
  await expect(page).toHaveURL('/login');
});

test('protected route redirects unauthenticated users', async ({ page }) => {
  await page.goto('/artist/dashboard');
  await expect(page).toHaveURL('/login');
});

test('role navigation is available for all roles', async ({ page }) => {
  for (const role of ['customer', 'artist', 'lister', 'admin']) {
    await login(page, role);
    await expectDashboardLink(page);
    await logout(page);
  }
});

test('suspended account access is rejected', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(
    TEST_ACCOUNTS.suspendedCustomer.email,
  );
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('suspended');
});

test('pending verification gates restricted actions', async ({ page }) => {
  await login(page, 'pendingArtist');
  await expect(page.getByText('Artwork publishing is locked')).toBeVisible();
  await logout(page);
  await login(page, 'pendingLister');
  await expect(
    page.getByText('Exhibition tools become available after your organization is approved'),
  ).toBeVisible();
});
