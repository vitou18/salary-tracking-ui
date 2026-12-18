import { expect, test, type Page } from '@playwright/test';

/**
 * M9.2: each switch in Settings › Spending alerts, turned off and on again, takes its banner
 * off the dashboard and puts it back. The demo month starts with two banners: today is over
 * the daily limit, and Transport is over its budget; spending is under 80 % of income.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

const DAILY = "You're spending too much today";
const CATEGORY = 'Transport is over budget';
const threshold = (pct: number) => `You've used ${pct}% of this month's income`;

async function logIn(page: Page) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Salary Tracking' })).toBeVisible();
}

const banner = (page: Page, title: string) => page.getByRole('alert').filter({ hasText: title });

/** Opens Spending alerts, runs `change`, saves, and returns to the dashboard. */
async function saveAlerts(page: Page, change: () => Promise<void>) {
  await page.goto('/settings/alerts');
  await expect(page.getByText('Notify me when')).toBeVisible();
  await change();
  await page.getByRole('button', { name: 'Save alerts' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByText('Where your money goes')).toBeVisible();
}

const flip = (page: Page, name: string, to: boolean) => async () => {
  const sw = page.getByRole('switch', { name });
  await expect(sw).toHaveAttribute('aria-checked', String(!to));
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', String(to));
};

test('the dashboard starts with the daily and category banners only', async ({ page }) => {
  await logIn(page);
  await expect(banner(page, DAILY)).toBeVisible();
  await expect(banner(page, CATEGORY)).toBeVisible();
  await expect(banner(page, threshold(80))).toHaveCount(0);
});

for (const { name, title, other } of [
  { name: 'Today is over my daily limit', title: DAILY, other: CATEGORY },
  { name: 'A category goes over budget', title: CATEGORY, other: DAILY },
]) {
  test(`"${name}" off hides its banner, on brings it back`, async ({ page }) => {
    await logIn(page);

    await saveAlerts(page, flip(page, name, false));
    await expect(banner(page, title)).toHaveCount(0);
    await expect(banner(page, other)).toBeVisible();

    // Still off after a reload: the setting was saved, not just shown.
    await page.reload();
    await expect(page.getByText('Where your money goes')).toBeVisible();
    await expect(banner(page, title)).toHaveCount(0);

    await saveAlerts(page, flip(page, name, true));
    await expect(banner(page, title)).toBeVisible();
    await expect(banner(page, other)).toBeVisible();
  });
}

test('the monthly threshold banner follows the chosen percentage', async ({ page }) => {
  await logIn(page);

  await saveAlerts(page, () => page.getByRole('button', { name: '50%' }).click());
  await expect(banner(page, threshold(50))).toBeVisible();
  await expect(banner(page, DAILY)).toBeVisible();
  await expect(banner(page, CATEGORY)).toBeVisible();

  await saveAlerts(page, async () => {
    await expect(page.getByRole('button', { name: '50%', pressed: true })).toBeVisible();
    await page.getByRole('button', { name: '100%' }).click();
  });
  await expect(banner(page, threshold(50))).toHaveCount(0);
  await expect(banner(page, threshold(100))).toHaveCount(0);
});

test('with both switches off and the threshold out of reach, no banner shows', async ({ page }) => {
  await logIn(page);
  await saveAlerts(page, async () => {
    await flip(page, 'Today is over my daily limit', false)();
    await flip(page, 'A category goes over budget', false)();
  });
  await expect(page.getByRole('alert')).toHaveCount(0);
});
