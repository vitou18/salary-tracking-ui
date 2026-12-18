/**
 * Khmer calendar words, kept here because browsers cannot be trusted with them: Chrome and Edge
 * ship without Khmer date data, so `Intl` in `km-KH` quietly answers "December" (found in the
 * M10 Khmer check). Every date helper uses these when the language is Khmer, in every browser,
 * so Khmer screens read the same everywhere. Digits stay Western, as amounts do.
 */
export const KM_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ',
] as const;

/** Sunday first, as `Date.getUTCDay()` counts. */
export const KM_WEEKDAYS = ['អាទិត្យ', 'ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'] as const;

/** 1-based month → its Khmer name. */
export const kmMonth = (month: number): string => KM_MONTHS[(month - 1 + 12) % 12]!;

/** Weekday of a calendar date (UTC fields, so no zone can shift it). */
export const kmWeekday = (y: number, m: number, d: number): string =>
  KM_WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]!;

/** "3 ម៉ោងមុន", "ម្សិលមិញ", "2 ថ្ងៃមុន": past times only, which is all the app shows. */
export function kmAgo(hours: number): string {
  if (hours < 24) return `${hours} ម៉ោងមុន`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'ម្សិលមិញ' : `${days} ថ្ងៃមុន`;
}
