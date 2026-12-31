import type { Amount, Currency } from '@/api/types';
import { toMinor } from '@/lib/money';

/** How the money face feels; see `moneyMood` for when. */
export type MoneyMood = 'rich' | 'good' | 'nervous' | 'nearly' | 'over' | 'broke';

/** From relaxed to broke: the order of the scale under the amount. */
export const MOODS: readonly MoneyMood[] = ['rich', 'good', 'nervous', 'nearly', 'over', 'broke'];

/**
 * The $10 edge, in minor units: $10.00, or ៛40,000 (about $10). This much left or less is nearly
 * broke; nothing left, or over by up to this much, is "over"; further over is broke.
 */
const EDGE: Record<Currency, number> = { USD: 1000, KHR: 40000 };

export interface MoodInput {
  currency: Currency;
  income: Amount | null;
  remaining: Amount | null;
  /** Spent today, and one day's limit: going over it today costs the face a step. */
  spentToday: Amount;
  dailyLimit: Amount | null;
  daysInMonth: number;
  /** Days left including today; 0 for a past month. */
  daysRemaining: number;
}

/**
 * How the money face feels about the month. The edges are fixed amounts, whatever the income:
 * more than $10 over: broke; nothing left or over by up to $10: over; $10 or less left: nearly
 * broke.
 *
 * Between them the pace counts, not only what is left: what can still be spent each day against
 * one day's share of the income (`pace`, 1 = right on plan). Half the income gone on day 25 is
 * fine; half gone on day 5 is not.
 * - rich: well ahead (pace 1.25 or more, with at least 30% left), or most of it still there and
 *   on plan (60% or more left, pace 0.95 or more), as just after payday;
 * - good: about on plan (pace 0.85 or more);
 * - nervous: behind.
 * A month that is over is judged by what was saved: 20% or more: rich; 5% or more: good.
 * Spending more than the daily limit today takes one step off rich or good.
 * No income or no remaining: good, a neutral face.
 */
export function moneyMood(m: MoodInput): MoneyMood {
  const c = m.currency;
  if (m.income === null || m.remaining === null) return 'good';
  const left = toMinor(m.remaining, c);
  if (left < -EDGE[c]) return 'broke';
  if (left < 0) return 'over';
  const total = toMinor(m.income, c);
  if (total <= 0) return 'good';
  if (left === 0) return 'over';
  if (left <= EDGE[c]) return 'nearly';

  const share = left / total;
  if (m.daysRemaining <= 0) return share >= 0.2 ? 'rich' : share >= 0.05 ? 'good' : 'nervous';

  const pace = left / m.daysRemaining / (total / m.daysInMonth);
  const mood: MoneyMood =
    (pace >= 1.25 && share >= 0.3) || (share >= 0.6 && pace >= 0.95)
      ? 'rich'
      : pace >= 0.85
        ? 'good'
        : 'nervous';

  const overToday = m.dailyLimit !== null && toMinor(m.spentToday, c) > toMinor(m.dailyLimit, c);
  if (overToday) return mood === 'rich' ? 'good' : mood === 'good' ? 'nervous' : mood;
  return mood;
}
