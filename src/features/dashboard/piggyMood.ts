import type { Amount, Currency } from '@/api/types';
import { toMinor } from '@/lib/money';

/**
 * How the piggy bank feels about the month, from what is left of the income:
 * half or more left: happy (a coin drops in); a fifth or more: okay; less: worried;
 * below zero: broke (cracked and cross). No income or no remaining: okay.
 */
export type PiggyMood = 'happy' | 'okay' | 'worried' | 'broke';

export function piggyMood(
  income: Amount | null,
  remaining: Amount | null,
  currency: Currency,
): PiggyMood {
  if (income === null || remaining === null) return 'okay';
  const left = toMinor(remaining, currency);
  if (left < 0) return 'broke';
  const total = toMinor(income, currency);
  if (total <= 0) return 'okay';
  const share = left / total;
  if (share < 0.2) return 'worried';
  if (share < 0.5) return 'okay';
  return 'happy';
}
