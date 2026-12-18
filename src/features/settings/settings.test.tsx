import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { changePassword, patchMe } from '@/api/me';
import i18n from '@/i18n';
import { setDarkMode } from '@/lib/theme';
import { DEMO_PASSWORD, getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';
import { initials } from '@/lib/initials';

const me = () => getDb().users.find((u) => u.me.id === meFixture.id)!;

afterEach(async () => {
  await i18n.changeLanguage('en');
  setDarkMode(false);
});

async function openList() {
  const user = userEvent.setup();
  const result = renderApp('/settings', { signedIn: true });
  await screen.findByText(/warn at 80%/);
  return { user, ...result };
}

describe('Settings list page', () => {
  it('shows the profile and a summary on each MONEY row', async () => {
    await openList();
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    const profile = screen.getByRole('region', { name: 'Your profile' });
    expect(profile).toHaveTextContent('SD');
    expect(profile).toHaveTextContent('Sok Dara');
    expect(profile).toHaveTextContent(meFixture.email);
    expect(within(profile).getByRole('link', { name: 'Edit profile' })).toHaveAttribute(
      'href',
      '/settings/profile',
    );

    expect(screen.getByRole('link', { name: /Salary & income/ })).toHaveTextContent(
      '$350.00 every month · payday 1st',
    );
    expect(screen.getByRole('link', { name: /Categories/ })).toHaveTextContent(
      /\d+ categories · add, edit, set budgets/,
    );
    expect(screen.getByRole('link', { name: /Spending alerts/ })).toHaveTextContent(
      /Daily limit \$\d+\.\d\d · warn at 80%/,
    );
    expect(screen.getByRole('link', { name: 'Change password' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Signed-in devices' })).toBeInTheDocument();
    // No tabs any more.
    expect(screen.queryByRole('navigation', { name: /sections/i })).not.toBeInTheDocument();
  });

  it('switches the currency, and every summary follows it', async () => {
    const { user } = await openList();
    await user.click(screen.getByRole('button', { name: /Currency/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Currency' });
    await user.click(within(dialog).getByRole('radio', { name: 'KHR ៛' }));

    await waitFor(() => expect(me().me.defaultCurrency).toBe('KHR'));
    expect(await screen.findByRole('button', { name: /Currency\s*KHR ៛/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Salary & income/ })).toHaveTextContent(
      'No income set',
    );
    expect(screen.queryByText(/\$350\.00/)).not.toBeInTheDocument();
  });

  it('switches the language to Khmer', async () => {
    const { user } = await openList();
    await user.click(screen.getByRole('button', { name: /Language/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Language' });
    await user.click(within(dialog).getByRole('radio', { name: 'ខ្មែរ' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'ការកំណត់' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('km');
    expect(me().me.language).toBe('km');
  });

  it('turns dark mode on and keeps it on the profile', async () => {
    const { user } = await openList();
    const sw = screen.getByRole('switch', { name: 'Dark mode' });
    await user.click(sw);
    await waitFor(() => expect(document.documentElement).toHaveClass('dark'));
    expect(sw).toHaveAttribute('aria-checked', 'true');
    expect(me().me.darkMode).toBe(true);
  });

  it('logs out from the red row', async () => {
    const { user, router } = await openList();
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('makes initials from the first two names', () => {
    expect(initials('Sok Dara')).toBe('SD');
    expect(initials('  dara  ')).toBe('D');
    expect(initials('Chan Sophea Rath')).toBe('CS');
  });
});

describe('Settings sub-pages', () => {
  it('have the back button and the page name, not tabs', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/settings/alerts', { signedIn: true });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Spending alerts' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Back to Settings' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));
  });

  it('Profile saves the name; the email is shown but cannot be edited', async () => {
    const user = userEvent.setup();
    renderApp('/settings/profile', { signedIn: true });
    const name = await screen.findByRole('textbox', { name: 'Full name' });
    expect(screen.queryByRole('textbox', { name: 'Email' })).not.toBeInTheDocument();
    expect(screen.getByText(meFixture.email)).toBeInTheDocument();

    await user.clear(name);
    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByText('Enter your name')).toBeInTheDocument();

    await user.type(name, '  Dara Sok ');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByText('Saved')).toHaveAttribute('role', 'status');
    expect(me().me.fullName).toBe('Dara Sok');
  });

  it('Change password: a wrong current password is said on its field', async () => {
    const user = userEvent.setup();
    renderApp('/settings/password', { signedIn: true });
    await user.type(await screen.findByLabelText('Current password'), 'not my password');
    await user.type(screen.getByLabelText('New password'), 'a-rather-better-passphrase');
    await user.type(screen.getByLabelText('Confirm password'), 'a-rather-better-passphrase');
    await user.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('That password is not right.')).toBeInTheDocument();
    expect(me().password).toBe(DEMO_PASSWORD);
  });

  it('Change password: keeps this device and signs the others out', async () => {
    const user = userEvent.setup();
    renderApp('/settings/password', { signedIn: true });
    const db = getDb();
    const others = () =>
      db.sessions.filter((s) => s.userId === meFixture.id && s.id !== db.currentSessionId);
    expect(others().length).toBeGreaterThan(0);

    await user.type(await screen.findByLabelText('Current password'), DEMO_PASSWORD);
    await user.type(screen.getByLabelText('New password'), 'a-rather-better-passphrase');
    await user.type(screen.getByLabelText('Confirm password'), 'a-rather-better-passphrase');
    await user.click(screen.getByRole('button', { name: 'Change password' }));

    expect(await screen.findByText('Password changed')).toBeInTheDocument();
    expect(screen.getByText(/Every other device was logged out\./)).toBeInTheDocument();
    expect(me().password).toBe('a-rather-better-passphrase');
    expect(others()).toHaveLength(0);
    expect(db.currentSessionId).not.toBeNull();
    expect(screen.getByLabelText('Current password')).toHaveValue('');
  });
});

describe('mock /me (profile.md)', () => {
  it('refuses the email, unknown fields and an empty body', async () => {
    renderApp('/settings', { signedIn: true });
    await expect(patchMe({ email: 'x@example.com' } as never)).rejects.toMatchObject({
      status: 422,
      details: [{ field: 'email' }, { field: '(body)' }],
    });
    await expect(patchMe({})).rejects.toMatchObject({ status: 422 });
    await expect(patchMe({ timezone: 'Mars/Olympus_Mons' })).rejects.toMatchObject({
      details: [{ field: 'timezone', issue: 'must be an IANA time zone name' }],
    });
  });

  it('refuses a new password equal to the current one, or with the email in it', async () => {
    renderApp('/settings', { signedIn: true });
    await expect(changePassword(DEMO_PASSWORD, DEMO_PASSWORD)).rejects.toMatchObject({
      details: [{ field: 'newPassword', issue: 'must be different from the current password' }],
    });
    await expect(
      changePassword(DEMO_PASSWORD, `${meFixture.email.split('@')[0]}-long-enough`),
    ).rejects.toMatchObject({
      details: [{ field: 'newPassword', issue: 'must not contain your email address' }],
    });
  });
});
