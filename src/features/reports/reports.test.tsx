import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { localDate } from '@/lib/date';
import { addMonths, formatMonth, type MonthKey } from '@/lib/month';
import { getDb } from '@/mocks/db';
import { meFixture } from '@/mocks/fixtures';
import { server } from '@/mocks/node';
import { API, invalid } from '@/mocks/respond';
import { renderApp } from '@/test/renderApp';

const id = meFixture.id;
const today = localDate(meFixture.timezone);
const thisMonth = today.slice(0, 7) as MonthKey;
const lastMonth = addMonths(thisMonth, -1);
const day = Number(today.slice(8));

async function open(path = '/reports') {
  const user = userEvent.setup();
  const app = renderApp(path, { signedIn: true });
  await screen.findByRole('heading', { level: 1, name: 'Monthly report' });
  await screen.findByText('Daily spending');
  return { user, ...app };
}

const listCard = () => screen.getByText('Spending list').closest('section')!;
const rowNames = () =>
  within(listCard())
    .getAllByRole('link')
    .map((a) => a.querySelector('span > span')!.textContent);

afterEach(() => vi.restoreAllMocks());

describe('Monthly report', () => {
  it('shows the month in the selected currency only', async () => {
    await open();
    expect(screen.getByText('Income').closest('dl')).toHaveTextContent('Income$350.00');
    expect(screen.getByText('Spent', { selector: 'dt' }).closest('dl')).toHaveTextContent(
      'Spent$182.20',
    );
    expect(screen.getByText('Left').closest('dl')).toHaveTextContent('Left$167.80');
    expect(screen.getByText(/^avg \$/)).toHaveTextContent(
      `avg $${(Math.floor(18220 / day) / 100).toFixed(2)}/day`,
    );
    expect(screen.getByText(/Over the daily limit on \d+ of/)).toHaveTextContent(`of ${day} days.`);
    expect(screen.queryByText(/៛/)).not.toBeInTheDocument();
  });

  it('compares each category with last month; a category only spent then shows at zero', async () => {
    await open();
    const card = screen.getByText('By category').closest('section')!;
    const rows = within(card).getAllByRole('row').slice(1);
    expect(rows.map((r) => r.textContent)).toEqual([
      'Food$86.20New',
      'Transport$42.00, over budgetNew',
      'Utilities$35.00New',
      'Other$19.00New',
      'Shopping$0.00-$30.20',
    ]);
  });

  it("last month's report still names an archived category and its spending", async () => {
    await open(`/reports?month=${lastMonth}`);
    const card = screen.getByText('By category').closest('section')!;
    expect(within(card).getByRole('row', { name: /Shopping/ })).toHaveTextContent(
      'Shopping$30.20New',
    );
    await waitFor(() => expect(rowNames()).toEqual(['New shoes']));
    expect(within(listCard()).getByText('Shopping · 12:00')).toBeInTheDocument();
  });

  it('searching by name narrows the list', async () => {
    const { user } = await open();
    await waitFor(() => expect(rowNames()).toHaveLength(7));
    await user.type(
      within(listCard()).getByRole('searchbox', { name: 'Search spending by name' }),
      'coffee',
    );
    await waitFor(() => expect(rowNames()).toEqual(['Coffee and a croissant']));
    expect(within(listCard()).getByText('1 item')).toBeInTheDocument();
  });

  it('choosing a category filters the list; its count and total agree with the table', async () => {
    const { user, router } = await open();
    const table = screen.getByText('By category').closest('section')!;
    await user.click(within(table).getByRole('button', { name: 'Transport' }));
    await waitFor(() => expect(rowNames()).toEqual(['Tuk-tuk to office', 'Fuel']));
    expect(within(listCard()).getByText('2 items · $42.00')).toBeInTheDocument();
    expect(
      within(listCard()).getByRole('button', { name: 'Transport', pressed: true }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toMatch(/category=/);

    await user.click(within(listCard()).getByRole('button', { name: 'All' }));
    await waitFor(() => expect(rowNames()).toHaveLength(7));
    expect(within(listCard()).getByText('7 items · $182.20')).toBeInTheDocument();
  });

  it('pages through a long month, 20 at a time', async () => {
    const list = getDb().expenses[id]!;
    const template = list.find((e) => e.name === 'Haircut')!;
    for (let i = 1; i <= 20; i++)
      list.push({ ...template, id: `extra-${i}`, name: `Snack ${i}`, amount: '1.00' });
    const { user } = await open();
    await waitFor(() => expect(rowNames()).toHaveLength(20));
    expect(within(listCard()).getByText('27 items · $202.20')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await waitFor(() => expect(rowNames()).toHaveLength(7));
  });

  it('past months open the month they name; none before the account unless spent in', async () => {
    const { user } = await open();
    const card = screen.getByText('Past months').closest('section')!;
    const rows = await within(card).findAllByRole('button');
    expect(rows.map((r) => r.textContent)).toEqual([
      `${formatMonth(lastMonth, 'en')}Spent $30.20 of $350.00Saved $319.80`,
    ]);
    await user.click(rows[0]!);
    expect(await screen.findByText(formatMonth(lastMonth, 'en'), { selector: 'p' })).toBeVisible();
  });

  it('Export downloads the rows on screen as the file the server names', async () => {
    let saved: { blob: Blob; name: string } | undefined;
    // jsdom has no object URLs: stand in for the browser's.
    URL.createObjectURL = vi.fn((blob: Blob) => {
      saved = { blob, name: '' };
      return 'blob:report';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved!.name = this.download;
    });
    const { user } = await open(`/reports?q=coffee`);
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(saved?.name).toBe(`salary-tracking-${thisMonth}.csv`));
    // jsdom's Blob has no text(); FileReader reads it the way a browser would.
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(saved!.blob);
    });
    expect(text.split('\r\n')).toEqual([
      expect.stringMatching(/date,time,category,name,payment_method,note,amount_usd,amount_khr/),
      `${today},12:00,Food,Coffee and a croissant,cash,,4.75,,no`,
      '',
    ]);
  });

  it('says so when the export is refused', async () => {
    server.use(
      http.get(`${API}/reports/export`, () =>
        invalid([{ field: 'month', issue: 'would export 24310 rows' }]),
      ),
    );
    const { user } = await open();
    await act(() => user.click(screen.getByRole('button', { name: 'Export CSV' })));
    expect(await screen.findByRole('alert', { name: undefined })).toHaveTextContent(
      "The export didn't download",
    );
  });
});
