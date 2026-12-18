import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DEMO_PASSWORD, DEMO_RESET_TOKEN, getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';
import { safeNext } from './session';

const user = () => userEvent.setup();

async function logIn(email: string, password: string) {
  const u = user();
  await u.type(await screen.findByRole('textbox', { name: 'Email' }), email);
  await u.type(screen.getByLabelText('Password'), password);
  await u.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('Log in', () => {
  it('sends a signed-out visitor to Log in, then back to where they were going', async () => {
    const { router } = renderApp('/reports');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toBe('?next=%2Freports');

    await logIn(meFixture.email, DEMO_PASSWORD);
    await waitFor(() => expect(router.state.location.pathname).toBe('/reports'));
    expect(await screen.findByRole('heading', { name: 'Monthly report' })).toBeInTheDocument();
  });

  it('shows the API message for a wrong password, word for word, and stays put', async () => {
    const { router } = renderApp('/login');
    await logIn(meFixture.email, 'not the password at all');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That email or password is not right.',
    );
    expect(router.state.location.pathname).toBe('/login');
  });

  it('checks only that both fields are filled in', async () => {
    renderApp('/login');
    await user().click(await screen.findByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
  });

  it('sends someone already signed in straight to the app', async () => {
    const { router } = renderApp('/login', { signedIn: true });
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('never redirects outside the app after Log in', () => {
    expect(safeNext('/reports?month=2026-11')).toBe('/reports?month=2026-11');
    expect(safeNext('//evil.example')).toBe('/');
    expect(safeNext('https://evil.example')).toBe('/');
    expect(safeNext('/\\evil.example')).toBe('/');
    expect(safeNext(null)).toBe('/');
  });
});

describe('Register', () => {
  async function fill(
    values: Partial<Record<'name' | 'email' | 'password' | 'confirm' | 'income', string>>,
  ) {
    const u = user();
    if (values.name)
      await u.type(await screen.findByRole('textbox', { name: 'Full name' }), values.name);
    if (values.email) await u.type(screen.getByRole('textbox', { name: 'Email' }), values.email);
    if (values.password) await u.type(screen.getByLabelText('Password'), values.password);
    if (values.confirm) await u.type(screen.getByLabelText('Confirm password'), values.confirm);
    if (values.income)
      await u.type(screen.getByRole('textbox', { name: 'Monthly income' }), values.income);
    await u.click(screen.getByRole('button', { name: 'Create account' }));
  }

  it('asks for 12 characters and matching passwords before calling the API', async () => {
    renderApp('/register');
    await fill({ name: 'Dara', email: 'dara@example.com', password: 'short', confirm: 'other' });
    expect(await screen.findByText('Use at least 12 characters')).toBeInTheDocument();
    expect(screen.getByText('The passwords do not match')).toBeInTheDocument();
    expect(getDb().users).toHaveLength(1);
  });

  it('creates the account signed in, saves the quick-setup income, and opens the app', async () => {
    const { router } = renderApp('/register');
    await user().selectOptions(await screen.findByRole('combobox', { name: 'Currency' }), 'KHR');
    await fill({
      name: 'Dara Sok',
      email: 'Dara@Example.com',
      password: 'a long enough password',
      confirm: 'a long enough password',
      income: '1,500,000',
    });

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    const created = getDb().users.find((u) => u.me.email === 'dara@example.com')!;
    expect(created.me.defaultCurrency).toBe('KHR');
    expect(getDb().income[created.me.id]?.defaults).toEqual([
      { currency: 'KHR', amount: '1500000' },
    ]);
  });

  it('rejects riel with decimals instead of rounding it', async () => {
    renderApp('/register');
    await user().selectOptions(await screen.findByRole('combobox', { name: 'Currency' }), 'KHR');
    await fill({ income: '1000.50' });
    expect(await screen.findByText('Enter whole riel, like 1500000')).toBeInTheDocument();
  });

  it('says when the email already has an account and offers Log in', async () => {
    renderApp('/register');
    await fill({
      name: 'Sok Dara',
      email: meFixture.email,
      password: 'a long enough password',
      confirm: 'a long enough password',
    });
    const email = screen.getByRole('textbox', { name: 'Email' });
    await waitFor(() =>
      expect(email).toHaveAccessibleDescription('That email already has an account.'),
    );
    expect(screen.getByRole('link', { name: 'Log in instead' })).toHaveAttribute('href', '/login');
  });
});

describe('Forgot and reset password', () => {
  it('shows the API message as it is, whatever the address', async () => {
    renderApp('/forgot-password');
    await user().type(await screen.findByRole('textbox', { name: 'Email' }), 'nobody@example.com');
    await user().click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(
      await screen.findByText('If that address has an account, a reset link is on its way.'),
    ).toBeInTheDocument();
  });

  it('says a link without a token is incomplete', async () => {
    renderApp('/reset-password');
    expect(await screen.findByText('This link is not complete')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ask for a new link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });

  async function choose(password: string) {
    const u = user();
    await u.type(await screen.findByLabelText('New password'), password);
    await u.type(screen.getByLabelText('Confirm password'), password);
    await u.click(screen.getByRole('button', { name: 'Save new password' }));
  }

  it('offers a new link for a used or expired token', async () => {
    renderApp('/reset-password?token=used-up');
    await choose('a brand new long password');
    expect(await screen.findByRole('alert')).toHaveTextContent('expired or has already been used');
    expect(screen.getByRole('link', { name: 'Ask for a new link' })).toBeInTheDocument();
  });

  it('changes the password, signs every device out, and asks to log in again', async () => {
    const { router } = renderApp(`/reset-password?token=${DEMO_RESET_TOKEN}`);
    await choose('a brand new long password');
    await waitFor(() => expect(router.state.location.search).toBe('?reset=1'));
    expect(
      await screen.findByText('Password changed. Log in with your new password.'),
    ).toBeInTheDocument();
    expect(getDb().sessions.filter((s) => s.userId === meFixture.id)).toEqual([]);

    await logIn(meFixture.email, 'a brand new long password');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('Session', () => {
  it('logs out from Settings and forgets the account', async () => {
    const { router, queryClient } = renderApp('/settings/profile', { signedIn: true });
    await user().click(await screen.findByRole('button', { name: 'Log out' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(queryClient.getQueryData(['me'])).toBeUndefined();
    expect(getDb().currentSessionId).toBeNull();
  });

  it('goes back to Log in, with a note, when the session expires mid-use', async () => {
    const { router } = renderApp('/settings/profile', { signedIn: true });
    const iphone = await screen.findByText('Safari on iOS');
    getDb().currentSessionId = null; // the cookie dies (30 days idle, or reset elsewhere)

    const row = iphone.closest('li')!;
    await user().click(within(row).getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toBe('?expired=1&next=%2Fsettings%2Fprofile');
    expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument();
  });

  it('lists devices, marks this one, and signs another out', async () => {
    renderApp('/settings/profile', { signedIn: true });
    const mine = (await screen.findByText('Chrome on Windows')).closest('li')!;
    expect(within(mine).getByText('This device')).toBeInTheDocument();

    const other = screen.getByText('Safari on iOS').closest('li')!;
    await user().click(within(other).getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen.queryByText('Safari on iOS')).not.toBeInTheDocument());
    expect(screen.getByText('Chrome on Windows')).toBeInTheDocument();
  });
});
