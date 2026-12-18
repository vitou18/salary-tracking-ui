import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { CATEGORY_COLORS } from '@/styles/tokens';
import { Checkbox } from './Checkbox';
import { Chip } from './Chip';
import { ColorSwatches } from './ColorSwatches';
import { Segmented } from './Segmented';
import { Toggle } from './Toggle';

const meta: Meta = { title: 'Components/Selection controls' };
export default meta;

function SheetView() {
  const [on, setOn] = useState(true);
  const [off, setOff] = useState(false);
  const [mode, setMode] = useState<'auto' | 'custom'>('auto');
  const [filter, setFilter] = useState('all');
  const [threshold, setThreshold] = useState('80');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <Toggle label="Warn me" hideLabel checked={on} onChange={setOn} />
        <Toggle label="Weekly summary" hideLabel checked={off} onChange={setOff} />
        <Checkbox label="Remember me" defaultChecked />
        <Segmented
          label="Daily limit"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'auto', label: 'Auto' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {['all', 'Food & drinks', 'Transport'].map((f) => (
          <Chip
            key={f}
            label={f === 'all' ? 'All' : f}
            selected={filter === f}
            onClick={() => setFilter(f)}
          />
        ))}
        {['80', '100'].map((p) => (
          <Chip
            key={p}
            label={`${p}%`}
            selected={threshold === p}
            onClick={() => setThreshold(p)}
          />
        ))}
      </div>
    </div>
  );
}

/** The sheet's Selection controls card. */
export const Sheet: StoryObj = { render: () => <SheetView /> };

function SettingsRows() {
  const [dark, setDark] = useState(false);
  const [alerts, setAlerts] = useState(true);
  return (
    <div className="max-w-md divide-y divide-border rounded-card border border-border bg-surface">
      <Toggle className="px-5 py-4" label="Dark mode" checked={dark} onChange={setDark} />
      <Toggle
        className="px-5 py-4"
        label="Warn when today is over the limit"
        description="Shows a banner on the dashboard"
        checked={alerts}
        onChange={setAlerts}
      />
    </div>
  );
}

/** Toggle with a visible label: the settings-row form. */
export const ToggleRows: StoryObj = { render: () => <SettingsRows /> };

function CurrencySwitch() {
  const [currency, setCurrency] = useState<'USD' | 'KHR'>('USD');
  return (
    <Segmented
      label="Currency"
      value={currency}
      onChange={setCurrency}
      options={[
        { value: 'USD', label: 'USD $' },
        { value: 'KHR', label: 'KHR ៛' },
      ]}
    />
  );
}

export const CurrencySegmented: StoryObj = {
  name: 'Segmented: currency',
  render: () => <CurrencySwitch />,
};

export const CategoryChips: StoryObj = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {CATEGORY_COLORS.slice(0, 6).map(({ hex, name }, i) => (
        <Chip key={hex} label={name} color={hex} selected={i === 0} />
      ))}
    </div>
  ),
};

function Swatches() {
  const [color, setColor] = useState<string>(CATEGORY_COLORS[9].hex);
  return (
    <div className="max-w-sm">
      <ColorSwatches label="Color" value={color} onChange={setColor} />
    </div>
  );
}

/** The category colour picker (Settings › Categories design). */
export const CategoryColors: StoryObj = { render: () => <Swatches /> };

export const Disabled: StoryObj = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      <Toggle label="Off" hideLabel checked={false} onChange={() => {}} disabled />
      <Checkbox label="Can't change" disabled />
      <Chip label="Locked" disabled />
    </div>
  ),
};
