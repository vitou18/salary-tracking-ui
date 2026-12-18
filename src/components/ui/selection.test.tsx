import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';
import { Chip } from './Chip';
import { ColorSwatches } from './ColorSwatches';
import { Segmented } from './Segmented';
import { Toggle } from './Toggle';

describe('Toggle', () => {
  function Controlled() {
    const [on, setOn] = useState(false);
    return <Toggle label="Dark mode" checked={on} onChange={setOn} />;
  }

  it('is a switch named by its label; clicking the label flips it', async () => {
    render(<Controlled />);
    const toggle = screen.getByRole('switch', { name: 'Dark mode' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(screen.getByText('Dark mode'));
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('flips with the keyboard', async () => {
    render(<Controlled />);
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(screen.getByRole('switch', { name: 'Dark mode' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });
});

describe('Checkbox', () => {
  it('is a native checkbox named by its label', async () => {
    render(<Checkbox label="Remember me" />);
    const box = screen.getByRole('checkbox', { name: 'Remember me' });
    await userEvent.click(screen.getByText('Remember me'));
    expect(box).toBeChecked();
  });
});

describe('Segmented', () => {
  function Controlled({ onChange }: { onChange: (v: string) => void }) {
    const [value, setValue] = useState<'auto' | 'custom'>('auto');
    return (
      <Segmented
        label="Daily limit"
        value={value}
        onChange={(v) => {
          setValue(v);
          onChange(v);
        }}
        options={[
          { value: 'auto', label: 'Auto' },
          { value: 'custom', label: 'Custom' },
        ]}
      />
    );
  }

  it('is a named radio group; arrow keys move the choice', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    expect(screen.getByRole('radiogroup', { name: 'Daily limit' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Custom' })).toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith('custom');
  });
});

describe('Chip', () => {
  it('reports its selected state as pressed', () => {
    render(
      <>
        <Chip label="All" selected />
        <Chip label="Transport" color="#f59e0b" />
      </>,
    );
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Transport' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});

describe('ColorSwatches', () => {
  function Controlled() {
    const [color, setColor] = useState('#ef4444');
    return <ColorSwatches label="Colour" value={color} onChange={setColor} />;
  }

  it('is a group of twelve radios named by colour; arrow keys move the choice', async () => {
    render(<Controlled />);
    const group = screen.getByRole('group', { name: 'Colour' });
    expect(group.querySelectorAll('input[type=radio]')).toHaveLength(12);
    expect(screen.getByRole('radio', { name: 'Red' })).toBeChecked();

    await userEvent.click(screen.getByRole('radio', { name: 'Teal' }));
    expect(screen.getByRole('radio', { name: 'Teal' })).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Cyan' })).toBeChecked();
  });
});
