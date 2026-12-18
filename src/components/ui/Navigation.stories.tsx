import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import type { MonthKey } from '@/lib/month';
import { MonthSwitcher } from './MonthSwitcher';
import { Pagination } from './Pagination';
import { Tabs } from './Tabs';

const meta: Meta = { title: 'Components/Navigation' };
export default meta;

const SETTINGS_TABS = [
  { to: '/settings/profile', label: 'Profile & app' },
  { to: '/settings/income', label: 'Salary & income' },
  { to: '/settings/categories', label: 'Categories' },
  { to: '/settings/alerts', label: 'Spending alerts' },
];

export const SettingsTabs: StoryObj = {
  render: () => (
    <MemoryRouter initialEntries={['/settings/income']}>
      <Tabs label="Settings sections" items={SETTINGS_TABS} />
    </MemoryRouter>
  ),
};

function MonthDemo({ block }: { block?: boolean }) {
  const [month, setMonth] = useState('2026-12' as MonthKey);
  return (
    <MonthSwitcher value={month} onChange={setMonth} max={'2026-12' as MonthKey} block={block} />
  );
}

/** The sheet's month switcher; next is disabled because December 2026 is the current month. */
export const Month: StoryObj = { render: () => <MonthDemo /> };

/** Monthly report: full width, round buttons. */
export const MonthFullWidth: StoryObj = {
  render: () => (
    <div className="max-w-md">
      <MonthDemo block />
    </div>
  ),
};

function PagesDemo({ count }: { count: number }) {
  const [page, setPage] = useState(1);
  return <Pagination page={page} pageCount={count} onChange={setPage} />;
}

export const PaginationTwo: StoryObj = {
  name: 'Pagination (2 pages)',
  render: () => <PagesDemo count={2} />,
};
export const PaginationMany: StoryObj = {
  name: 'Pagination (20 pages)',
  render: () => <PagesDemo count={20} />,
};
