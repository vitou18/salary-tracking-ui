import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { localDate } from '@/lib/date';
import { formatMonth, addMonths, type MonthKey } from '@/lib/month';
import { getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';

const id = meFixture.id;
const tz = meFixture.timezone;
const today = localDate(tz);
const expenses = () => getDb().expenses[id]!;
const categoryId = (name: string) => getDb().categories[id]!.find((c) => c.name === name)!.id;

/** The demo's daily limit: $350 over this month's days, rounded down (dashboard.md §2). */
function dailyLimit() {
  const [y, m] = today.split('-').map(Number) as [number, number];
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return (Math.floor(35000 / days) / 100).toFixed(2);
}

async function openAdd(path = '/?add=spending') {
  const user = userEvent.setup();
  const app = renderApp(path, { signedIn: true });
  const dialog = await screen.findByRole('dialog', { name: 'Add spending' });
  await within(dialog).findByRole('radio', { name: /Food/ });
  return { user, dialog, ...app };
}

const field = (dialog: HTMLElement, name: string) => within(dialog).getByRole('textbox', { name });

describe('Add spending', () => {
  it('opens on any page and shows what is missing', async () => {
    const { user, dialog } = await openAdd('/settings/income?add=spending');
    await user.click(within(dialog).getByRole('button', { name: 'Save spending' }));
    expect(within(dialog).getByText('Enter an amount')).toBeInTheDocument();
    expect(within(dialog).getByText('Enter a name')).toBeInTheDocument();
    expect(within(dialog).getByText('Pick a category')).toBeInTheDocument();
  });

  it('refuses zero, riel with decimals and a future date', async () => {
    const { user, dialog } = await openAdd();
    await user.type(field(dialog, 'Amount'), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Save spending' }));
    expect(within(dialog).getByText('Enter an amount more than zero')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('radio', { name: '៛ KHR' }));
    await user.clear(field(dialog, 'Amount'));
    await user.type(field(dialog, 'Amount'), '1500.5');
    const date = within(dialog).getByLabelText('Date');
    await user.clear(date);
    await user.type(date, addMonths(today.slice(0, 7) as MonthKey, 1) + '-01');
    await user.click(within(dialog).getByRole('button', { name: 'Save spending' }));
    expect(within(dialog).getByText('Enter whole riel, like 1500000')).toBeInTheDocument();
    expect(within(dialog).getByText('The date cannot be in the future')).toBeInTheDocument();
  });

  it("saves today's spending and says so", async () => {
    const before = expenses().length;
    const { user, dialog, router } = await openAdd();
    await user.type(field(dialog, 'Amount'), '12.5');
    await user.type(field(dialog, 'Name'), 'Iced coffee');
    await user.click(within(dialog).getByRole('radio', { name: /Food/ }));
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Paid with' }), 'card');
    await user.type(field(dialog, 'Note (optional)'), 'near office');
    await user.click(within(dialog).getByRole('button', { name: 'Save spending' }));

    expect(await screen.findByText('Spending saved.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.search).toBe('');
    expect(expenses()).toHaveLength(before + 1);
    expect(expenses().at(-1)).toMatchObject({
      name: 'Iced coffee',
      currency: 'USD',
      amount: '12.50',
      categoryId: categoryId('Food'),
      paymentMethod: 'card',
      note: 'near office',
      localDate: today,
    });
  });

  it("the live hint adds this amount to today's spending, against the daily limit", async () => {
    const { user, dialog } = await openAdd();
    await user.type(field(dialog, 'Amount'), '12.50');
    // The demo already spent $4.75 + $14.50 today.
    expect(
      within(dialog).getByText(`Today after this: $31.75 of $${dailyLimit()} limit`),
    ).toBeInTheDocument();

    // Riel has no income, so no limit, and nothing spent in riel today.
    await user.click(within(dialog).getByRole('radio', { name: '៛ KHR' }));
    await user.clear(field(dialog, 'Amount'));
    await user.type(field(dialog, 'Amount'), '5000');
    expect(within(dialog).getByText('Today after this: ៛5,000')).toBeInTheDocument();
  });

  it('logs another currency and another day, at midday there', async () => {
    const { user, dialog } = await openAdd();
    const day = `${today.slice(0, 7)}-01`;
    await user.click(within(dialog).getByRole('radio', { name: '៛ KHR' }));
    await user.type(field(dialog, 'Amount'), '5,000');
    await user.type(field(dialog, 'Name'), 'Num pang');
    await user.click(within(dialog).getByRole('radio', { name: /Food/ }));
    const date = within(dialog).getByLabelText('Date');
    await user.clear(date);
    await user.type(date, day);
    await user.click(within(dialog).getByRole('button', { name: 'Save spending' }));

    await screen.findByText('Spending saved.');
    expect(expenses().at(-1)).toMatchObject({
      currency: 'KHR',
      amount: '5000',
      localDate: day,
      localTime: '12:00',
    });
  });

  it('"Repeat every month" also sets up a repeat from next month', async () => {
    const { user, dialog } = await openAdd();
    await user.type(field(dialog, 'Amount'), '300');
    await user.type(field(dialog, 'Name'), 'Rent');
    await user.click(within(dialog).getByRole('radio', { name: /Housing/ }));
    await user.click(within(dialog).getByRole('switch', { name: 'Repeat every month' }));
    const day = Math.min(Number(today.slice(8)), 28);
    expect(dialog).toHaveTextContent(
      `every month, from ${formatMonth(addMonths(today.slice(0, 7) as MonthKey, 1), 'en')}`,
    );
    await user.click(within(dialog).getByRole('button', { name: 'Save spending' }));

    await screen.findByText('Spending saved. It will repeat every month.');
    expect(getDb().recurring[id]).toEqual([
      expect.objectContaining({
        name: 'Rent',
        currency: 'USD',
        amount: '300.00',
        dayOfMonth: day,
        categoryId: categoryId('Housing'),
        active: true,
      }),
    ]);
  });
});

describe('Edit spending', () => {
  const find = (name: string) => expenses().find((e) => e.name === name)!;

  async function openEdit(name: string) {
    const user = userEvent.setup();
    renderApp(`/?expense=${find(name).id}`, { signedIn: true });
    const dialog = await screen.findByRole('dialog', { name: 'Edit spending' });
    await within(dialog).findByRole('button', { name: 'Save changes' });
    return { user, dialog };
  }

  it('opens the item filled in, and saves amount with its currency', async () => {
    const { user, dialog } = await openEdit('Groceries');
    expect(field(dialog, 'Amount')).toHaveValue('66.95');
    expect(within(dialog).getByRole('radio', { name: /Food/ })).toBeChecked();
    expect(within(dialog).queryByRole('switch')).not.toBeInTheDocument();

    await user.clear(field(dialog, 'Amount'));
    await user.type(field(dialog, 'Amount'), '60');
    await user.click(within(dialog).getByRole('radio', { name: /Other/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Changes saved.');
    expect(find('Groceries')).toMatchObject({
      amount: '60.00',
      currency: 'USD',
      categoryId: categoryId('Other'),
    });
  });

  it('moving the date keeps the clock time', async () => {
    const { user, dialog } = await openEdit('Haircut');
    const day = `${addMonths(today.slice(0, 7) as MonthKey, -1)}-20`;
    const date = within(dialog).getByLabelText('Date');
    await user.clear(date);
    await user.type(date, day);
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Changes saved.');
    expect(find('Haircut')).toMatchObject({ localDate: day, localTime: '12:00' });
  });

  it('an item in an archived category keeps it as the choice', async () => {
    const { dialog } = await openEdit('New shoes');
    expect(within(dialog).getByRole('radio', { name: /Shopping \(archived\)/ })).toBeChecked();
  });

  it('deletes after a confirm', async () => {
    const { user, dialog } = await openEdit('Haircut');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('dialog', { name: 'Delete this spending?' });
    expect(confirm).toHaveTextContent('Haircut, $19.00. This cannot be undone.');
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));

    await screen.findByText('Spending deleted.');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(expenses().some((e) => e.name === 'Haircut')).toBe(false);
  });

  it('an item that is gone says so', async () => {
    renderApp('/?expense=00000000-0000-4000-8000-000000000000', { signedIn: true });
    expect(await screen.findByText('This spending no longer exists.')).toBeInTheDocument();
  });
});
