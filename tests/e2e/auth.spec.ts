import { expect, test, type Page } from '@playwright/test';

/**
 * M2.2: register → log in → log out; wrong password; expired session goes back to Log in.
 * Each test gets a fresh browser context, so the mock API starts from its seed every time.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

async function logIn(page: Page, email: string, password: string) {
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

async function logOut(page: Page) {
  await page.goto('/settings/profile');
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test('register, log out, log in again', async ({ page }) => {
  const email = `dara.${Date.now()}@example.com`;
  const password = 'a long enough password';

  await page.goto('/register');
  await page.getByRole('textbox', { name: 'Full name' }).fill('Dara Sok');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('textbox', { name: 'Monthly income' }).fill('350');
  await page.getByRole('button', { name: 'Create account' }).click();

  // Signed in straight away: no email step (decided 2026-12-14).
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Salary Tracking' })).toBeVisible();

  await logOut(page);
  // Signed out for real: the app sends us back to Log in.
  await page.goto('/reports');
  await expect(page).toHaveURL(/\/login\?next=%2Freports$/);

  await logIn(page, email, password);
  await expect(page).toHaveURL(/\/reports$/);
  await expect(page.getByRole('heading', { name: 'Monthly report' })).toBeVisible();
});

test('a wrong password shows the API message and stays on Log in', async ({ page }) => {
  await page.goto('/login');
  await logIn(page, DEMO.email, 'not the password at all');
  await expect(page.getByRole('alert')).toHaveText('That email or password is not right.');
  await expect(page).toHaveURL(/\/login$/);
});

test('an expired session goes back to Log in, then returns', async ({ page }) => {
  await page.goto('/login?next=%2Fsettings%2Fprofile');
  await logIn(page, DEMO.email, DEMO.password);
  await expect(page.getByText('This device')).toBeVisible();

  await page.evaluate(() => window.__mockApi?.expireSession());
  // The next call that needs the session gets 401 SESSION_EXPIRED.
  const iphone = page.getByRole('listitem').filter({ hasText: 'Safari on iOS' });
  await iphone.getByRole('button', { name: 'Sign out' }).click();

  await expect(page).toHaveURL(/\/login\?expired=1&next=%2Fsettings%2Fprofile$/);
  await expect(page.getByText('Your session has ended. Log in again to carry on.')).toBeVisible();

  await logIn(page, DEMO.email, DEMO.password);
  await expect(page).toHaveURL(/\/settings\/profile$/);
});

test('a reload keeps the user signed in (GET /me on start)', async ({ page }) => {
  await page.goto('/login');
  await logIn(page, DEMO.email, DEMO.password);
  await expect(page.getByRole('heading', { level: 1, name: 'Salary Tracking' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Salary Tracking' })).toBeVisible();
});
