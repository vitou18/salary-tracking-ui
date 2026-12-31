import type { Meta, StoryObj } from '@storybook/react';
import { useTranslation } from 'react-i18next';
import { contrastRatio } from '@/lib/contrast';
import { CATEGORY_COLORS, colors, fontSize, radius, shadow, type ColorToken } from './tokens';

const meta: Meta = {
  title: 'Foundations/Tokens',
  parameters: { a11y: { test: 'todo' } },
};
export default meta;

const ROLE: Record<ColorToken, string> = {
  primary: 'Primary buttons, add button',
  'primary-active': 'Primary, pressed',
  'on-primary': 'Text on primary',
  accent: 'Links, selected, focus, bars',
  'on-accent': 'Switch knob, on',
  'primary-tint': 'Selected, safe',
  warning: 'Over limit',
  'warning-tint': 'Alert banner',
  'warning-border': 'Alert banner edge',
  danger: 'Log out, errors',
  'danger-tint': 'Danger button',
  ink: 'Headings, body',
  muted: 'Labels',
  border: 'Cards, inputs',
  page: 'Page',
  surface: 'Cards',
  subtle: 'Tracks, avatars',
  'hero-rich': 'Summary card, rich',
  'hero-good': 'Summary card, all good',
  'hero-nervous': 'Summary card, nervous',
  'hero-nearly': 'Summary card, nearly broke',
  'hero-over': 'Summary card, a little over',
  'hero-broke': 'Summary card, broke',
  'on-hero': 'Amount on summary card',
  'on-hero-muted': 'Labels on summary card',
};

const Heading = ({ children }: { children: string }) => (
  <h2 className="mb-4 text-label uppercase tracking-wider text-accent">{children}</h2>
);

/** Swatches read the live CSS variable, so the toolbar's dark mode switches them. */
export const Colors: StoryObj = {
  render: () => (
    <section className="rounded-card border border-border bg-surface p-card-lg">
      <Heading>Colors</Heading>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(Object.keys(ROLE) as ColorToken[]).map((name) => (
          <li key={name}>
            <div
              className="h-16 rounded-control border border-border"
              style={{ background: `rgb(var(--c-${name}))` }}
            />
            <p className="mt-2 text-body font-medium text-ink">{name}</p>
            <p className="num text-label text-muted">
              {colors.light[name]} · {colors.dark[name]}
            </p>
            <p className="text-label text-muted">{ROLE[name]}</p>
          </li>
        ))}
      </ul>
    </section>
  ),
};

const PAIRS: [ColorToken, ColorToken][] = [
  ['ink', 'surface'],
  ['muted', 'page'],
  ['primary', 'primary-tint'],
  ['on-primary', 'primary'],
  ['warning', 'warning-tint'],
  ['danger', 'danger-tint'],
];

/** The pairs the components use, with their contrast in each mode. The unit test enforces 4.5. */
export const Contrast: StoryObj = {
  render: () => (
    <section className="rounded-card border border-border bg-surface p-card-lg">
      <Heading>Text contrast (needs 4.5:1)</Heading>
      <div className="grid gap-3 sm:grid-cols-2">
        {PAIRS.map(([fg, bg]) => (
          <div
            key={`${fg}-${bg}`}
            className="flex items-center justify-between rounded-control px-4 py-3"
            style={{ background: `rgb(var(--c-${bg}))`, color: `rgb(var(--c-${fg}))` }}
          >
            <span className="font-medium">
              {fg} on {bg}
            </span>
            <span className="num text-label">
              {contrastRatio(colors.light[fg], colors.light[bg]).toFixed(2)} ·{' '}
              {contrastRatio(colors.dark[fg], colors.dark[bg]).toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </section>
  ),
};

function CategoryColorsView() {
  const { t } = useTranslation();
  return (
    <section className="rounded-card border border-border bg-surface p-card-lg">
      <Heading>Category colors (from the API, same in both modes)</Heading>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {CATEGORY_COLORS.map(({ hex, name }) => (
          <li key={hex} className="flex items-center gap-2">
            <span className="h-4 w-4 rounded" style={{ background: hex }} aria-hidden="true" />
            <span className="text-body text-ink">{t(`colors.${name}`)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 space-y-3">
        {CATEGORY_COLORS.slice(0, 4).map(({ hex, name }, i) => (
          <div key={hex}>
            <div className="mb-1 flex justify-between text-body text-ink">
              <span>{t(`colors.${name}`)}</span>
              <span className="num font-semibold">{[41, 20, 16, 9][i]}%</span>
            </div>
            <div className="h-2 rounded-pill bg-subtle">
              <div
                className="h-2 rounded-pill"
                style={{ width: `${[41, 20, 16, 9][i]}%`, background: hex }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export const CategoryColors: StoryObj = { render: () => <CategoryColorsView /> };

const SAMPLE: Record<keyof typeof fontSize, string> = {
  display: '$137.60',
  h1: 'Dashboard',
  h2: 'Where your money goes',
  body: 'Lunch with team · Food & drinks',
  label: 'MONTHLY INCOME',
};

// Spelled out so Tailwind sees every class name.
const TEXT_CLASS: Record<keyof typeof fontSize, string> = {
  display: 'text-display num',
  h1: 'text-h1',
  h2: 'text-h2',
  body: 'text-body',
  label: 'text-label',
};

export const Typography: StoryObj = {
  render: () => (
    <section className="rounded-card border border-border bg-surface p-card-lg">
      <Heading>Typography</Heading>
      <dl className="divide-y divide-border">
        {(Object.keys(fontSize) as (keyof typeof fontSize)[]).map((name) => (
          <div key={name} className="flex items-baseline gap-6 py-3">
            <dt className="w-32 shrink-0 text-label text-muted">
              {name} {fontSize[name][0].replace('px', '')}/{fontSize[name][2]}
            </dt>
            <dd className={`${TEXT_CLASS[name]} text-ink`}>{SAMPLE[name]}</dd>
          </div>
        ))}
        <div className="flex items-baseline gap-6 py-3">
          <dt className="w-32 shrink-0 text-label text-muted">Khmer body</dt>
          <dd className="text-body text-ink">ចំណាយថ្ងៃនេះ · អាហារ និងភេសជ្ជៈ ៛ ៥០,០០០</dd>
        </div>
      </dl>
      <p className="mt-4 text-label text-muted">
        Inter, with Noto Sans Khmer for Khmer. Amounts use tabular figures (class <code>num</code>).
      </p>
    </section>
  ),
};

export const RadiusAndShadow: StoryObj = {
  name: 'Radius & shadow',
  render: () => (
    <section className="rounded-card border border-border bg-surface p-card-lg">
      <Heading>Radius</Heading>
      <div className="flex flex-wrap gap-6">
        {(Object.keys(radius) as (keyof typeof radius)[]).map((name) => (
          <div key={name} className="text-center">
            <div
              className="h-16 w-24 border-2 border-accent bg-primary-tint"
              style={{ borderRadius: radius[name] }}
            />
            <p className="mt-2 text-label text-muted">
              {name} · {radius[name] === '9999px' ? 'full' : radius[name]}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-8" />
      <Heading>Shadow</Heading>
      <div className="flex flex-wrap gap-6">
        {(Object.keys(shadow) as (keyof typeof shadow)[]).map((name) => (
          <div key={name} className="text-center">
            <div
              className="h-16 w-24 rounded-control bg-surface"
              style={{ boxShadow: shadow[name] }}
            />
            <p className="mt-2 text-label text-muted">{name}</p>
          </div>
        ))}
      </div>
    </section>
  ),
};
