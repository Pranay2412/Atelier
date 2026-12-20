import { expect } from '@playwright/test';
import { TEST_ACCOUNTS, TEST_PASSWORD } from '../test-data.mjs';

export async function login(page, accountKey) {
  const account = TEST_ACCOUNTS[accountKey];
  await page.goto('/login');
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const expectedPaths = {
    customer: '/dashboard',
    artist: '/artist/dashboard',
    lister: '/event-lister/dashboard',
    admin: '/admin',
    pendingArtist: '/artist/dashboard',
    pendingLister: '/event-lister/dashboard',
  };
  await expect(page).toHaveURL(expectedPaths[accountKey]);
}

export async function logout(page) {
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('/');
}

export async function expectDashboardLink(page) {
  await expect(
    page.getByRole('link', { name: 'Dashboard', exact: true }),
  ).toBeVisible();
}
