import { expect, test, type Page } from '@playwright/test';

/**
 * M10.2: language, currency and dark mode chosen on the Settings list page are kept on the
 * profile (PATCH /me), so a reload, which restores the session with GET /me, keeps them.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };
const KM_MONTH = /^(មករា|កុម្ភៈ|មីនា|មេសា|ឧសភា|មិថុនា|កក្កដា|សីហា|កញ្ញា|តុលា|វិច្ឆិកា|ធ្នូ) \d{4}$/;

async function logIn(page: Page) {
  await page.goto('/login?next=%2Fsettings');
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
}

/**
 * Opens a choice row, picks an option, and waits until it is saved: no pop-up is open (any
 * pop-up: its title changes language when the language does) and the row shows `shown`.
 */
async function choose(page: Page, row: RegExp, dialogName: string, option: string, shown: RegExp) {
  await page.getByRole('button', { name: row }).click();
  await page.getByRole('dialog', { name: dialogName }).getByRole('radio', { name: option }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: shown })).toBeVisible();
}

test('Khmer is kept after a reload, and English comes back the same way', async ({ page }) => {
  await logIn(page);
  await choose(page, /^Language/, 'Language', 'ខ្មែរ', /^ភាសា\s*ខ្មែរ$/);
  await expect(page.getByRole('heading', { level: 1, name: 'ការកំណត់' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'ការកំណត់' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');

  // Other screens follow, dates included. The month switcher's own label is read: the chart
  // also holds 31 hidden day labels with month names.
  await page.goto('/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'របាយការណ៍ប្រចាំខែ' })).toBeVisible();
  await expect(page.locator('main p[aria-live="polite"]').first()).toHaveText(KM_MONTH);

  await page.goto('/settings');
  await choose(page, /^ភាសា/, 'ភាសា', 'English', /^Language\s*English$/);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('the currency is kept after a reload, and every screen shows only it', async ({ page }) => {
  await logIn(page);
  await expect(page.getByRole('button', { name: /^Currency\s*USD \$$/ })).toBeVisible();
  await choose(page, /^Currency/, 'Currency', 'KHR ៛', /^Currency\s*KHR ៛$/);

  await page.reload();
  await expect(page.getByRole('button', { name: /^Currency\s*KHR ៛$/ })).toBeVisible();

  // The demo has no riel yet: the dashboard says so in riel and shows no dollar figure.
  await page.goto('/');
  await expect(page.locator('main')).toContainText(/KHR|៛/);
  await expect(page.locator('main')).not.toContainText('$');
});

test('dark mode is kept after a reload', async ({ page }) => {
  await logIn(page);
  const sw = page.getByRole('switch', { name: 'Dark mode' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.getByRole('switch', { name: 'Dark mode' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});
