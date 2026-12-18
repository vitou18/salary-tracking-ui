import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { Button, IconButton } from './Button';
import { ICONS, type IconName } from './icons';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Add spending', onClick: fn() },
  argTypes: {
    icon: { control: 'select', options: [undefined, ...Object.keys(ICONS)] },
    variant: { control: 'inline-radio' },
    size: { control: 'inline-radio' },
  },
};
export default meta;
type Story = StoryObj<typeof Button>;

export const Playground: Story = { args: { variant: 'primary', icon: 'plus' } };

/** The sheet's row: Primary · Secondary · Tonal · Text link · Danger · Icon button · Disabled. */
export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button icon="plus">Add spending</Button>
      <Button variant="secondary">Cancel</Button>
      <Button variant="tonal" icon="download">
        Export
      </Button>
      <Button variant="text">View report</Button>
      <Button variant="danger" icon="logout">
        Log out
      </Button>
      <IconButton icon="edit" label="Edit" />
      <Button disabled>Disabled</Button>
    </div>
  ),
};

export const Loading: Story = { args: { loading: true, children: 'Saving' } };

export const FullWidthLarge: Story = {
  name: 'Full width, large (Log in)',
  args: { size: 'lg', block: true, children: 'Log in' },
  decorators: [(Story) => <div className="max-w-sm">{Story()}</div>],
};

export const IconButtons: Story = {
  render: () => (
    <div className="flex gap-3">
      {(['edit', 'delete', 'back', 'next', 'more'] as IconName[]).map((icon) => (
        <IconButton key={icon} icon={icon} label={icon} />
      ))}
      <IconButton icon="close" label="Close" variant="ghost" />
    </div>
  ),
};
