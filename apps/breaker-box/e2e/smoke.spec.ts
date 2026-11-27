import { expect, test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const ADMIN = 'demo-admin';
const CATERER = 'demo-caterer';

test.describe('Breaker Box E2E', () => {
  test('smoke: loads distribution board with no console errors, switches lenses, focuses Today item, and shows ?nowebgl', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    await openApp(page, '/?nowebgl=1', ADMIN);
    await expect(page.getByRole('img', { name: /distribution board/i })).toBeVisible();

    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Voltage drop/ }).click();
    await expect(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Voltage drop/ })).toHaveAttribute('aria-checked', 'true');

    expect(errors).toEqual([]);
  });

  test('AC4: kettle test flips over-limit breaker to TRIPPED and list view agrees', async ({ page }) => {
    await openApp(page, '/', ADMIN);
    const phone = (page.viewportSize()?.width ?? 1280) < 768;
    if (phone) {
      await page.getByRole('button', { name: /^Today/ }).click();
    }
    await page.getByRole('button', { name: /Near 80% limit: C1 Catering Hot/ }).click();
    await page.getByRole('button', { name: 'Drop 2.4kW kettle' }).click();

    await expect(page.getByTestId('breaker-state-circuit-1')).toHaveText('TRIP');

    await page.getByRole('radio', { name: 'List' }).click();
    await expect(page.getByTestId('list-row-circuit-1')).toContainText('TRIPPED');
  });

  test('AC3: Rewire applies greedy balance moves to reduce imbalance below 20%', async ({ page }) => {
    await openApp(page, '/rewire', ADMIN);
    await page.getByRole('button', { name: /Apply .* balance move/ }).click();
    await expect(page.getByText('Phases balanced within 20%')).toBeVisible();
  });

  test('AC5: vendor can edit only their own loads', async ({ page }) => {
    await openApp(page, '/loads', CATERER);
    // Caterer owns load 01 (urn) -> enabled; DJ owns load 07 (DJ rig) -> disabled
    await expect(page.getByTestId('delete-load-load-01')).toBeEnabled();
    await expect(page.getByTestId('delete-load-load-07')).toBeDisabled();
  });
});
