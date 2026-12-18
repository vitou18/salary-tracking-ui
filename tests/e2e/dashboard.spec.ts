import { expect, test, type Page } from '@playwright/test';

/**
 * M7.2: the numbers on screen are the API's numbers for the demo month, and an item saved
 * from Add spending appears on the dashboard (moved from 6.2).
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

interface Block {
  currency: string;
  income: string | null;
  spent: string;
  remaining: string | null;
  safePerDay: string | null;
  byCategory: { name: string; amount: string }[];
}

async function logIn(page: Page) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Salary Tracking' })).toBeVisible();
}

/** The dashboard as the API answers it, asked from the page (same session). */
async function apiBlock(page: Page): Promise<Block> {
  return page.evaluate(async () => {
    const res = await fetch('/api/v1/dashboard');
    const body = (await res.json()) as { data: { currencies: Block[] } };
    return body.data.currencies.find((c) => c.currency === 'USD')!;
  });
}

const usd = (amount: string) =>
  `$${Number(amount.split('.')[0]).toLocaleString('en-US')}.${(amount.split('.')[1] ?? '').padEnd(2, '0')}`;

test("the numbers on screen are the API's numbers for the month", async ({ page }) => {
  await logIn(page);
  const block = await apiBlock(page);

  const card = page.locator('section', { hasText: 'Remaining this month' });
  await expect(card).toContainText(usd(block.remaining!));
  await expect(card).toContainText(`Income${usd(block.income!)}`);
  await expect(card).toContainText(`Spent${usd(block.spent)}`);
  await expect(card).toContainText(`Safe per day${usd(block.safePerDay!)}`);

  const where = page.locator('section', { hasText: 'Where your money goes' });
  const rows = where.getByRole('listitem');
  await expect(rows).toHaveCount(block.byCategory.length);
  for (const [i, c] of block.byCategory.entries())
    await expect(rows.nth(i)).toContainText(`${c.name}${usd(c.amount)}`);
});

test('an item saved from Add spending appears on the dashboard', async ({ page }) => {
  await logIn(page);
  const before = await apiBlock(page);

  await page.getByRole('link', { name: 'Add spending' }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add spending' });
  await dialog.getByRole('textbox', { name: 'Amount' }).fill('7.80');
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Iced latte');
  await dialog.getByText('Food', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Save spending' }).click();
  await expect(page.getByRole('status')).toHaveText('Spending saved.');

  // In "Today", and in every figure, without a reload.
  const today = page.locator('section', { hasText: 'Today' });
  await expect(today.getByRole('link', { name: /Iced latte.*-\$7\.80/ })).toBeVisible();
  const spent = (Number(before.spent) + 7.8).toFixed(2);
  const remaining = (Number(before.remaining) - 7.8).toFixed(2);
  const card = page.locator('section', { hasText: 'Remaining this month' });
  await expect(card).toContainText(usd(remaining));
  await expect(card).toContainText(`Spent${usd(spent)}`);
  await expect(
    page.locator('section', { hasText: 'Where your money goes' }).getByRole('listitem').first(),
  ).toContainText(`Food${usd((Number(before.byCategory[0]!.amount) + 7.8).toFixed(2))}`);

  // And it stays after a reload.
  await page.reload();
  await expect(today.getByRole('link', { name: /Iced latte/ })).toBeVisible();
});
