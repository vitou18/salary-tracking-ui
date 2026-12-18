import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { IconButton } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { Textarea } from './Textarea';

const meta: Meta<typeof Input> = {
  title: 'Components/Fields',
  component: Input,
  args: { label: 'Name', placeholder: 'Iced coffee' },
};
export default meta;
type Story = StoryObj<typeof Input>;

export const Playground: Story = {};

/** The sheet's Inputs card. */
export const Sheet: Story = {
  render: () => (
    <div className="grid max-w-3xl gap-x-4 gap-y-5 sm:grid-cols-2">
      <Input label="Name" defaultValue="Iced coffee" />
      <Input label="Amount" prefix="$" inputMode="decimal" defaultValue="12.50" />
      <Select label="Category" defaultValue="food">
        <option value="food">Food & drinks</option>
        <option value="transport">Transport</option>
      </Select>
      <Input label="Search" placeholder="Search by name" type="search" />
      <Input label="Email" type="email" defaultValue="dara@" error="Enter a valid email" />
      <Textarea label="Note" defaultValue="Morning coffee" />
    </div>
  ),
};

export const RielAmount: Story = {
  name: 'Amount in riel',
  args: { label: 'Amount', prefix: '៛', inputMode: 'numeric', defaultValue: '50,000' },
};

export const WithHint: Story = {
  args: { label: 'Payday', hint: 'Day of the month your salary arrives', defaultValue: '1' },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: 'sok@example.com' } };

function PasswordField() {
  const [shown, setShown] = useState(false);
  return (
    <Input
      label="Password"
      type={shown ? 'text' : 'password'}
      defaultValue="correct horse"
      autoComplete="current-password"
      suffix={
        <IconButton
          variant="ghost"
          icon={shown ? 'eye-off' : 'eye'}
          label={shown ? 'Hide password' : 'Show password'}
          onClick={() => setShown((s) => !s)}
        />
      }
    />
  );
}

export const Password: Story = {
  render: () => (
    <div className="max-w-sm">
      <PasswordField />
    </div>
  ),
};
