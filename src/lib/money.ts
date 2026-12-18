import type { Amount, Currency } from '@/api/types';

/** The sign drawn before an amount. */
export const CURRENCY_SIGN: Record<Currency, string> = { USD: '$', KHR: '៛' };

/**
 * What the user typed → the string the API takes, or null when it is not an amount.
 * Separators and spaces are dropped ("1,200.50" → "1200.50"); nothing is rounded: a riel
 * amount with decimals or a dollar amount with 3 decimals is rejected, as the API would.
 * Pure string work, no floats (PLAN.md §9).
 */
export function parseAmountInput(input: string, currency: Currency): Amount | null {
  const s = input.replace(/[\s,]/g, '').replace(/^[$៛]/, '');
  const re = currency === 'USD' ? /^\d{1,9}(\.\d{1,2})?$/ : /^\d{1,12}$/;
  if (!re.test(s)) return null;
  const [whole = '0', frac] = s.split('.');
  const trimmed = whole.replace(/^0+(?=\d)/, '');
  return currency === 'USD' ? `${trimmed}.${(frac ?? '').padEnd(2, '0')}` : trimmed;
}

/**
 * "1200.50" → "$1,200.50", "2000000" → "៛2,000,000". String work only: amounts are never
 * turned into floats (PLAN.md §9). A leading "-" is kept: "-14.50" → "-$14.50".
 */
export function formatMoney(amount: Amount, currency: Currency): string {
  const negative = amount.startsWith('-');
  const [whole = '0', frac] = amount.replace(/^-/, '').split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const digits =
    currency === 'USD' ? `${grouped}.${(frac ?? '').padEnd(2, '0').slice(0, 2)}` : grouped;
  return `${negative ? '-' : ''}${CURRENCY_SIGN[currency]}${digits}`;
}
