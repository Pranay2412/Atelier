import { test, expect } from '@playwright/test';

test('marketplace search, category, price and sorting work', async ({ page }) => {
  await page.goto('/artworks');
  await expect(
    page.getByRole('heading', { name: /Find your next/ }),
  ).toBeVisible();

  await page.getByLabel('Search').fill('QA Marketplace 1');
  await expect(
    page.getByRole('heading', { name: 'QA Marketplace 1', exact: true }),
  ).toBeVisible();

  await page.getByLabel('Search').fill('');
  await page.getByLabel('Category').selectOption('Painting');
  await expect(
    page.getByRole('heading', { name: 'QA Marketplace 1', exact: true }),
  ).toBeVisible();

  await page.getByLabel('Category').selectOption('');
  await page.getByLabel('Search').fill('');
  await page.getByLabel('Min ₹').fill('200');
  await page.getByLabel('Max ₹').fill('300');
  await page.getByLabel('Sort').selectOption('price_asc');
  await expect(page.getByText(/original works/)).toBeVisible();
});

test('marketplace pagination and empty state work', async ({ page }) => {
  await page.goto('/artworks');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();

  await page.goto('/artworks');
  await page.getByLabel('Search').fill('no-such-artwork-qa');
  await expect(page.getByRole('heading', { name: 'No works found' })).toBeVisible();
});

test('artwork detail navigation works', async ({ page }) => {
  await page.goto('/artworks');
  await page
    .getByRole('link', {
      name: 'QA Marketplace 1',
      exact: true,
    })
    .first()
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'QA Marketplace 1',
      exact: true,
    }),
  ).toBeVisible();
});
