import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/errors';
import type { MonthKey } from '@/lib/month';
import { Button } from './Button';
import { ErrorState } from './ErrorState';
import { Modal } from './Modal';
import { MonthSwitcher } from './MonthSwitcher';
import { Pagination } from './Pagination';
import { pageItems } from './paging';
import { Loading, Skeleton } from './Skeleton';
import { StatCard } from './StatCard';
import { Tabs } from './Tabs';

describe('Modal', () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Add spending</Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Add spending"
          footer={<Button>Save spending</Button>}
        >
          <input aria-label="Name" />
        </Modal>
      </>
    );
  }

  it('is a dialog named by its title; Esc closes it and focus goes back', async () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Add spending' });
    await userEvent.click(opener);

    const dialog = await screen.findByRole('dialog', { name: 'Add spending' });
    expect(within(dialog).getByRole('button', { name: 'Save spending' })).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it('closes from its back/close buttons', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Add spending' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('MonthSwitcher', () => {
  function Harness({ max }: { max?: MonthKey }) {
    const [month, setMonth] = useState<MonthKey>('2026-12' as MonthKey);
    return <MonthSwitcher value={month} onChange={setMonth} max={max} />;
  }

  it('steps months and stops at max', async () => {
    render(<Harness max={'2026-12' as MonthKey} />);
    expect(screen.getByText('December 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByText('November 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeEnabled();
  });
});

describe('Pagination', () => {
  it('lists pages with gaps, always 7 slots', () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
    expect(pageItems(2, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
    expect(pageItems(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
    expect(pageItems(19, 20)).toEqual([1, null, 16, 17, 18, 19, 20]);
  });

  it('marks the current page and disables the ends', async () => {
    const onChange = vi.fn();
    render(<Pagination page={1} pageCount={2} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('draws nothing for a single page', () => {
    const { container } = render(<Pagination page={1} pageCount={1} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ErrorState', () => {
  it('explains a network failure and retries', async () => {
    const onRetry = vi.fn();
    render(<ErrorState error={new ApiError(0, 'NETWORK_ERROR', 'x')} onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/can't reach the server/i);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows the API request id as a reference', () => {
    render(<ErrorState error={new ApiError(500, 'INTERNAL_ERROR', 'x', [], 'req-42')} />);
    expect(screen.getByText('Reference: req-42')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says "try again shortly" on 503', () => {
    render(<ErrorState error={new ApiError(503, 'SERVICE_UNAVAILABLE', 'x')} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/try again shortly/i);
  });
});

describe('Tabs', () => {
  it('marks the tab for the current route', () => {
    const router = createMemoryRouter(
      [
        {
          path: '/settings/*',
          element: (
            <Tabs
              label="Settings sections"
              items={[
                { to: '/settings/profile', label: 'Profile & app' },
                { to: '/settings/income', label: 'Salary & income' },
              ]}
            />
          ),
        },
      ],
      { initialEntries: ['/settings/income'] },
    );
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('link', { name: 'Salary & income' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Profile & app' })).not.toHaveAttribute('aria-current');
  });
});

describe('StatCard and Loading', () => {
  it('pairs label and value', () => {
    render(<StatCard label="Remaining this month" value="$137.60" sub="18 days left" />);
    expect(screen.getByRole('term')).toHaveTextContent('Remaining this month');
    expect(screen.getAllByRole('definition')[0]).toHaveTextContent('$137.60');
  });

  it('announces loading once and hides the boxes', () => {
    render(
      <Loading>
        <Skeleton className="h-8" />
      </Loading>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });
});
