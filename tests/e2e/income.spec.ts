import { expect, test, type Page } from '@playwright/test';
import { addMonths, currentMonth, formatMonth } from '../../src/lib/month';

/**
 * M4.2: saving the default; overriding a month; deleting the override. Every step reloads
 * the page, so what is checked is what the (mock) API stored, not what the form remembers.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };
const later = addMonths(currentMonth('Asia/Phnom_Penh'), 2);
const laterName = formatMonth(later, 'en');

async function openIncome(page: Page) {
  await page.goto('/login?next=%2Fsettings%2Fincome');
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/settings\/income$/);
}

const amountField = (page: Page) => page.getByRole('textbox', { name: 'Default monthly income' });

test('saving the default income and payday', async ({ page }) => {
  await openIncome(page);
  await expect(amountField(page)).toHaveValue('350.00');

  await amountField(page).fill('400');
  await page.getByRole('combobox', { name: 'Payday' }).selectOption('25');
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved');

  await page.reload();
  await expect(amountField(page)).toHaveValue('400.00');
  await expect(page.getByRole('combobox', { name: 'Payday' })).toHaveValue('25');
});

test('overriding a month, then deleting the override', async ({ page }) => {
  await openIncome(page);
  // Click the visible segment, as a person would (the radio under it is screen-reader only).
  await page.getByText('Set by month', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Set by month' })).toBeChecked();
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved');

  // Override a month two months ahead.
  await page.getByRole('button', { name: 'Set income for a month' }).click();
  const add = page.getByRole('dialog', { name: 'Income for a month' });
  await add.getByRole('button', { name: 'Next month' }).click();
  await add.getByRole('button', { name: 'Next month' }).click();
  await add.getByRole('textbox', { name: 'Amount' }).fill('500');
  await add.getByRole('textbox', { name: 'Note (optional)' }).fill('raise');
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add).toBeHidden();

  await page.reload();
  const row = page.getByRole('button', { name: new RegExp(laterName) });
  await expect(row).toContainText('Custom · raise');
  await expect(row).toContainText('$500.00');

  // Delete it: the month goes back to the default and drops off the list.
  await row.click();
  const edit = page.getByRole('dialog', { name: laterName });
  await expect(edit.getByRole('textbox', { name: 'Amount' })).toHaveValue('500.00');
  await edit.getByRole('button', { name: 'Use default again' }).click();
  await expect(edit).toBeHidden();
  await expect(row).toBeHidden();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Set income for a month' })).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(laterName) })).toBeHidden();
});
