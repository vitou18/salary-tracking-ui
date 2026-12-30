import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';

/**
 * A category's uploaded icon shows wherever the category does, not only on the Categories page:
 * the dashboard, reports and spending rows name a category by id and colour only, so the icon
 * comes from the categories list (useCategoryIcons).
 */
const ICON = 'food-2026.png';
const SRC = `/uploads/${ICON}`;

function giveFoodAnIcon() {
  const food = getDb().categories[meFixture.id]!.find((c) => c.name === 'Food')!;
  food.icon = ICON;
}

const iconsIn = (el: HTMLElement) =>
  Array.from(el.querySelectorAll('img')).filter((img) => img.getAttribute('src') === SRC);

describe('category icons outside the Categories page', () => {
  it('Add spending shows the icon on the Food tile, the colour on the others', async () => {
    giveFoodAnIcon();
    renderApp('/?add=spending', { signedIn: true });
    const food = await screen.findByRole('radio', { name: /Food/ });
    const tile = food.closest('label')!;
    expect(await within(tile).findByRole('presentation')).toHaveAttribute('src', SRC);
    const transport = screen.getByRole('radio', { name: /Transport/ }).closest('label')!;
    expect(transport.querySelector('img')).toBeNull();
  });

  it('the dashboard shows it in "Where your money goes" and on Food spending rows', async () => {
    giveFoodAnIcon();
    renderApp('/', { signedIn: true });
    const where = (await screen.findByText('Where your money goes')).closest('section')!;
    await screen.findAllByRole('presentation');
    expect(iconsIn(where)).toHaveLength(1);
    expect(iconsIn(document.body).length).toBeGreaterThan(1); // the rows of Food items too
  });

  it('the report shows it in By category and on the Food filter chip', async () => {
    giveFoodAnIcon();
    renderApp('/reports', { signedIn: true });
    const chips = await screen.findByRole('group', { name: 'Filter by category' });
    const chip = within(chips).getByRole('button', { name: 'Food' });
    await within(chip).findByRole('presentation');
    expect(iconsIn(chip)).toHaveLength(1);
    // The By category row: the other "Food" button, in its table.
    const row = screen
      .getAllByRole('button', { name: 'Food' })
      .find((b) => b !== chip && b.closest('table'))!;
    expect(iconsIn(row.closest('tr')!)).toHaveLength(1);
  });

  it('without icons nothing changes: colours and initials as before', async () => {
    renderApp('/reports', { signedIn: true });
    await screen.findByRole('group', { name: 'Filter by category' });
    expect(document.querySelectorAll('img[src^="/uploads/"]')).toHaveLength(0);
  });
});
