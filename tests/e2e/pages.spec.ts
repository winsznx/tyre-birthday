import { expect, test } from '@playwright/test';

for (const path of ['/card', '/results', '/method']) {
  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('an unknown address says so and offers a way on', async ({ page }) => {
  const response = await page.goto('/nothing-here');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: "That page doesn't exist." })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Read a tyre' })).toHaveAttribute('href', '/read');
});

test('the plain-text files are served', async ({ request }) => {
  expect(await (await request.get('/llms.txt')).text()).toContain('# Tyre Birthday');
  const full = await (await request.get('/llms-full.txt')).text();
  expect(full).toContain('## Quick start');
  expect(full).toContain('# How the age is worked out');
});
