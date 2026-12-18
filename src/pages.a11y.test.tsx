import { screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { DEMO_RESET_TOKEN } from '@/mocks/db';
import { renderApp } from '@/test/renderApp';

/**
 * Whole pages through axe, page-level rules included (landmarks, one h1). Colour contrast is
 * not measurable in jsdom; src/styles/tokens.test.ts covers it.
 */
const PAGES: [path: string, heading: string, signedIn: boolean][] = [
  ['/login', 'Welcome back', false],
  ['/register', 'Create your account', false],
  ['/forgot-password', 'Forgot password', false],
  [`/reset-password?token=${DEMO_RESET_TOKEN}`, 'Choose a new password', false],
  ['/settings', 'Settings', true],
  ['/settings/profile', 'Profile', true],
  ['/settings/income', 'Salary & income', true],
  ['/settings/categories', 'Categories', true],
  ['/settings/alerts', 'Spending alerts', true],
  ['/settings/password', 'Change password', true],
  ['/settings/devices', 'Signed-in devices', true],
  ['/', 'Salary Tracking', true],
  ['/?add=spending', 'Salary Tracking', true],
  ['/reports', 'Monthly report', true],
];

describe('pages: axe', () => {
  it.each(PAGES)('%s', async (path, heading, signedIn) => {
    renderApp(path, { signedIn });
    await screen.findByRole('heading', { level: 1, name: heading });
    if (path === '/settings/devices') await screen.findByText('This device');
    if (path === '/settings') await screen.findByText(/warn at 80%/);
    if (path === '/') await screen.findByRole('button', { name: 'Show as table' });
    if (path === '/settings/alerts') await screen.findByText('Notify me when');
    if (path === '/reports') await screen.findByText(/^Saved /);
    if (path === '/?add=spending') await screen.findByRole('radio', { name: /Food/ });
    if (path === '/settings/categories') await screen.findByRole('button', { name: 'Edit Food' });
    if (path === '/settings/income')
      await screen.findByRole('textbox', { name: 'Default monthly income' });
    const result = await axe.run(document.body, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`),
    ).toEqual([]);
  });
});
