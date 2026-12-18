import type { Meta, StoryObj } from '@storybook/react';
import { Icon } from './Icon';
import { ICONS, type IconName } from './icons';

const meta: Meta<typeof Icon> = {
  title: 'Components/Icon',
  component: Icon,
  args: { name: 'home', size: 24 },
  argTypes: { name: { control: 'select', options: Object.keys(ICONS) } },
};
export default meta;

export const Playground: StoryObj<typeof Icon> = {};

/** The sheet's 30 icons, by its names. 24 px grid, 2 px stroke, colour from the text. */
export const All: StoryObj = {
  render: () => (
    <ul className="grid max-w-4xl grid-cols-5 gap-2 sm:grid-cols-10">
      {(Object.keys(ICONS) as IconName[]).map((name) => (
        <li
          key={name}
          className="flex flex-col items-center gap-2 rounded-control border border-border bg-surface py-4 text-ink"
        >
          <Icon name={name} size={24} />
          <span className="text-label font-normal text-muted">{name}</span>
        </li>
      ))}
    </ul>
  ),
};
