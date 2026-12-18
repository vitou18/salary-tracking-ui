import { describe, expect, it } from 'vitest';
import { contrastRatio } from '@/lib/contrast';
import en from '@/i18n/en.json';
import { CATEGORY_COLORS, colors, type ColorToken } from './tokens';

/** Text colour on background, as the components use them. All need 4.5:1 (WCAG AA). */
const TEXT_PAIRS: [text: ColorToken, background: ColorToken][] = [
  ['ink', 'page'],
  ['ink', 'surface'],
  ['ink', 'subtle'], // avatar initials, disabled-looking rows
  ['muted', 'page'],
  ['muted', 'surface'],
  ['primary', 'surface'], // text links, active tab
  ['primary', 'page'],
  ['primary', 'primary-tint'], // active nav item, "Saved" badge
  ['on-primary', 'primary'], // primary button
  ['warning', 'warning-tint'], // alert banner, "Over" badge
  ['warning', 'surface'], // over-limit numbers
  ['danger', 'surface'], // field errors
  ['danger', 'danger-tint'], // Log out button
];

describe.each(['light', 'dark'] as const)('%s mode tokens', (mode) => {
  const c = colors[mode];

  it.each(TEXT_PAIRS)('%s on %s reaches 4.5:1', (text, background) => {
    expect(contrastRatio(c[text], c[background])).toBeGreaterThanOrEqual(4.5);
  });

  it('faded text reaches 4.5:1: Remaining card labels, unselected Segmented options', () => {
    // Found by the M11 browser check: at 85 % the light labels were 4.41:1.
    const blend = (fg: string, bg: string, alpha: number) =>
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round(
            parseInt(fg.slice(i, i + 2), 16) * alpha +
              parseInt(bg.slice(i, i + 2), 16) * (1 - alpha),
          )
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
    const label = blend(c['on-primary'], c.primary, 0.9);
    expect(contrastRatio(label, c.primary)).toBeGreaterThanOrEqual(4.5);
    // Unselected option of a Segmented control: ink at 65 % on the subtle track (muted was 4.39:1).
    expect(contrastRatio(blend(c.ink, c.subtle, 0.65), c.subtle)).toBeGreaterThanOrEqual(4.5);
  });

  it('focus ring (primary) reaches 3:1 against the page', () => {
    expect(contrastRatio(c.primary, c.page)).toBeGreaterThanOrEqual(3);
  });
});

describe('tokens', () => {
  it('light and dark define the same colour names', () => {
    expect(Object.keys(colors.dark).sort()).toEqual(Object.keys(colors.light).sort());
  });

  it('category palette is the API list, lower case, with a translated name each', () => {
    expect(CATEGORY_COLORS).toHaveLength(12);
    for (const { hex, name } of CATEGORY_COLORS) {
      expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(en.colors).toHaveProperty(name);
    }
  });
});
