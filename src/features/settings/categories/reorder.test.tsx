import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/mocks/db';
import { apiError, API } from '@/mocks/handlers';
import { server } from '@/mocks/node';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';

/**
 * Drag to sort, driven from the keyboard.
 *
 * The keyboard is how this gets tested at all: jsdom has no pointer and no layout, and it is also
 * the path most likely to be broken by a change, since a mouse drag is the one every developer
 * tries by hand. Space lifts, an arrow moves, space drops -- dnd-kit's own keyboard sensor.
 */

/**
 * dnd-kit decides what a row is next to by measuring it, and in jsdom every rect is zero, so
 * nothing is ever next to anything. This gives each row a height and a position from where it sits
 * among its siblings, which is all the vertical-list strategy needs.
 */
function mockRowLayout() {
  const HEIGHT = 64;
  const rect = (top: number, height: number): DOMRect =>
    ({
      x: 0,
      y: top,
      top,
      left: 0,
      right: 320,
      bottom: top + height,
      width: 320,
      height,
      toJSON: () => ({}),
    }) as DOMRect;

  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ): DOMRect {
    const row = this.closest('li');
    if (row?.parentElement) {
      return rect([...row.parentElement.children].indexOf(row) * HEIGHT, HEIGHT);
    }
    // Everything else -- the list, the card, the page -- is tall enough to hold the rows. It has
    // to be: the drag is clamped to the parent, and a zero-height parent clamps it to nothing.
    return rect(0, 2000);
  });
}

const names = () =>
  screen.getAllByRole('listitem').flatMap((row) => {
    const label = row.querySelector('button[aria-label^="Reorder "]')?.getAttribute('aria-label');
    return label ? [label.replace('Reorder ', '')] : [];
  });

const order = () =>
  (getDb().categories[meFixture.id] ?? [])
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => c.name);

async function openPage() {
  const user = userEvent.setup();
  renderApp('/settings/categories', { signedIn: true });
  await screen.findByRole('button', { name: 'Edit Food' });
  return { user };
}

describe('Settings › Categories › reorder', () => {
  beforeEach(mockRowLayout);

  it('gives every active row a named drag handle', async () => {
    await openPage();

    expect(names()).toEqual(['Food', 'Transport', 'Housing', 'Utilities', 'Health', 'Other']);
    expect(screen.getByRole('button', { name: 'Reorder Food' })).toBeInTheDocument();
    // Twice on purpose: once under the list for everyone, and once as dnd-kit's screen-reader
    // instructions for the handle. A keyboard user who never sees the paragraph still gets told.
    expect(
      screen.getAllByText(
        'Drag a category to change its order, or focus its handle and use the arrow keys.',
      ),
    ).toHaveLength(2);
  });

  it('moves a category down with the keyboard and saves the whole new order', async () => {
    const { user } = await openPage();

    screen.getByRole('button', { name: 'Reorder Food' }).focus();
    // dnd-kit's keyboard sensor reads event.code, so these are codes, not characters.
    await user.keyboard('[Space]');
    await user.keyboard('[ArrowDown]');
    await user.keyboard('[Space]');

    await waitFor(() =>
      expect(names()).toEqual(['Transport', 'Food', 'Housing', 'Utilities', 'Health', 'Other']),
    );

    // Saved, not just moved on screen -- and the archived one is renumbered after the four shown.
    await waitFor(() =>
      expect(order()).toEqual([
        'Transport',
        'Food',
        'Housing',
        'Utilities',
        'Health',
        'Other',
        'Shopping',
      ]),
    );
  });

  it('moves one up as well, so the handle is not a one-way trip', async () => {
    const { user } = await openPage();

    screen.getByRole('button', { name: 'Reorder Housing' }).focus();
    await user.keyboard('[Space]');
    await user.keyboard('[ArrowUp]');
    await user.keyboard('[Space]');

    await waitFor(() =>
      expect(names()).toEqual(['Food', 'Housing', 'Transport', 'Utilities', 'Health', 'Other']),
    );
  });

  it('puts the list back and says so when the new order cannot be saved', async () => {
    server.use(
      http.put(`${API}/categories/order`, () =>
        apiError(500, 'INTERNAL_ERROR', 'Something went wrong on our side.'),
      ),
    );

    const { user } = await openPage();

    screen.getByRole('button', { name: 'Reorder Food' }).focus();
    await user.keyboard('[Space]');
    await user.keyboard('[ArrowDown]');
    await user.keyboard('[Space]');

    // It moved first -- the row has to stay where it was dropped -- and then came back, because
    // the failure refetches rather than trusting a snapshot of what was on screen.
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That new order could not be saved. The list has been put back.',
    );
    await waitFor(() =>
      expect(names()).toEqual(['Food', 'Transport', 'Housing', 'Utilities', 'Health', 'Other']),
    );
  });
});
