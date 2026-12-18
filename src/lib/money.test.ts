import { describe, expect, it } from 'vitest';
import { formatMoney, parseAmountInput } from './money';

describe('parseAmountInput', () => {
  it('normalises dollars to two decimals', () => {
    expect(parseAmountInput('350', 'USD')).toBe('350.00');
    expect(parseAmountInput('$1,200.5', 'USD')).toBe('1200.50');
    expect(parseAmountInput('007.25', 'USD')).toBe('7.25');
  });
  it('keeps riel whole', () => {
    expect(parseAmountInput('2,000,000', 'KHR')).toBe('2000000');
    expect(parseAmountInput('៛ 50000', 'KHR')).toBe('50000');
  });
  it('rejects what the API would reject, rather than rounding', () => {
    expect(parseAmountInput('1000.50', 'KHR')).toBeNull();
    expect(parseAmountInput('12.505', 'USD')).toBeNull();
    expect(parseAmountInput('-5', 'USD')).toBeNull();
    expect(parseAmountInput('abc', 'USD')).toBeNull();
    expect(parseAmountInput('', 'USD')).toBeNull();
  });
});

describe('formatMoney', () => {
  it('groups thousands and keeps the currency decimals', () => {
    expect(formatMoney('350.00', 'USD')).toBe('$350.00');
    expect(formatMoney('1200.5', 'USD')).toBe('$1,200.50');
    expect(formatMoney('2000000', 'KHR')).toBe('៛2,000,000');
    expect(formatMoney('-14.50', 'USD')).toBe('-$14.50');
    expect(formatMoney('0', 'USD')).toBe('$0.00');
  });
});
