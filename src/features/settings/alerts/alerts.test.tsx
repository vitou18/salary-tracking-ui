import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { api } from '@/api/client';
import type { CurrentAlerts, Dashboard, Envelope } from '@/api/types';
import { localDate } from '@/lib/date';
import { getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { renderApp } from '@/test/renderApp';

const id = meFixture.id;
const today = localDate(meFixture.timezone);
const [year, month] = today.split('-').map(Number) as [number, number];
const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
const autoLimit = `$${(Math.floor(35000 / daysInMonth) / 100).toFixed(2)}`;

async function open() {
  const user = userEvent.setup();
  const app = renderApp('/settings/alerts', { signedIn: true });
  await screen.findByText('Notify me when');
  return { user, ...app };
}

const preview = () => screen.getByRole('region', { name: 'Preview' });
const titles = () =>
  within(preview())
    .queryAllByRole('status')
    .map((s) => s.querySelector('p')!.textContent);

describe('Spending alerts', () => {
  it('shows the automatic limit and the threshold in the selected currency', async () => {
    await open();
    expect(
      screen.getByText(`Income $350.00 ÷ ${daysInMonth} days in`, { exact: false }),
    ).toBeInTheDocument();
    expect(screen.getByText(autoLimit)).toBeInTheDocument();
    expect(screen.getByText('Notify at $280.00 of $350.00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '80%', pressed: true })).toBeInTheDocument();
    expect(screen.queryByText(/៛/)).not.toBeInTheDocument();
  });

  it('the preview follows every switch and pill before saving', async () => {
    const { user } = await open();
    expect(titles()).toEqual(["You're spending too much today", 'Transport is over budget']);

    await user.click(screen.getByRole('switch', { name: 'Today is over my daily limit' }));
    expect(titles()).toEqual(['Transport is over budget']);
    await user.click(screen.getByRole('switch', { name: 'A category goes over budget' }));
    expect(within(preview()).getByText('No alerts right now with these settings.')).toBeVisible();

    // $182.20 spent: past 50 % of $350 ($175.00), not 80 %.
    await user.click(screen.getByRole('button', { name: '50%' }));
    expect(screen.getByText('Notify at $175.00 of $350.00')).toBeInTheDocument();
    expect(titles()).toEqual(["You've used 50% of this month's income"]);
  });

  it('saving changes the banners on the dashboard', async () => {
    const { user, router } = await open();
    await user.click(screen.getByRole('switch', { name: 'A category goes over budget' }));
    await user.click(screen.getByRole('button', { name: 'Save alerts' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(getDb().alertSettings[id]).toMatchObject({
      notifyCategoryOver: false,
      notifyDailyOver: true,
    });

    await router.navigate('/');
    await screen.findByText('Where your money goes');
    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("You're spending too much today");
  });

  it('a custom limit replaces the automatic one; the other currency is kept', async () => {
    getDb().alertSettings[id] = {
      ...getDb().alertSettings[id]!,
      dailyLimitCustom: [{ currency: 'KHR', amount: '40000' }],
    };
    const { user } = await open();
    await user.click(screen.getByRole('radio', { name: 'Custom' }));
    const field = screen.getByRole('textbox', { name: 'Your daily limit' });
    expect(field).toHaveValue('');
    // $19.25 spent today is under a $25.00 limit.
    await user.type(field, '25');
    expect(titles()).toEqual(['Transport is over budget']);

    await user.click(screen.getByRole('button', { name: 'Save alerts' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(getDb().alertSettings[id]).toMatchObject({
      dailyLimitMode: 'custom',
      dailyLimitCustom: [
        { currency: 'KHR', amount: '40000' },
        { currency: 'USD', amount: '25.00' },
      ],
    });
  });

  it('custom with no figure in any currency asks for one', async () => {
    const { user } = await open();
    await user.click(screen.getByRole('radio', { name: 'Custom' }));
    await user.click(screen.getByRole('button', { name: 'Save alerts' }));
    expect(screen.getByRole('textbox', { name: 'Your daily limit' })).toHaveAccessibleDescription(
      /Enter a daily limit, or choose Auto\./,
    );
    await user.type(screen.getByRole('textbox', { name: 'Your daily limit' }), '0');
    await user.click(screen.getByRole('button', { name: 'Save alerts' }));
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Your daily limit' })).toHaveAccessibleDescription(
        /Enter an amount greater than zero\./,
      ),
    );
    expect(getDb().alertSettings[id]?.dailyLimitMode).toBe('auto');
  });

  it('/alerts/current is the same list the dashboard carries', async () => {
    renderApp('/settings/alerts', { signedIn: true });
    await screen.findByText('Notify me when');
    const [current, dash] = await Promise.all([
      api.get<Envelope<CurrentAlerts>>('/alerts/current'),
      api.get<Envelope<Dashboard>>('/dashboard'),
    ]);
    expect(current.data.data.alerts).toEqual(dash.data.data.alerts);
    expect(current.data.data.alerts.map((a) => a.code)).toEqual(['DAILY_OVER', 'CATEGORY_OVER']);
  });
});
