import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

/**
 * M8.2: search, category filters whose totals agree with the report, the CSV export, an
 * archived category still named in last month's report (from 5.2), and an item saved from
 * Add spending appearing in the report (from 6.2). Figures are compared with the API's own
 * answer, asked from the page in the same session.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

interface Block {
  currency: string;
  spent: string;
  expenseCount: number;
  byCategory: { categoryId: string; name: string; amount: string; count: number }[];
}

async function openReports(page: Page, month?: string) {
  const next = encodeURIComponent(`/reports${month ? `?month=${month}` : ''}`);
  await page.goto(`/login?next=${next}`);
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Monthly report' })).toBeVisible();
  await expect(page.getByText('Daily spending')).toBeVisible();
}

/** GET /reports/monthly, the dollar block. */
async function apiReport(page: Page, month?: string): Promise<{ month: string; block: Block }> {
  return page.evaluate(async (m) => {
    const res = await fetch(`/api/v1/reports/monthly${m ? `?month=${m}` : ''}`);
    const body = (await res.json()) as { data: { month: string; currencies: Block[] } };
    return {
      month: body.data.month,
      block: body.data.currencies.find((c) => c.currency === 'USD')!,
    };
  }, month);
}

const usd = (amount: string) =>
  `$${Number(amount.split('.')[0]).toLocaleString('en-US')}.${(amount.split('.')[1] ?? '').padEnd(2, '0')}`;
const items = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

const listCard = (page: Page) => page.locator('section', { hasText: 'Spending list' });
const rows = (page: Page) => listCard(page).getByRole('link');
const byCategory = (page: Page) => page.locator('section', { hasText: 'By category' });

test('searching "coffee" lists only the coffee', async ({ page }) => {
  await openReports(page);
  await listCard(page).getByRole('searchbox', { name: 'Search spending by name' }).fill('coffee');
  await expect(page).toHaveURL(/q=coffee/);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Coffee and a croissant');
  await expect(listCard(page)).toContainText(items(1));

  // The same search survives a reload: it is in the address.
  await page.reload();
  await expect(rows(page)).toHaveCount(1);
  await expect(listCard(page).getByRole('searchbox')).toHaveValue('coffee');
});

test("each category filter's count and total agree with the report", async ({ page }) => {
  await openReports(page);
  const { block } = await apiReport(page);
  await expect(listCard(page)).toContainText(`${items(block.expenseCount)} · ${usd(block.spent)}`);

  for (const c of block.byCategory.filter((x) => Number(x.amount) > 0)) {
    await byCategory(page).getByRole('button', { name: c.name }).click();
    await expect(listCard(page)).toContainText(`${items(c.count)} · ${usd(c.amount)}`);
    await expect(rows(page)).toHaveCount(c.count);
    for (const row of await rows(page).all()) await expect(row).toContainText(`${c.name} · `);
    await expect(
      byCategory(page).getByRole('button', { name: c.name, pressed: true }),
    ).toBeVisible();
  }

  await listCard(page).getByRole('button', { name: 'All', exact: true }).click();
  await expect(rows(page)).toHaveCount(block.expenseCount);
});

test('Export downloads the rows on screen as a CSV', async ({ page }) => {
  await openReports(page);
  const { month, block } = await apiReport(page);
  const food = block.byCategory.find((c) => c.name === 'Food')!;
  await byCategory(page).getByRole('button', { name: 'Food' }).click();
  await expect(listCard(page)).toContainText(`${items(food.count)} · ${usd(food.amount)}`);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe(`salary-tracking-${month}.csv`);
  const bytes = await readFile((await download.path())!);
  // A byte-order mark first, so Excel reads it as UTF-8 (reports.md §5).
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = bytes.subarray(3).toString('utf8').split('\r\n');
  expect(lines[0]).toBe(
    'date,time,category,name,payment_method,note,amount_usd,amount_khr,recurring',
  );
  const data = lines.slice(1, -1);
  expect(lines.at(-1)).toBe('');
  expect(data).toHaveLength(food.count);
  for (const line of data) expect(line.split(',')[2]).toBe('Food');
  const total = data.reduce((n, line) => n + Math.round(Number(line.split(',')[6]) * 100), 0);
  expect((total / 100).toFixed(2)).toBe(food.amount);
});

test("an archived category still names its spending in last month's report", async ({ page }) => {
  await openReports(page);
  const archived = await page.evaluate(async () => {
    const res = await fetch('/api/v1/categories?includeArchived=true');
    const body = (await res.json()) as { data: { name: string; archived: boolean }[] };
    return body.data.filter((c) => c.archived).map((c) => c.name);
  });
  expect(archived).toContain('Shopping');

  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(page).toHaveURL(/month=\d{4}-\d{2}/);
  const month = new URL(page.url()).searchParams.get('month')!;
  const { block } = await apiReport(page, month);
  const shopping = block.byCategory.find((c) => c.name === 'Shopping')!;
  expect(shopping.amount).toBe('30.20');

  await expect(byCategory(page).getByRole('row', { name: /Shopping/ })).toContainText(
    `Shopping${usd(shopping.amount)}`,
  );
  await expect(rows(page).filter({ hasText: 'New shoes' })).toContainText('Shopping · ');
  // It cannot be chosen for new spending, but its spending can still be filtered.
  await listCard(page).getByRole('button', { name: 'Shopping' }).click();
  await expect(listCard(page)).toContainText(`${items(1)} · $30.20`);
});

test('an item saved from Add spending appears in the report', async ({ page }) => {
  await openReports(page);
  const { block: before } = await apiReport(page);
  const transport = before.byCategory.find((c) => c.name === 'Transport')!;

  await page.getByRole('link', { name: 'Add spending' }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add spending' });
  await dialog.getByRole('textbox', { name: 'Amount' }).fill('3.40');
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Bus to market');
  await dialog.getByText('Transport', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Save spending' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Spending saved.' })).toBeVisible();

  const spent = (Number(before.spent) + 3.4).toFixed(2);
  await expect(rows(page).first()).toContainText('Bus to market');
  await expect(listCard(page)).toContainText(`${items(before.expenseCount + 1)} · ${usd(spent)}`);
  await expect(
    page.locator('dl', { has: page.locator('dt', { hasText: /^Spent$/ }) }),
  ).toContainText(usd(spent));
  await expect(byCategory(page).getByRole('row', { name: /Transport/ })).toContainText(
    usd((Number(transport.amount) + 3.4).toFixed(2)),
  );

  await page.reload();
  await expect(rows(page).first()).toContainText('Bus to market');
});
