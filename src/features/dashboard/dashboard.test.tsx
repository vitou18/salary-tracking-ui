import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { localDate } from '@/lib/date';
import { addMonths, formatMonth, type MonthKey } from '@/lib/month';
import { getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';
import { moneyMood } from './moneyMood';

const id = meFixture.id;
const today = localDate(meFixture.timezone);
const thisMonth = today.slice(0, 7) as MonthKey;
const [year, month, day] = today.split('-').map(Number) as [number, number, number];
const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
const cents = (n: number) => `$${(n / 100).toFixed(2)}`;

/** The demo month: $350 income, $182.20 spent, $19.25 of it today. */
const limit = Math.floor(35000 / daysInMonth);
const safePerDay = Math.floor((35000 - 18220) / (daysInMonth - day + 1));

async function open(path = '/') {
  const user = userEvent.setup();
  const app = renderApp(path, { signedIn: true });
  await screen.findByRole('heading', { level: 1, name: 'Salary Tracking' });
  await screen.findByText('Where your money goes');
  return { user, ...app };
}

describe('Dashboard', () => {
  it('shows the month in the selected currency, from the API', async () => {
    await open();
    expect(screen.getByText('Remaining this month').parentElement).toHaveTextContent(
      `Remaining this month$167.80`,
    );
    // Under the amount: income, spent with its share, safe per day.
    const figures = screen.getByText('Income').closest('dl')!;
    expect(figures).toHaveTextContent(
      `Income$350.00Spent$182.20 · 52%, 52% of incomeSafe per day${cents(safePerDay)}`,
    );
    // The face follows the month's pace, so what it shows depends on today's date.
    const expected = moneyMood({
      currency: 'USD',
      income: '350.00',
      remaining: '167.80',
      spentToday: '19.25',
      dailyLimit: cents(limit).slice(1),
      daysInMonth,
      daysRemaining: daysInMonth - day + 1,
    });
    expect(document.querySelector('svg[data-mood]')).toHaveAttribute('data-mood', expected);
    // Riel spending exists, but only dollars are shown.
    expect(screen.queryByText(/៛/)).not.toBeInTheDocument();
  });

  it('writes the alerts as sentences', async () => {
    await open();
    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent("You're spending too much today");
    if (day !== 1) expect(alerts[0]).toHaveTextContent(`$19.25 spent today — `);
    expect(alerts[0]).toHaveTextContent(`your daily limit of ${cents(limit)}.`);
    expect(alerts[1]).toHaveTextContent('Transport is over budget$42.00 of its $40.00 budget.');
  });

  it('"Where your money goes" gives each category its share', async () => {
    await open();
    const card = screen.getByText('Where your money goes').closest('section')!;
    const rows = within(card).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual([
      'Food$86.20 47%',
      'Transport$42.00 23%, over budget',
      'Utilities$35.00 19%',
      'Other$19.00 10%',
    ]);
    expect(within(card).getByRole('link', { name: 'Report' })).toHaveAttribute(
      'href',
      `/reports?month=${thisMonth}`,
    );
  });

  it("lists today's spending; a row opens it for editing", async () => {
    const { user } = await open();
    const card = screen.getByText('Today').closest('section')!;
    await user.click(within(card).getByRole('link', { name: /Lunch with team/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit spending' });
    expect(await within(dialog).findByRole('textbox', { name: 'Amount' })).toHaveValue('14.50');
  });

  it('draws the days against the limit, with the figures as a table', async () => {
    const { user } = await open();
    const chart = await screen.findByRole('img', {
      name: /^Spending each day of .*day(s)? over the daily limit\.$/,
    });
    expect(chart).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show as table' }));
    const table = screen.getByRole('table', { name: /Spending each day of/ });
    expect(within(table).getAllByRole('row')).toHaveLength(daysInMonth + 1);
  });

  it('another month: no "today", and its own figures', async () => {
    const last = addMonths(thisMonth, -1);
    const { user, router } = await open();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Month' }), last);
    expect(router.state.location.search).toBe(`?month=${last}`);
    expect(await screen.findByText(`Remaining in ${formatMonth(last, 'en')}`)).toBeInTheDocument();
    expect(screen.queryByText('Today')).not.toBeInTheDocument();
    expect(screen.queryByText("You're spending too much today")).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /New shoes/ })).toBeInTheDocument();
  });

  it('a riel user with riel spending but no riel income: no bar, a way to set it', async () => {
    getDb().users[0]!.me.defaultCurrency = 'KHR';
    renderApp('/', { signedIn: true });
    expect(await screen.findByText('Spent this month')).toBeInTheDocument();
    expect(screen.getByText('៛20,000', { selector: 'p' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar', { name: 'Share of income spent' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Set income' })).toHaveAttribute(
      'href',
      '/settings/income',
    );
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });

  it('nothing at all in the selected currency: an empty state, not an error', async () => {
    getDb().users[0]!.me.defaultCurrency = 'KHR';
    getDb().expenses[id] = getDb().expenses[id]!.filter((e) => e.currency !== 'KHR');
    renderApp('/', { signedIn: true });
    expect(
      await screen.findByText(`Nothing in KHR for ${formatMonth(thisMonth, 'en')} yet`),
    ).toBeInTheDocument();
    const empty = screen.getByText(/Set your income and log spending/).closest('section')!;
    expect(within(empty).getByRole('link', { name: 'Set income' })).toHaveAttribute(
      'href',
      '/settings/income',
    );
    expect(within(empty).getByRole('link', { name: 'Add spending' })).toHaveAttribute(
      'href',
      '/?add=spending',
    );
  });
});
