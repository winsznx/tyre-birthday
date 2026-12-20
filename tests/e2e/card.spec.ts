import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

const CARD_KEY = 'tyre-birthday.card';
const confirmedAt = '2026-12-20T10:00:00.000Z';
const CARD = {
  name: 'Grey Corolla',
  tyres: {
    fl: { code: '2319', source: 'typed', confirmedAt },
    rl: { code: '1023', source: 'photo', confirmedAt },
  },
};

const openWithCard = async (page: Page) => {
  await page.goto('/card');
  await page.evaluate(([key, card]) => localStorage.setItem(key, card), [
    CARD_KEY,
    JSON.stringify(CARD),
  ] as const);
  await page.reload();
};

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-20T12:00:00+01:00')));

test('an empty card asks for the first tyre', async ({ page }) => {
  await page.goto('/card');
  await expect(page.getByText('No tyres on this card yet.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Read the first tyre' })).toHaveAttribute(
    'href',
    '/read',
  );
});

test('both summary lines follow the tyres on the card', async ({ page }) => {
  await openWithCard(page);
  await expect(page.getByText("1 of 2 read tyres are past FRSC's four-year line.")).toBeVisible();
  await expect(page.getByText('Oldest: front left, 7 years 6 months.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Card (2/5)' })).toBeVisible();

  await page.getByRole('button', { name: 'Remove: Front left' }).click();
  await expect(page.getByText("0 of 1 read tyres are past FRSC's four-year line.")).toBeVisible();
  await expect(page.getByText('Oldest: rear left, 3 years 9 months.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Card (1/5)' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('link', { name: 'Card (1/5)' })).toBeVisible();
});

test('clearing the card asks first', async ({ page }) => {
  await openWithCard(page);
  await page.getByRole('button', { name: 'Clear card' }).click();
  await expect(page.getByText('Clear all five tyres?')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Front left' })).toBeVisible();

  await page.getByRole('button', { name: 'Clear card' }).click();
  await page.getByRole('button', { name: 'Clear card' }).click();
  await expect(page.getByText('No tyres on this card yet.')).toBeVisible();
});

test('Pidgin changes the words, keeps the units and is remembered', async ({ page }) => {
  await openWithCard(page);
  await page.getByRole('button', { name: 'Pidgin' }).click();
  await expect(page.getByRole('heading', { name: 'Motor card' })).toBeVisible();
  await expect(page.getByText('e don pass the line with 3 years 6 months')).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('lang', 'pcm');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Motor card' })).toBeVisible();
});

test('a browser that refuses storage still gets a working card', async ({ page }) => {
  await openWithCard(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Refused', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: 'Remove: Front left' }).click();
  await expect(page.getByRole('link', { name: 'Card (1/5)' })).toBeVisible();
  await expect(
    page.getByText("This browser won't keep the card after you close the tab."),
  ).toBeVisible();
});

test('without a share sheet the card downloads as a 1080 by 1350 picture', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  });
  await openWithCard(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share card' }).click();
  const picture = await (await download).path();
  expect(await sharp(await readFile(picture)).metadata()).toMatchObject({
    format: 'png',
    width: 1080,
    height: 1350,
  });
});

test('the card works with no connection after one visit', async ({ page, context }) => {
  await openWithCard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state))
    .toBe('activated');

  await context.setOffline(true);
  await page.goto('/card?from=home');
  await expect(page.getByText('Oldest: front left, 7 years 6 months.')).toBeVisible();
  await page.goto('/method');
  await expect(page.getByRole('heading', { name: 'How the age is worked out' })).toBeVisible();
});
