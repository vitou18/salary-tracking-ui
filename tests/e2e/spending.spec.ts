import { expect, test, type Page } from '@playwright/test';

/**
 * M6.2: validation messages; a saved item shows up in this month's figures. Until the
 * dashboard (M7) and report (M8) exist, Settings › Categories is the screen that shows this
 * month's spending per category; 7.2 and 8.2 check the item on those screens.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

async function logIn(page: Page, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

const foodRow = (page: Page) =>
  page.getByRole('button', { name: 'Edit Food' }).locator('xpath=ancestor::li');

async function openAdd(page: Page) {
  // The round + on phones, the top-bar button on desktop: both are "Add spending".
  await page.getByRole('link', { name: 'Add spending' }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add spending' });
  await expect(dialog.getByRole('radio', { name: /Food/ })).toBeAttached();
  return dialog;
}

test('validation messages', async ({ page }) => {
  await logIn(page, '/');
  const dialog = await openAdd(page);
  const save = dialog.getByRole('button', { name: 'Save spending' });

  await save.click();
  await expect(dialog.getByText('Enter an amount', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Enter a name')).toBeVisible();
  await expect(dialog.getByText('Pick a category')).toBeVisible();

  await dialog.getByRole('textbox', { name: 'Amount' }).fill('12.505');
  await save.click();
  await expect(dialog.getByText('Enter an amount like 350 or 350.50')).toBeVisible();

  await dialog.getByRole('textbox', { name: 'Amount' }).fill('0');
  await save.click();
  await expect(dialog.getByText('Enter an amount more than zero')).toBeVisible();

  await dialog.getByText('៛ KHR').click();
  await dialog.getByRole('textbox', { name: 'Amount' }).fill('1500.50');
  await save.click();
  await expect(dialog.getByText('Enter whole riel, like 1500000')).toBeVisible();

  // Nothing was sent: the pop-up is still open.
  await expect(save).toBeVisible();
});

test('a saved item counts in this month, and can be edited and deleted', async ({ page }) => {
  await logIn(page, '/settings/categories');
  await expect(foodRow(page)).toContainText('$86.20 of $100.00 budget');

  const dialog = await openAdd(page);
  await dialog.getByRole('textbox', { name: 'Amount' }).fill('12.50');
  await expect(dialog).toContainText(/Today after this: \$31\.75 of \$[\d.]+ limit/);
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Iced coffee');
  await dialog.getByText('Food', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Save spending' }).click();
  await expect(page.getByRole('status')).toHaveText('Spending saved.');

  // Food now holds it: $86.20 + $12.50, still under budget; and it survives a reload.
  await expect(foodRow(page)).toContainText('$98.70 of $100.00 budget');
  await page.reload();
  await expect(foodRow(page)).toContainText('$98.70 of $100.00 budget');

  // Edit it: at $20, Food goes over its $100 budget.
  // Its id, from the API as the page would ask for it.
  const id = await page.evaluate(async () => {
    const res = await fetch('/api/v1/expenses?q=Iced%20coffee');
    const body = (await res.json()) as { data: { id: string }[] };
    return body.data[0]!.id;
  });
  await page.goto(`/settings/categories?expense=${id}`);
  const edit = page.getByRole('dialog', { name: 'Edit spending' });
  await edit.getByRole('textbox', { name: 'Amount' }).fill('20');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toHaveText('Changes saved.');
  await expect(foodRow(page)).toContainText('$106.20 of $100.00 budget · over');

  // Delete it: back to where Food started.
  await page.goto(`/settings/categories?expense=${id}`);
  await edit.getByRole('button', { name: 'Delete' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete this spending?' });
  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('status')).toHaveText('Spending deleted.');
  await expect(foodRow(page)).toContainText('$86.20 of $100.00 budget');
});
