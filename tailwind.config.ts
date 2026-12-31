import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';
import {
  colors,
  fontFamily,
  fontSize,
  hexToRgbChannels,
  radius,
  shadow,
  spacing,
  type ColorToken,
} from './src/styles/tokens';

/** CSS variables for one mode: `--c-primary: 252 213 53`. */
const cssVars = (mode: keyof typeof colors) =>
  Object.fromEntries(
    Object.entries(colors[mode]).map(([name, hex]) => [`--c-${name}`, hexToRgbChannels(hex)]),
  );

const color = (name: ColorToken) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx,mdx}', './.storybook/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: color('primary'),
          active: color('primary-active'),
          tint: color('primary-tint'),
        },
        'on-primary': color('on-primary'),
        accent: color('accent'),
        'on-accent': color('on-accent'),
        warning: {
          DEFAULT: color('warning'),
          tint: color('warning-tint'),
          border: color('warning-border'),
        },
        danger: { DEFAULT: color('danger'), tint: color('danger-tint') },
        ink: color('ink'),
        muted: color('muted'),
        border: color('border'),
        page: color('page'),
        surface: color('surface'),
        subtle: color('subtle'),
        hero: {
          rich: color('hero-rich'),
          good: color('hero-good'),
          nervous: color('hero-nervous'),
          nearly: color('hero-nearly'),
          over: color('hero-over'),
          broke: color('hero-broke'),
          ink: color('on-hero'),
          muted: color('on-hero-muted'),
        },
      },
      fontFamily: { sans: [...fontFamily.sans], num: [...fontFamily.num] },
      fontSize: Object.fromEntries(
        Object.entries(fontSize).map(([name, [size, lineHeight, fontWeight]]) => [
          name,
          [size, { lineHeight, fontWeight }],
        ]),
      ),
      borderRadius: { ...radius },
      spacing: { ...spacing },
      boxShadow: { ...shadow },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ':root': { ...cssVars('light'), colorScheme: 'light' },
        'html.dark': { ...cssVars('dark'), colorScheme: 'dark' },
      });
    }),
  ],
} satisfies Config;
