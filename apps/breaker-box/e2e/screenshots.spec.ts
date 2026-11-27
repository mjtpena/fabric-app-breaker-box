/**
 * High-signal screenshots (6 PNGs). Run: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
 */
import { test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const ADMIN = 'demo-admin';

test.describe('light', () => {
  test.use({ colorScheme: 'light' });

  test('stage light', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');
    const phone = info.project.name === 'phone';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page, '/', ADMIN);
    await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `docs/redesign/${phone ? 'phone-light-stage' : 'desktop-light-stage'}.png`,
    });
  });

  test('desktop lens & tool', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS || info.project.name === 'phone', 'desktop only');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page, '/', ADMIN);
    await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
    await page.getByRole('button', { name: /Near 80% limit: C1 Catering Hot/ }).click();
    await page.getByRole('button', { name: 'Drop 2.4kW kettle' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'docs/redesign/desktop-lens.png' });

    await page.getByRole('link', { name: 'Rewire' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'docs/redesign/desktop-tool.png', fullPage: true });
  });
});

test.describe('dark', () => {
  test.use({ colorScheme: 'dark' });

  test('stage dark', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');
    const phone = info.project.name === 'phone';
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page, '/', ADMIN);
    await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `docs/redesign/${phone ? 'phone-dark-stage' : 'desktop-dark-stage'}.png`,
    });
  });
});
