import { CATEGORY_COLORS, type CategoryColor, type CategoryColorName } from '@/styles/tokens';

const BY_HEX = new Map<string, CategoryColorName>(CATEGORY_COLORS.map((c) => [c.hex, c.name]));

/** The API folds hex to lower case; accept either so a stray upper-case value still matches. */
export function isCategoryColor(value: string): value is CategoryColor {
  return BY_HEX.has(value.toLowerCase());
}

/** Name for the colour, for an accessible label (`t('colors.' + name)`). Unknown → slate. */
export function categoryColorName(hex: string): CategoryColorName {
  return BY_HEX.get(hex.toLowerCase()) ?? 'slate';
}
