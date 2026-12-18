import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

/**
 * M11 accessibility pass, in a real browser: axe on every screen with colour contrast on
 * (jsdom cannot measure it), in light and dark mode and in Khmer; and the keyboard paths a
 * mouse-free user needs (skip link, pop-ups open with Enter, close with Esc, focus comes back).
 */
const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

async function logIn(page: Page) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Salary Tracking' })).toBeVisible();
}

async function patchMe(page: Page, body: object) {
  await page.evaluate(
    (b) =>
      fetch('/api/v1/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'salary-tracking' },
        body: JSON.stringify(b),
      }),
    body,
  );
}

/** Runs axe (WCAG 2.1 A and AA rules) and returns one line per problem. */
async function axe(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const run = (window as unknown as { axe: { run: (...a: unknown[]) => Promise<AxeResult> } }).axe
      .run;
    type AxeResult = {
      violations: { id: string; nodes: { target: string[]; failureSummary: string }[] }[];
    };
    const result = await run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return result.violations.flatMap((v) =>
      v.nodes.map((n) => `${v.id} ${n.target.join(' ')}: ${n.failureSummary.split('\n')[1]}`),
    );
  });
}

/** Focus is on the open pop-up or inside it (Headless UI focuses the pop-up itself). */
const focusInDialog = (page: Page) =>
  page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));

/** Each signed-in screen and what shows when its data is in. */
const SCREENS: [path: string, ready: (p: Page) => ReturnType<Page['getByText']>][] = [
  ['/', (p) => p.locator('main svg').first()],
  ['/reports', (p) => p.locator('main').getByRole('table').first()],
  ['/settings', (p) => p.getByRole('switch').first()],
  ['/settings/profile', (p) => p.getByRole('textbox').first()],
  ['/settings/income', (p) => p.getByRole('textbox').first()],
  ['/settings/categories', (p) => p.locator('main').getByRole('listitem').first()],
  ['/settings/alerts', (p) => p.getByRole('switch').first()],
  ['/settings/password', (p) => p.getByRole('textbox').first()],
  ['/settings/devices', (p) => p.locator('main').getByRole('listitem').first()],
  ['/?add=spending', (p) => p.getByRole('dialog').getByRole('textbox').first()],
];

test('signed-out screens pass axe, contrast included', async ({ page }) => {
  for (const path of ['/login', '/register', '/forgot-password']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await axe(page), path).toEqual([]);
  }
});

for (const mode of ['light', 'dark', 'khmer'] as const) {
  test(`every signed-in screen passes axe (${mode})`, async ({ page }) => {
    test.slow();
    await logIn(page);
    if (mode === 'dark') await patchMe(page, { darkMode: true });
    if (mode === 'khmer') await patchMe(page, { language: 'km' });
    for (const [path, ready] of SCREENS) {
      await page.goto(path);
      await expect(ready(page)).toBeVisible();
      if (mode === 'dark') await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      if (mode === 'khmer') await expect(page.locator('html')).toHaveAttribute('lang', 'km');
      await page.waitForTimeout(300); // let transitions finish: axe reads computed colours
      expect(await axe(page), `${path} (${mode})`).toEqual([]);
    }
  });
}

test('the skip link is the first stop and moves focus to the page', async ({ page }) => {
  await logIn(page);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('pop-ups open from the keyboard, close with Esc and give focus back', async ({ page }) => {
  await logIn(page);

  // Add spending: the visible button (top bar on desktop, round + on phones).
  const add = page.getByRole('link', { name: 'Add spending' }).filter({ visible: true });
  await add.focus();
  await page.keyboard.press('Enter');
  // The dialog element itself has no box (its panel does): check what is in it.
  const dialog = page.getByRole('dialog', { name: 'Add spending' });
  await expect(dialog.getByRole('heading', { name: 'Add spending' })).toBeVisible();
  await expect.poll(() => focusInDialog(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(add).toBeFocused();

  // A settings choice: Currency.
  await page.goto('/settings');
  const currency = page.getByRole('button', { name: /^Currency/ });
  await currency.focus();
  await page.keyboard.press('Enter');
  const picker = page.getByRole('dialog', { name: 'Currency' });
  await expect(picker.getByRole('radio').first()).toBeVisible();
  await expect.poll(() => focusInDialog(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(picker).toHaveCount(0);
  await expect(currency).toBeFocused();
});

test('every control on the Settings page is reachable with Tab, with a visible focus ring', async ({
  page,
}) => {
  await logIn(page);
  await page.goto('/settings');
  await expect(page.getByRole('switch')).toBeVisible();
  const wanted = [
    'Edit profile',
    'Salary & income',
    'Categories',
    'Spending alerts',
    'Currency',
    'Language',
    'Dark mode',
    'Change password',
    'Signed-in devices',
    'Log out',
  ];
  const reached = new Set<string>();
  for (let i = 0; i < 40 && reached.size < wanted.length; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const style = getComputedStyle(el);
      const ring = style.boxShadow !== 'none' || style.outlineStyle !== 'none';
      return { name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim(), ring };
    });
    if (!info) continue;
    const hit = wanted.find((w) => info.name.startsWith(w));
    if (hit) {
      expect(info.ring, `${hit} shows a focus ring`).toBe(true);
      reached.add(hit);
    }
  }
  expect([...reached].sort()).toEqual([...wanted].sort());
});
