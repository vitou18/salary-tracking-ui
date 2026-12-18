import type { Meta, StoryObj } from '@storybook/react';
import { CATEGORY_COLORS } from '@/styles/tokens';
import { AlertBanner } from './AlertBanner';
import { Button } from './Button';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';
import { StatCard } from './StatCard';
import { Table, TBody, Td, Th, THead, Tr } from './Table';

const meta: Meta = { title: 'Components/Cards & rows' };
export default meta;

const ROWS = [
  {
    name: 'Food & drinks',
    color: CATEGORY_COLORS[0].hex,
    spent: '$86.20',
    pct: 41,
    diff: '+$12.40',
  },
  { name: 'Transport', color: CATEGORY_COLORS[1].hex, spent: '$42.00', pct: 20, diff: '-$5.00' },
  { name: 'Bills & phone', color: CATEGORY_COLORS[2].hex, spent: '$35.00', pct: 16, diff: '$0.00' },
  { name: 'Other', color: CATEGORY_COLORS[5].hex, spent: '$19.00', pct: 9, diff: '-$3.50' },
];

/** The sheet's Cards & rows card: stat card, alert banner, spending rows. */
export const Sheet: StoryObj = {
  render: () => (
    <div className="grid max-w-5xl gap-4 md:grid-cols-3">
      <StatCard label="Remaining this month" value="$137.60" sub="18 days left" />
      <AlertBanner title="Spending too much today">$28.50 of $11.29 limit</AlertBanner>
      <Card padding="none" className="px-5 py-2">
        <Table caption="Today">
          <TBody>
            {[
              ['Lunch with team', CATEGORY_COLORS[0].hex, '-$14.50'],
              ['Tuk-tuk to office', CATEGORY_COLORS[1].hex, '-$4.00'],
            ].map(([name, color, amount]) => (
              <Tr key={name}>
                <Td>
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ background: color }}
                      aria-hidden="true"
                    />
                    {name}
                  </span>
                </Td>
                <Td align="right" numeric>
                  {amount}
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  ),
};

/** Dashboard: "Where your money goes" with a link action. */
export const CardWithBars: StoryObj = {
  render: () => (
    <Card
      className="max-w-md"
      title="Where your money goes"
      action={
        <a href="#report" className="font-medium text-primary hover:underline">
          Report
        </a>
      }
    >
      <div className="space-y-4">
        {ROWS.map((r) => (
          <ProgressBar key={r.name} label={r.name} value={r.pct} color={r.color} />
        ))}
      </div>
    </Card>
  ),
};

/** Dashboard hero: the primary card. */
export const PrimaryCard: StoryObj = {
  render: () => (
    <Card tone="primary" className="max-w-md">
      <p className="text-body opacity-90">Remaining this month</p>
      <p className="num mt-1 text-[40px] font-bold leading-[48px]">$137.60</p>
      <ProgressBar className="mt-4" label="Spent this month" value={61} tone="inverse" hideLabel />
      <dl className="mt-4 grid grid-cols-3 gap-2 text-body">
        {[
          ['Income', '$350.00'],
          ['Spent', '$212.40 · 61%'],
          ['Safe per day', '$7.64'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="opacity-90">{k}</dt>
            <dd className="num font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  ),
};

/** Monthly report: three small stat cards. */
export const StatRow: StoryObj = {
  render: () => (
    <div className="grid max-w-md grid-cols-3 gap-2.5">
      <StatCard size="sm" label="Income" value="$350.00" />
      <StatCard size="sm" label="Spent" value="$212.40" />
      <StatCard size="sm" label="Left" value="$137.60" valueTone="primary" />
    </div>
  ),
};

/** Monthly report: By category, a real table with a header row. */
export const ByCategoryTable: StoryObj = {
  render: () => (
    <Card
      className="max-w-md"
      title="By category"
      subtitle="Tap a category to see what you spent on"
    >
      <Table caption="Spending by category, compared with November">
        <THead>
          <Tr>
            <Th>Category</Th>
            <Th align="right">Spent</Th>
            <Th align="right">vs Nov</Th>
          </Tr>
        </THead>
        <TBody>
          {ROWS.map((r) => (
            <Tr key={r.name}>
              <Td>
                <span className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ background: r.color }}
                    aria-hidden="true"
                  />
                  {r.name}
                </span>
              </Td>
              <Td align="right" numeric>
                {r.spent}
              </Td>
              <Td
                align="right"
                className={`num ${r.diff.startsWith('+') ? 'text-warning' : r.diff.startsWith('-') ? 'text-primary' : 'text-muted'}`}
              >
                {r.diff}
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </Card>
  ),
};

export const Banners: StoryObj = {
  render: () => (
    <div className="max-w-xl space-y-3">
      <AlertBanner title="You're spending too much today">
        $28.50 spent today — 2.5× your daily limit of $11.29.
      </AlertBanner>
      <AlertBanner
        tone="info"
        title="Set up your income"
        action={<Button variant="tonal">Set income</Button>}
      >
        Add your salary to see how much you can spend each day.
      </AlertBanner>
      <AlertBanner tone="danger" role="alert" title="Couldn't save" onDismiss={() => {}}>
        Check your connection and try again.
      </AlertBanner>
    </div>
  ),
};
