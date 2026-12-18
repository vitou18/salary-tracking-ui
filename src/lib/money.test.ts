import { describe, expect, it } from 'vitest';
import { formatMoney, fromMinor, parseAmountInput, toMinor } from './money';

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

describe('toMinor / fromMinor', () => {
  it('turns amounts into whole cents or riel and back', () => {
    expect(toMinor('12.5', 'USD')).toBe(1250);
    expect(toMinor('0.05', 'USD')).toBe(5);
    expect(toMinor('-14.50', 'USD')).toBe(-1450);
    expect(toMinor('2000000', 'KHR')).toBe(2000000);
    expect(fromMinor(1250, 'USD')).toBe('12.50');
    expect(fromMinor(-5, 'USD')).toBe('-0.05');
    expect(fromMinor(64516, 'KHR')).toBe('64516');
  });

  it('adds without float drift', () => {
    const sum = ['0.10', '0.20', '0.70'].reduce((n, a) => n + toMinor(a, 'USD'), 0);
    expect(fromMinor(sum, 'USD')).toBe('1.00');
  });
});
