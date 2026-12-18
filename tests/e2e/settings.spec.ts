import { expect, test, type Page } from '@playwright/test';

/**
 * M10.2: language, currency and dark mode chosen on the Settings list page are kept on the
 * profile (PATCH /me), so a reload, which restores the session with GET /me, keeps them.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

async function logIn(page: Page) {
  await page.goto('/login?next=%2Fsettings');
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
}

async function choose(page: Page, row: RegExp, dialogName: string, option: string) {
  await page.getByRole('button', { name: row }).click();
  const dialog = page.getByRole('dialog', { name: dialogName });
  await dialog.getByRole('radio', { name: option }).click();
  await expect(dialog).toBeHidden();
}

test('Khmer is kept after a reload, and English comes back the same way', async ({ page }) => {
  await logIn(page);
  await choose(page, /^Language/, 'Language', 'ខ្មែរ');
  await expect(page.getByRole('heading', { level: 1, name: 'ការកំណត់' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'ការកំណត់' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');

  // Other screens follow, dates included (the app's own Khmer month names).
  await page.goto('/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'របាយការណ៍ប្រចាំខែ' })).toBeVisible();
  await expect(
    page.getByText(/ធ្នូ|មករា|កុម្ភៈ|មីនា|មេសា|ឧសភា|មិថុនា|កក្កដា|សីហា|កញ្ញា|តុលា|វិច្ឆិកា/).first(),
  ).toBeVisible();

  await page.goto('/settings');
  await choose(page, /^ភាសា/, 'ភាសា', 'English');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('the currency is kept after a reload, and every screen shows only it', async ({ page }) => {
  await logIn(page);
  await expect(page.getByRole('button', { name: /^Currency\s*USD \$/ })).toBeVisible();
  await choose(page, /^Currency/, 'Currency', 'KHR ៛');
  await expect(page.getByRole('button', { name: /^Currency\s*KHR ៛/ })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: /^Currency\s*KHR ៛/ })).toBeVisible();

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
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.getByRole('switch', { name: 'Dark mode' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});
