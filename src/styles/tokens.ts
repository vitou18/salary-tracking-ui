/**
 * Design tokens: the one source. Values come from the "Components & icons" page of the design
 * (docs/design/Components & icons copy.png). tailwind.config.ts turns them into the Tailwind
 * theme and into CSS variables for light (`:root`) and dark (`html.dark`).
 *
 * Imported by tailwind.config.ts too, so this file must stay plain data: no imports, no JSX.
 */

/** Semantic colours. Every key exists in both modes; a test checks text contrast in each. */
export const colors = {
  light: {
    primary: '#0F766E', // buttons, links
    'on-primary': '#FFFFFF', // text and icons on primary
    'primary-tint': '#F0FDFA', // selected, safe, active nav
    warning: '#C2410C', // over limit
    'warning-tint': '#FFF7ED', // alert banner
    'warning-border': '#FDBA74',
    danger: '#B91C1C', // log out, field errors, delete
    'danger-tint': '#FEF2F2',
    ink: '#111827', // headings, body
    muted: '#6B7280', // labels, secondary text
    border: '#E5E7EB', // cards, inputs
    page: '#F6F7F9', // page background
    surface: '#FFFFFF', // cards, sheets, bars
    subtle: '#F3F4F6', // progress tracks, avatars, disabled
  },
  dark: {
    primary: '#2DD4BF',
    'on-primary': '#042F2E',
    'primary-tint': '#132E2E',
    warning: '#FB923C',
    'warning-tint': '#2B180C',
    'warning-border': '#7C2D12',
    danger: '#F87171',
    'danger-tint': '#321212',
    ink: '#F3F4F6',
    muted: '#9CA3AF',
    border: '#262D3A',
    page: '#0B0F17',
    surface: '#141923',
    subtle: '#1F2632',
  },
} as const;

export type ColorToken = keyof (typeof colors)['light'];

/**
 * Category colours. The API accepts exactly these twelve (docs/api/categories.md §3) and sends
 * the hex back on every category, so they are data, not theme: draw them with an inline style.
 * They are the same in both modes. Colour is never the only signal: the category name is always
 * shown next to it.
 */
export const CATEGORY_COLORS = [
  { hex: '#ef4444', name: 'red' },
  { hex: '#f59e0b', name: 'amber' },
  { hex: '#3b82f6', name: 'blue' },
  { hex: '#10b981', name: 'emerald' },
  { hex: '#8b5cf6', name: 'violet' },
  { hex: '#64748b', name: 'slate' },
  { hex: '#ec4899', name: 'pink' },
  { hex: '#f97316', name: 'orange' },
  { hex: '#84cc16', name: 'lime' },
  { hex: '#14b8a6', name: 'teal' },
  { hex: '#06b6d4', name: 'cyan' },
  { hex: '#6366f1', name: 'indigo' },
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number]['hex'];
export type CategoryColorName = (typeof CATEGORY_COLORS)[number]['name'];

/** Type scale: [size, line height, weight]. Font: Inter, numbers with tabular figures. */
export const fontSize = {
  display: ['34px', '40px', '700'], // big amounts
  h1: ['24px', '32px', '700'], // page titles
  h2: ['16px', '24px', '600'], // card titles
  body: ['14px', '20px', '400'],
  label: ['12px', '16px', '500'], // labels, captions, CAPS section headings
} as const;

export const fontFamily = {
  // Inter for Latin and digits; Khmer glyphs fall through to Noto Sans Khmer.
  sans: ['"Inter Variable"', '"Noto Sans Khmer"', 'system-ui', 'sans-serif'],
} as const;

export const radius = {
  control: '12px', // buttons, inputs, chips' container, nav items
  card: '20px', // cards, banners, pop-ups
  tile: '18px', // brand mark, icon tiles
  pill: '9999px', // badges, filter chips, toggles, round add button
} as const;

/**
 * Named spacing on top of Tailwind's 4 px scale, for the gaps the design repeats.
 * Anything else uses the default scale (p-4 = 16 px).
 */
export const spacing = {
  control: '44px', // button and input height
  card: '20px', // card padding (phone)
  'card-lg': '24px', // card padding (desktop)
  section: '24px', // gap between cards and sections
} as const;

export const shadow = {
  card: '0 1px 2px rgb(17 24 39 / 0.04)',
  pop: '0 12px 32px rgb(17 24 39 / 0.16)', // pop-ups, menus
  fab: '0 8px 20px rgb(15 118 110 / 0.30)', // round Add spending button
} as const;

/** `#0F766E` → `15 118 110`, the form Tailwind needs for opacity modifiers. */
export function hexToRgbChannels(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
