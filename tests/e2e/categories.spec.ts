import { expect, test, type Page } from '@playwright/test';

/**
 * M5.2: a duplicate name shows the API's conflict; a used category is archived, not lost, and
 * can come back. Whether old reports still name it is checked with the Reports screen (M8.2).
 * Each test reloads, so what is checked is what the (mock) API stored.
 */
const DEMO = { email: 'sok@example.com', password: 'correct horse battery staple' };

async function openCategories(page: Page) {
  await page.goto('/login?next=%2Fsettings%2Fcategories');
  await page.getByRole('textbox', { name: 'Email' }).fill(DEMO.email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('button', { name: 'Edit Food' })).toBeVisible();
}

async function addCategory(page: Page, name: string) {
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'New category' });
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
  await dialog.getByRole('button', { name: 'Save' }).click();
  return dialog;
}

test('a duplicate name shows the conflict, in any letter case', async ({ page }) => {
  await openCategories(page);
  const dialog = await addCategory(page, 'FOOD');
  await expect(dialog.getByText('You already have a category called FOOD.')).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );

  // Nothing was created.
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Edit / })).toHaveCount(6);
});

test('a used category is archived, keeps its name, and can be restored', async ({ page }) => {
  await openCategories(page);

  await page.getByRole('button', { name: 'Delete Transport' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete Transport?' });
  await expect(confirm).toContainText('Transport is used by 2 items. It will be archived');
  await confirm.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByRole('status')).toHaveText(
    'Transport archived. Past reports still show it.',
  );

  await page.reload();
  await expect(page.getByRole('button', { name: 'Edit Transport' })).toBeHidden();
  await page.getByRole('button', { name: 'Show archived (2)' }).click();
  await expect(page.getByRole('button', { name: 'Restore Transport' })).toBeVisible();

  // The archived category still holds its name: creating it again offers the restore.
  const dialog = await addCategory(page, 'transport');
  await dialog.getByRole('button', { name: 'Restore Transport' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('status')).toHaveText('Transport restored.');

  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Edit Transport' }).locator('xpath=ancestor::li'),
  ).toContainText('$42.00 of $40.00 budget · over');
});
