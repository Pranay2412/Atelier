import { test, expect } from '@playwright/test';
import { login, logout } from './helpers.mjs';

test('artist dashboard, application and payout workflow', async ({ page }) => {
  await login(page, 'artist');
  await expect(page.getByText('Application approved')).toBeVisible();
  await expect(page.getByText('Available balance')).toBeVisible();
  await expect(page.getByText('QA Apply Exhibition')).toBeVisible();

  const exhibitionCard = page
    .getByRole('heading', { name: 'QA Apply Exhibition' })
    .locator('..');
  await exhibitionCard.getByRole('button', { name: 'Apply' }).click();
  await page.getByRole('checkbox', { name: 'QA Artwork Apply' }).check();
  await page.getByRole('button', { name: 'Submit application' }).click();
  await expect(page.getByText('pending').first()).toBeVisible();

  await page.getByRole('button', { name: 'Add a new artwork' }).click();
  await page.getByLabel('Title').fill('QA Uploaded Artwork');
  await page.getByLabel('Category').fill('Painting');
  await page.getByLabel('Artwork image').setInputFiles({
    name: 'qa-artwork.png',
    mimeType: 'image/png',
    buffer: Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]),
  });
  await page.getByLabel('Price (₹)').fill('25');
  await page.getByRole('button', { name: 'Publish artwork' }).click();
  await expect(page.getByRole('heading', { name: 'QA Uploaded Artwork' })).toBeVisible();

  await page.getByLabel('Payout amount (₹)').fill('10');
  await page.getByRole('button', { name: 'Request simulated payout' }).click();
  await expect(page.getByText('Payout request submitted')).toBeVisible();
});

test('event lister creates and reviews exhibitions', async ({ page }) => {
  await login(page, 'lister');
  await page.getByRole('button', { name: 'Create exhibition' }).click();
  await page.getByLabel('Title').fill('QA Created Exhibition');
  await page.getByLabel('Venue').fill('QA Test Venue');
  await page.getByLabel('City', { exact: true }).fill('Delhi');
  await page.getByLabel('Start date').fill('2030-07-10T10:00');
  await page.getByLabel('End date').fill('2030-07-12T10:00');
  await page.getByLabel('Application deadline').fill('2030-07-01T10:00');
  await page.getByLabel('Exhibition type').selectOption('physical');
  await page
    .getByRole('combobox')
    .filter({
      has: page.getByRole('option', { name: 'Published', exact: true }),
    })
    .selectOption('published');
  await page.getByLabel('Pass price (₹)').fill('20');
  await page.getByLabel('Pass capacity').fill('10');
  await page.getByRole('button', { name: 'Create exhibition' }).last().click();
  await expect(page.getByRole('heading', { name: 'QA Created Exhibition' })).toBeVisible();

  const applicationRow = page
    .getByText('QA Application Exhibition')
    .last()
    .locator('..')
    .locator('..');
  await applicationRow.getByRole('button', { name: 'Accept' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Accept application' })
    .click();
  await expect(page.getByText('approved').first()).toBeVisible();

  const rejectionRow = page
    .getByText('QA Rejection Exhibition')
    .last()
    .locator('..')
    .locator('..');
  await rejectionRow.getByRole('button', { name: 'Reject' }).click();
  await page.getByLabel('Rejection reason').fill('QA rejection reason');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Reject application' })
    .click();
  await expect(page.getByText('rejected').first()).toBeVisible();
});

test('customer mock checkout and purchase history', async ({ page }) => {
  await login(page, 'customer');
  await page.goto('/artworks/qa-artwork-buy-success');
  await page.getByLabel('Simulated outcome').selectOption('success');
  await page.getByRole('button', { name: 'Confirm demo purchase' }).click();
  await expect(page.getByText('Mock payment completed')).toBeVisible();
  await page.getByRole('button', { name: 'Confirm demo purchase' }).click();
  await expect(page.getByText('Artwork is no longer available')).toBeVisible();

  await page.goto('/artworks/qa-artwork-buy-fail');
  await page.getByLabel('Simulated outcome').selectOption('fail');
  await page.getByRole('button', { name: 'Confirm demo purchase' }).click();
  await expect(page.getByText('Mock payment failed')).toBeVisible();

  await page.goto('/exhibitions');
  await page
    .getByRole('link', { name: /QA Pass Exhibition/ })
    .first()
    .click();
  await page.getByLabel('Quantity').fill('1');
  await page.getByLabel('Simulated outcome').selectOption('success');
  await page.getByRole('button', { name: 'Confirm demo purchase' }).click();
  await expect(page.getByText('Mock payment completed')).toBeVisible();

  await page.getByLabel('Quantity').fill('0');
  await page.getByRole('button', { name: 'Confirm demo purchase' }).click();
  await expect(page.getByText('Validation failed')).toBeVisible();

  await page.goto('/dashboard');
  await expect(page.getByText('QA Artwork Buy Success')).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'QA Pass Exhibition',
      exact: true,
    }).first(),
  ).toBeVisible();
});

test('admin verification and payout management', async ({ page }) => {
  await login(page, 'admin');
  await expect(
    page.getByRole('heading', {
      name: 'Verification review',
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Pending Artist/ }).click();
  await page.getByRole('button', { name: 'Approve application' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Approve application' })
    .click();
  await expect(page.getByText('Application approved successfully')).toBeVisible();

  await page.getByRole('button', { name: 'Process' }).first().click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Set processing' })
    .click();
  await page.getByRole('button', { name: 'Complete' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Set completed' })
    .click();
  await expect(page.getByText('Payout completed successfully')).toBeVisible();

  await page.getByRole('button', { name: 'Process' }).first().click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Set processing' })
    .click();
  await page.getByRole('button', { name: 'Reject' }).first().click();
  await page.getByLabel('Rejection reason').fill('QA payout rejection');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Reject payout' })
    .click();
  await expect(page.getByText('Payout rejected successfully')).toBeVisible();
});
