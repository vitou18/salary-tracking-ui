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
 * The profile picture.
 *
 * The thing worth pinning down is the same split the category icon has: the image goes to
 * /uploads, which is this app's own Worker, and only the **filename** it answers with goes to the
 * API (docs/api/profile.md §2). If that ever turns into "store the URL", these tests should fail.
 */

const me = () => getDb().users.find((u) => u.me.id === meFixture.id)!.me;

const png = (name = 'face.png', bytes = 16) =>
  new File([new Uint8Array(bytes)], name, { type: 'image/png' });

async function openProfile() {
  const user = userEvent.setup();
  renderApp('/settings/profile', { signedIn: true });
  await screen.findByRole('button', { name: 'Choose picture' });
  return { user };
}

/** The hidden file input the "Choose picture" button clicks for the user. */
const filePicker = () => screen.getByLabelText('Choose picture') as HTMLInputElement;

describe('Settings › Profile › picture', () => {
  it('uploads the image and saves only the filename on the profile', async () => {
    const { user } = await openProfile();

    await user.upload(filePicker(), png());
    // Uploaded, but not saved yet: the Save button is what writes it, as for every other field.
    await screen.findByRole('button', { name: 'Replace picture' });
    expect(me().avatar).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    await waitFor(() => expect(me().avatar).not.toBeNull());
    const stored = me().avatar!;
    expect(stored).toMatch(/\.png$/);
    // A filename, never a URL or a path.
    expect(stored).not.toContain('/');
    expect(stored).not.toContain(':');
  });

  it('shows it from this app own /uploads path, not from the file service', async () => {
    me().avatar = 'face.png';
    renderApp('/settings/profile', { signedIn: true });

    const img = await screen.findByRole('presentation');
    expect(img).toHaveAttribute('src', '/uploads/face.png');
  });

  it('removes it with null, and the initials come back', async () => {
    me().avatar = 'face.png';
    const user = userEvent.setup();
    renderApp('/settings/profile', { signedIn: true });

    await user.click(await screen.findByRole('button', { name: 'Remove picture' }));
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    await waitFor(() => expect(me().avatar).toBeNull());
    expect(screen.queryByRole('presentation')).toBeNull();
  });

  it('refuses a file that is too large before uploading anything', async () => {
    const { user } = await openProfile();

    await user.upload(filePicker(), png('huge.png', 3 * 1024 * 1024));

    expect(await screen.findByText('That image is larger than 2 MB.')).toBeInTheDocument();
    expect(me().avatar).toBeNull();
  });

  it('says so when the upload service is not set up', async () => {
    server.use(
      http.post('/uploads', () =>
        apiError(503, 'UPLOADS_NOT_CONFIGURED', 'Image uploads are not set up.'),
      ),
    );
    const { user } = await openProfile();

    await user.upload(filePicker(), png());

    expect(
      await screen.findByText('Image uploads are not set up for this site yet.'),
    ).toBeInTheDocument();
  });

  it('shows the picture on the settings home once it is set', async () => {
    me().avatar = 'face.png';
    renderApp('/settings', { signedIn: true });

    const img = await screen.findByRole('presentation');
    expect(img).toHaveAttribute('src', '/uploads/face.png');
  });

  it('shows the picture on the Home header, and the initials when there is none', async () => {
    me().avatar = 'face.png';
    const { unmount } = renderApp('/', { signedIn: true });

    // The bar has a Profile link too (an icon); the picture is the one on the page.
    const link = await within(await screen.findByRole('main')).findByRole('link', {
      name: 'Profile',
    });
    expect(link.querySelector('img')).toHaveAttribute('src', '/uploads/face.png');
    unmount();

    me().avatar = null;
    renderApp('/', { signedIn: true });
    const plain = await within(await screen.findByRole('main')).findByRole('link', {
      name: 'Profile',
    });
    expect(plain.querySelector('img')).toBeNull();
    expect(plain).toHaveTextContent(/^[A-Z]{1,2}Profile$/);
  });
});
