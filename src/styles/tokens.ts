/**
 * Design tokens: the one source. Values follow design/DESIGN.md: a near-black canvas, flat card
 * surfaces, hairline borders and one yellow accent. tailwind.config.ts turns them into the
 * Tailwind theme and into CSS variables for light (`:root`) and dark (`html.dark`).
 *
 * Imported by tailwind.config.ts too, so this file must stay plain data: no imports, no JSX.
 */

/**
 * Semantic colours. Every key exists in both modes; a test checks text contrast in each.
 *
 * The yellow is split in two on purpose. `primary` is the fill (buttons, the add button, the
 * active page number) and always carries dark text. `accent` is yellow used as text, border,
 * ring or bar: on the dark canvas that is the same yellow, but yellow text on white is 1.4:1, so
 * in light mode the accent is a deep gold that reads at 5:1.
 */
export const colors = {
  light: {
    primary: '#FCD535', // primary buttons, add button, brand mark
    'primary-active': '#F0B90B', // primary pressed or hovered
    'on-primary': '#181A20', // text and icons on primary: always dark
    'primary-tint': '#FEF6D8', // selected, safe, active nav
    accent: '#8A6500', // links, active tab, selected borders, focus ring, bars
    'on-accent': '#FFFFFF', // check marks on an accent fill
    warning: '#C2410C', // over limit
    'warning-tint': '#FFF7ED', // alert banner
    'warning-border': '#FDBA74',
    danger: '#C81E3A', // log out, field errors, delete
    'danger-tint': '#FDEEF0',
    ink: '#181A20', // headings, body
    muted: '#6A7383', // labels, secondary text
    border: '#EAECEF', // hairlines: cards, inputs, dividers
    page: '#FAFAFA', // page background
    surface: '#FFFFFF', // cards, sheets, bars
    subtle: '#F5F5F5', // progress tracks, avatars, disabled, input fill
    // The dashboard's summary card: dark in both modes, its colour follows the money face's mood
    // (rich, good, nervous, nearly broke, over, broke). Text on it is light.
    'hero-rich': '#1E5B3E',
    'hero-good': '#24496E',
    'hero-nervous': '#5A5016',
    'hero-nearly': '#7B3B16',
    'hero-over': '#7A2422',
    'hero-broke': '#5E1A2C',
    'on-hero': '#FFFFFF', // the amount
    'on-hero-muted': '#DCD3D8', // labels and the figures under the amount
  },
  dark: {
    primary: '#FCD535',
    'primary-active': '#F0B90B',
    'on-primary': '#181A20',
    'primary-tint': '#2E2A16',
    accent: '#FCD535',
    'on-accent': '#181A20',
    warning: '#FB923C',
    'warning-tint': '#2B1D10',
    'warning-border': '#7C3A12',
    danger: '#F87171',
    'danger-tint': '#341A1E',
    ink: '#EAECEF', // not pure white: slightly cooler, as the design asks
    muted: '#929AA5',
    border: '#2B3139', // borders read as a surface step, not an ink line
    page: '#0B0E11', // near-black, never pure black
    surface: '#1E2329',
    subtle: '#2B3139',
    'hero-rich': '#1E5B3E',
    'hero-good': '#24496E',
    'hero-nervous': '#5A5016',
    'hero-nearly': '#7B3B16',
    'hero-over': '#7A2422',
    'hero-broke': '#5E1A2C',
    'on-hero': '#FFFFFF',
    'on-hero-muted': '#DCD3D8',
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

/**
 * Type scale: [size, line height, weight]. Display and titles are bold, as the design asks:
 * numbers need to read at a glance.
 */
export const fontSize = {
  display: ['36px', '40px', '700'], // big amounts
  h1: ['24px', '31px', '600'], // page titles
  h2: ['16px', '22px', '600'], // card titles
  body: ['14px', '21px', '400'],
  label: ['12px', '17px', '500'], // labels, captions, CAPS section headings
} as const;

export const fontFamily = {
  // Inter for words; Khmer glyphs fall through to Noto Sans Khmer.
  sans: ['"Inter Variable"', '"Noto Sans Khmer"', 'system-ui', 'sans-serif'],
  // Every amount, count and percent (the .num class): tabular figures that line up in columns.
  num: ['"IBM Plex Sans"', '"Inter Variable"', '"Noto Sans Khmer"', 'system-ui', 'sans-serif'],
} as const;

export const radius = {
  control: '6px', // buttons, inputs, nav items
  card: '12px', // cards, banners, pop-ups
  tile: '8px', // brand mark, icon tiles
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

/** Flat by design: depth comes from the canvas-to-card colour step, not from shadows. */
export const shadow = {
  card: '0 0 #0000',
  pop: '0 12px 32px rgb(0 0 0 / 0.28)', // pop-ups and menus still need to lift off the page
  fab: '0 6px 16px rgb(252 213 53 / 0.28)', // round Add spending button
} as const;

/** `#FCD535` → `252 213 53`, the form Tailwind needs for opacity modifiers. */
export function hexToRgbChannels(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
