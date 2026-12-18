import type { Config } from 'tailwindcss';

const token = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: token('primary'), tint: token('primary-tint') },
        'on-primary': token('on-primary'),
        warning: {
          DEFAULT: token('warning'),
          tint: token('warning-tint'),
          border: token('warning-border'),
        },
        danger: { DEFAULT: token('danger'), tint: token('danger-tint') },
        ink: token('ink'),
        muted: token('muted'),
        border: token('border'),
        page: token('page'),
        surface: token('surface'),
        subtle: token('subtle'),
        cat: {
          food: token('cat-food'),
          transport: token('cat-transport'),
          bills: token('cat-bills'),
          shopping: token('cat-shopping'),
          health: token('cat-health'),
          other: token('cat-other'),
        },
      },
      fontFamily: {
        // Inter for Latin and digits; Khmer glyphs fall through to Noto Sans Khmer.
        sans: ['"Inter Variable"', '"Noto Sans Khmer"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['34px', { lineHeight: '40px', fontWeight: '700' }],
        h1: ['24px', { lineHeight: '32px', fontWeight: '700' }],
        h2: ['16px', { lineHeight: '24px', fontWeight: '600' }],
        body: ['14px', { lineHeight: '20px', fontWeight: '400' }],
        label: ['12px', { lineHeight: '16px', fontWeight: '500' }],
      },
      borderRadius: {
        control: '12px', // buttons, inputs
        card: '20px',
      },
      height: { control: '44px' },
      minHeight: { control: '44px' },
    },
  },
  plugins: [],
} satisfies Config;
