import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { getDb, seedOverrideMonth } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { addMonths, currentMonth, formatMonth } from '@/lib/month';
import { renderApp } from '@/test/renderApp';

const id = meFixture.id;
const thisMonth = currentMonth(meFixture.timezone);
const nextMonth = seedOverrideMonth();
const name = (m: string) => formatMonth(m as typeof thisMonth, 'en');

async function openPage() {
  const user = userEvent.setup();
  renderApp('/settings/income', { signedIn: true });
  const amount = await screen.findByRole('textbox', { name: 'Default monthly income' });
  return { user, amount };
}

async function showMonths(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: 'Set by month' }));
  return screen.findByRole('button', { name: new RegExp(name(nextMonth)) });
}

describe('Settings › Salary & income', () => {
  it('shows only the selected currency and keeps the other one on save', async () => {
    getDb().income[id]!.defaults.push({ currency: 'KHR', amount: '1500000' });
    const { user, amount } = await openPage();

    expect(amount).toHaveValue('350.00');
    expect(screen.queryByText(/1,500,000|៛/)).not.toBeInTheDocument();

    await user.clear(amount);
    await user.type(amount, '1,200.5');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Payday' }), '25');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(getDb().income[id]).toMatchObject({
      payday: 25,
      defaults: [
        { currency: 'KHR', amount: '1500000' },
        { currency: 'USD', amount: '1200.50' },
      ],
    });
  });

  it('an empty amount removes only this currency', async () => {
    getDb().income[id]!.defaults.push({ currency: 'KHR', amount: '1500000' });
    const { user, amount } = await openPage();
    await user.clear(amount);
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    await screen.findByText('Saved');
    expect(getDb().income[id]!.defaults).toEqual([{ currency: 'KHR', amount: '1500000' }]);
  });

  it('rejects amounts with too many decimals instead of rounding', async () => {
    const { user, amount } = await openPage();
    await user.clear(amount);
    await user.type(amount, '350.505');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByText('Enter an amount like 350 or 350.50')).toBeInTheDocument();
    expect(getDb().income[id]!.defaults).toEqual([{ currency: 'USD', amount: '350.00' }]);
  });

  it('riel users see riel and must use whole riel', async () => {
    getDb().users[0]!.me.defaultCurrency = 'KHR';
    const { user, amount } = await openPage();
    expect(amount).toHaveValue('');
    expect(screen.getByText('Amounts are in KHR, your selected currency.')).toBeInTheDocument();
    await user.type(amount, '1500000.5');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByText('Enter whole riel, like 1500000')).toBeInTheDocument();
  });

  it('"Set by month" lists this month and the custom months', async () => {
    const { user } = await openPage();
    const custom = await showMonths(user);
    const current = screen.getByRole('button', { name: new RegExp(name(thisMonth)) });

    expect(current).toHaveTextContent('This month');
    expect(current).toHaveTextContent('Uses default');
    expect(current).toHaveTextContent('$350.00');
    expect(custom).toHaveTextContent('Custom · includes bonus');
    expect(custom).toHaveTextContent('$420.00');
  });

  it('adds income for a chosen month, keeping the other currency', async () => {
    const later = addMonths(thisMonth, 2);
    getDb().monthly[id]!.push({
      month: later,
      amounts: [{ currency: 'KHR', amount: '2000000', note: null }],
    });
    const { user } = await openPage();
    await showMonths(user);

    await user.click(screen.getByRole('button', { name: 'Set income for a month' }));
    const dialog = await screen.findByRole('dialog', { name: 'Income for a month' });
    await user.click(within(dialog).getByRole('button', { name: 'Next month' }));
    await user.click(within(dialog).getByRole('button', { name: 'Next month' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Amount' }), '500');
    await user.type(within(dialog).getByRole('textbox', { name: 'Note (optional)' }), 'raise');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    const row = await screen.findByRole('button', { name: new RegExp(name(later)) });
    expect(row).toHaveTextContent('Custom · raise');
    expect(row).toHaveTextContent('$500.00');
    expect(getDb().monthly[id]!.find((m) => m.month === later)?.amounts).toEqual([
      { currency: 'KHR', amount: '2000000', note: null },
      { currency: 'USD', amount: '500.00', note: 'raise' },
    ]);
  });

  it('"Use default again" deletes a month this currency alone had set', async () => {
    const { user } = await openPage();
    await user.click(await showMonths(user));
    const dialog = await screen.findByRole('dialog', { name: name(nextMonth) });
    expect(within(dialog).getByRole('textbox', { name: 'Amount' })).toHaveValue('420.00');

    await user.click(within(dialog).getByRole('button', { name: 'Use default again' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: new RegExp(name(nextMonth)) }),
      ).not.toBeInTheDocument(),
    );
    expect(getDb().monthly[id]!.some((m) => m.month === nextMonth)).toBe(false);
  });

  it('"Use default again" keeps the other currency\'s override', async () => {
    getDb()
      .monthly[id]!.find((m) => m.month === nextMonth)!
      .amounts.push({ currency: 'KHR', amount: '1700000', note: null });
    const { user } = await openPage();
    await user.click(await showMonths(user));
    const dialog = await screen.findByRole('dialog', { name: name(nextMonth) });
    await user.click(within(dialog).getByRole('button', { name: 'Use default again' }));

    await waitFor(() =>
      expect(getDb().monthly[id]!.find((m) => m.month === nextMonth)?.amounts).toEqual([
        { currency: 'KHR', amount: '1700000', note: null },
      ]),
    );
  });

  it('a month needs an amount', async () => {
    const { user } = await openPage();
    await showMonths(user);
    await user.click(screen.getByRole('button', { name: 'Set income for a month' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByText('Enter an amount')).toBeInTheDocument();
  });
});
