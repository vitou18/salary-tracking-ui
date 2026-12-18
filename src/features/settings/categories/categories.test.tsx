import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';

const id = meFixture.id;
const stored = (name: string) => getDb().categories[id]!.find((c) => c.name === name);

async function openPage() {
  const user = userEvent.setup();
  renderApp('/settings/categories', { signedIn: true });
  await screen.findByRole('button', { name: 'Edit Food' });
  return { user };
}

/** The row for one category: its <li>. */
const row = (name: string) =>
  screen.getByRole('button', { name: `Edit ${name}` }).closest('li') as HTMLElement;

describe('Settings › Categories', () => {
  it("lists active categories with this month's spending against budget", async () => {
    await openPage();
    expect(row('Food')).toHaveTextContent('$86.20 of $100.00 budget');
    expect(row('Transport')).toHaveTextContent('$42.00 of $40.00 budget · over');
    expect(row('Utilities')).toHaveTextContent('$35.00 · no budget');
    expect(row('Housing')).toHaveTextContent('$0.00 · no budget');
    // Archived ones stay out of the list; riel spending is not shown to a dollar user.
    expect(screen.queryByRole('button', { name: 'Edit Shopping' })).not.toBeInTheDocument();
    expect(screen.queryByText(/៛/)).not.toBeInTheDocument();
  });

  it('a riel user sees riel spending, and a dollar budget only by name', async () => {
    getDb().users[0]!.me.defaultCurrency = 'KHR';
    await openPage();
    expect(row('Food')).toHaveTextContent('៛20,000 · budget in USD');
    expect(row('Transport')).toHaveTextContent('៛0 · budget in USD');
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });

  it('adds a category with a colour and budget', async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog', { name: 'New category' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Name' }), '  Groceries ');
    await user.click(within(dialog).getByRole('radio', { name: 'Teal' }));
    await user.type(within(dialog).getByRole('textbox', { name: /Monthly budget/ }), '25');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(row('Groceries')).toHaveTextContent('$0.00 of $25.00 budget'));
    expect(stored('Groceries')).toMatchObject({
      color: '#14b8a6',
      budget: { currency: 'USD', amount: '25.00' },
      sortOrder: 8,
    });
  });

  it('checks the form before sending', async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox', { name: /Monthly budget/ }), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByText('Enter a name')).toBeInTheDocument();
    expect(
      within(dialog).getByText('A budget must be more than zero. Leave it empty for no budget.'),
    ).toBeInTheDocument();
  });

  it('a duplicate name shows the conflict on the field', async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox', { name: 'Name' }), 'food');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(
      await within(dialog).findByText('You already have a category called food.'),
    ).toBeInTheDocument();
  });

  it('a name held by an archived category offers to restore it instead', async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox', { name: 'Name' }), 'Shopping');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await user.click(await within(dialog).findByRole('button', { name: 'Restore Shopping' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Shopping restored.');
    await waitFor(() => expect(row('Shopping')).toHaveTextContent('$0.00 · no budget'));
    expect(stored('Shopping')!.archived).toBe(false);
  });

  it('edits name and colour, and clears the budget with an empty amount', async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Edit Food' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit category' });
    expect(within(dialog).getByRole('radio', { name: 'Red' })).toBeChecked();
    const name = within(dialog).getByRole('textbox', { name: 'Name' });
    await user.clear(name);
    await user.type(name, 'Food & drinks');
    await user.click(within(dialog).getByRole('radio', { name: 'Teal' }));
    await user.clear(within(dialog).getByRole('textbox', { name: /Monthly budget/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(row('Food & drinks')).toHaveTextContent('$86.20 · no budget'));
    expect(stored('Food & drinks')).toMatchObject({ color: '#14b8a6', budget: null });
  });

  it('keeps a budget set in the other currency when the field is left empty', async () => {
    stored('Housing')!.budget = { currency: 'KHR', amount: '400000' };
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Edit Housing' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(
        "This category's budget is set in KHR. Saving an amount here replaces it.",
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('radio', { name: 'Cyan' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(stored('Housing')!.color).toBe('#06b6d4'));
    expect(stored('Housing')!.budget).toEqual({ currency: 'KHR', amount: '400000' });
  });

  it('deletes a category nobody used', async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Delete Housing' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Housing?' });
    expect(dialog).toHaveTextContent('This cannot be undone.');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Housing deleted.');
    expect(screen.queryByRole('button', { name: 'Edit Housing' })).not.toBeInTheDocument();
    expect(stored('Housing')).toBeUndefined();
  });

  it('archives a used category, then restores it from the archived list', async () => {
    const { user } = await openPage();
    await user.click(screen.getByRole('button', { name: 'Delete Transport' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Transport?' });
    expect(dialog).toHaveTextContent(
      'Transport is used by 2 items. It will be archived and kept out of your list, and your past reports will not change.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Archive' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Transport archived. Past reports still show it.',
    );
    expect(stored('Transport')!.archived).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Show archived (2)' }));
    await user.click(screen.getByRole('button', { name: 'Restore Transport' }));
    expect(await screen.findByText('Transport restored.')).toBeInTheDocument();
    await waitFor(() => expect(row('Transport')).toHaveTextContent('$42.00 of $40.00 budget'));
  });
});
