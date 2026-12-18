import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Input } from './Input';
import { Select } from './Select';
import { Textarea } from './Textarea';

describe('Input', () => {
  it('is named by its label and reads its hint', () => {
    render(<Input label="Name" hint="Shown on reports" />);
    const input = screen.getByRole('textbox', { name: 'Name' });
    expect(input).toHaveAccessibleDescription('Shown on reports');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('marks an error as invalid and reads the message instead of the hint', () => {
    render(
      <Input label="Email" type="email" hint="We never share it" error="Enter a valid email" />,
    );
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter a valid email');
    expect(screen.queryByText('We never share it')).not.toBeInTheDocument();
  });

  it('keeps a caller aria-describedby alongside the error', () => {
    render(
      <>
        <p id="extra">Live hint</p>
        <Input label="Amount" aria-describedby="extra" error="Too large" />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveAccessibleDescription(
      'Live hint Too large',
    );
  });

  it('shows a currency prefix without putting it in the value', async () => {
    render(<Input label="Amount" prefix="$" inputMode="decimal" />);
    const input = screen.getByRole('textbox', { name: 'Amount' });
    await userEvent.type(input, '12.50');
    expect(input).toHaveValue('12.50');
    expect(screen.getByText('$')).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps a hidden label for screen readers', () => {
    render(<Input label="Search by name" hideLabel placeholder="Search by name" />);
    expect(screen.getByRole('textbox', { name: 'Search by name' })).toBeInTheDocument();
  });
});

describe('Select and Textarea', () => {
  it('are named by their labels and show errors the same way', () => {
    render(
      <>
        <Select label="Category" error="Pick a category" defaultValue="">
          <option value="">Choose…</option>
          <option value="food">Food & drinks</option>
        </Select>
        <Textarea label="Note" />
      </>,
    );
    const select = screen.getByRole('combobox', { name: 'Category' });
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('Pick a category');
    expect(screen.getByRole('textbox', { name: 'Note' })).toBeInTheDocument();
  });
});
