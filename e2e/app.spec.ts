import { expect, test } from '@playwright/test';

test('switches between the main and upgrades pages', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Klikni na banán/ })).toBeVisible();
  await expect(page.locator('app-home .tab-bar')).toBeInViewport();

  await page.locator('app-home').getByRole('link', { name: 'VYLEPŠENÍ' }).tap();
  await expect(page).toHaveURL(/\/upgrades$/);
  await expect(page.getByRole('heading', { name: /Vylepšení/ })).toBeVisible();
  await expect(page.locator('app-upgrade .tab-bar')).toBeInViewport();

  await page.locator('app-upgrade').getByRole('link', { name: 'SAD' }).tap();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole('button', { name: /Klikni na banán/ })).toBeVisible();

  await page.locator('app-home').getByRole('link', { name: 'PŘEDPOVĚĎ' }).tap();
  await expect(page).toHaveURL(/\/predpoved$/);
  await expect(page.locator('app-predpoved .tab-bar')).toBeInViewport();
  await expect(page.getByRole('heading', { name: /Předpověď/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zjistit aktuální počasí' })).toBeVisible();
});

test('keeps the tab bar visible on a desktop-sized screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  await expect(page.locator('app-home .tab-bar')).toBeInViewport();
  await expect(page.locator('app-home .tab-bar')).toHaveCSS('position', 'fixed');
});
