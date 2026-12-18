import type { Meta, StoryObj } from '@storybook/react';
import { CATEGORY_COLORS } from '@/styles/tokens';
import { Badge } from './Badge';
import { ProgressBar } from './ProgressBar';

const meta: Meta = { title: 'Components/Badges & progress' };
export default meta;

/** The sheet's Badges & progress card. */
export const Sheet: StoryObj = {
  render: () => (
    <div className="max-w-xl space-y-5">
      <div className="flex flex-wrap gap-2">
        <Badge tone="safe">Saved $31.30</Badge>
        <Badge tone="over">Over $12.10</Badge>
        <Badge>No budget</Badge>
      </div>
      <ProgressBar label="Spent this month" value={61} />
      <ProgressBar label="Transport budget" value={105} />
    </div>
  ),
};

export const ProgressPlayground: StoryObj<typeof ProgressBar> = {
  render: (args) => (
    <div className="max-w-xl">
      <ProgressBar {...args} />
    </div>
  ),
  args: { label: 'Food budget', value: 72, showValue: true, hideLabel: false },
  argTypes: { value: { control: { type: 'range', min: 0, max: 150 } } },
};

/** "Where your money goes": one bar per category, in the category's own colour. */
export const CategoryBars: StoryObj = {
  render: () => (
    <div className="max-w-xl space-y-4">
      {[41, 20, 16, 14, 9].map((v, i) => (
        <ProgressBar
          key={v}
          label={['Food & drinks', 'Transport', 'Bills & phone', 'Shopping', 'Other'][i]!}
          value={v}
          color={CATEGORY_COLORS[[0, 1, 2, 4, 5][i]!]!.hex}
        />
      ))}
    </div>
  ),
};

/** On the primary Remaining card. */
export const Inverse: StoryObj = {
  render: () => (
    <div className="max-w-xl rounded-card bg-primary p-6">
      <ProgressBar label="Spent this month" value={61} tone="inverse" hideLabel />
    </div>
  ),
};
