import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { apiError } from '@/mocks/handlers';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/renderApp';

/**
 * Category icons.
 *
 * The thing worth pinning down is the split: the image goes to /uploads, which is this app's own
 * Worker, and only the **filename** it answers with goes to the API (docs/api/categories.md §4).
 * If that ever turns into "store the URL", these tests are what should fail.
 */

const stored = (name: string) => getDb().categories[meFixture.id]!.find((c) => c.name === name);

const png = (name = 'groceries.png', bytes = 16) =>
  new File([new Uint8Array(bytes)], name, { type: 'image/png' });

async function openPage() {
  const user = userEvent.setup();
  renderApp('/settings/categories', { signedIn: true });
  await screen.findByRole('button', { name: 'Edit Food' });
  return { user };
}

async function openEdit(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name: `Edit ${name}` }));
  return screen.findByRole('dialog', { name: 'Edit category' });
}

/** The hidden file input the "Choose image" button clicks for the user. */
const filePicker = (dialog: HTMLElement) =>
  within(dialog).getByLabelText('Choose image') as HTMLInputElement;

describe('Settings › Categories › icons', () => {
  it('uploads the image and saves only the filename on the category', async () => {
    const { user } = await openPage();
    const dialog = await openEdit(user, 'Food');

    await user.upload(filePicker(dialog), png());

    // The picker shows it straight away, from this app's own /uploads path.
    const preview = await waitFor(() => {
      const image = dialog.querySelector('img');
      expect(image).not.toBeNull();
      return image!;
    });
    expect(preview.getAttribute('src')).toMatch(/^\/uploads\/[\w-]+\.png$/);

    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(stored('Food')?.icon).toMatch(/^[\w-]+\.png$/));
    // A filename, never a URL: that is the whole contract with the API.
    expect(stored('Food')?.icon).not.toContain('://');
    expect(stored('Food')?.icon).not.toContain('/');
  });

  it('takes an SVG image and saves its .svg filename', async () => {
    // The mock upload cannot read the file, so it is told what the Worker names an SVG.
    server.use(
      http.post('*/uploads', () =>
        Response.json({ data: { filename: '1700000000-a1b2c3d4.svg' } }, { status: 201 }),
      ),
    );
    const { user } = await openPage();
    const dialog = await openEdit(user, 'Food');
    const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'logo.svg', {
      type: 'image/svg+xml',
    });

    await user.upload(filePicker(dialog), svg);

    const preview = await waitFor(() => {
      const image = dialog.querySelector('img');
      expect(image).not.toBeNull();
      return image!;
    });
    expect(preview.getAttribute('src')).toBe('/uploads/1700000000-a1b2c3d4.svg');

    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(stored('Food')?.icon).toBe('1700000000-a1b2c3d4.svg'));
  });

  it('shows the icon in the list instead of the colour swatch', async () => {
    const food = stored('Food')!;
    food.icon = 'a1b2c3-food.png';

    await openPage();

    const row = screen.getByRole('button', { name: 'Edit Food' }).closest('li')!;
    const image = row.querySelector('img')!;
    expect(image.getAttribute('src')).toBe('/uploads/a1b2c3-food.png');
    // Decorative: the name is right beside it, and "Food, Food" helps nobody.
    expect(image).toHaveAttribute('alt', '');

    // A category without one still gets its colour.
    const transport = screen.getByRole('button', { name: 'Edit Transport' }).closest('li')!;
    expect(transport.querySelector('img')).toBeNull();
  });

  it('removes an icon and leaves the colour behind', async () => {
    stored('Food')!.icon = 'a1b2c3-food.png';

    const { user } = await openPage();
    const dialog = await openEdit(user, 'Food');

    await user.click(within(dialog).getByRole('button', { name: 'Remove image' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(stored('Food')?.icon).toBeNull());
    expect(stored('Food')?.color).toBe('#ef4444');
  });

  it('leaves the icon alone when something else is edited', async () => {
    stored('Food')!.icon = 'a1b2c3-food.png';

    const { user } = await openPage();
    const dialog = await openEdit(user, 'Food');

    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Groceries');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(stored('Groceries')?.name).toBe('Groceries'));
    expect(stored('Groceries')?.icon).toBe('a1b2c3-food.png');
  });

  it('refuses an image over 2 MB without uploading it', async () => {
    let uploaded = false;
    server.use(
      http.post('*/uploads', () => {
        uploaded = true;
        return apiError(500, 'INTERNAL_ERROR', 'should not have been called');
      }),
    );

    const { user } = await openPage();
    const dialog = await openEdit(user, 'Food');

    await user.upload(filePicker(dialog), png('huge.png', 2 * 1024 * 1024 + 1));

    expect(await within(dialog).findByText('That image is larger than 2 MB.')).toBeInTheDocument();
    expect(uploaded).toBe(false);
  });

  it('says uploads are not set up when the Worker has no token', async () => {
    server.use(
      http.post('*/uploads', () =>
        apiError(503, 'SERVICE_UNAVAILABLE', 'UPLOADS_TOKEN is not set for this environment.'),
      ),
    );

    const { user } = await openPage();
    const dialog = await openEdit(user, 'Food');

    await user.upload(filePicker(dialog), png());

    // Not "try again": nothing the person at the browser does will fix a missing secret.
    expect(
      await within(dialog).findByText('Image uploads are not set up for this site yet.'),
    ).toBeInTheDocument();
  });

  it('shows the API’s own words when it refuses the filename', async () => {
    server.use(
      http.post('*/uploads', () =>
        apiError(422, 'VALIDATION_ERROR', 'Use a PNG, JPEG, WebP, AVIF or GIF image.'),
      ),
    );

    const { user } = await openPage();
    const dialog = await openEdit(user, 'Food');

    await user.upload(filePicker(dialog), png());

    expect(
      await within(dialog).findByText('Use a PNG, JPEG, WebP, AVIF or GIF image.'),
    ).toBeInTheDocument();
  });
});
