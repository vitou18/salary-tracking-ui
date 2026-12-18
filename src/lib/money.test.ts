import { describe, expect, it } from 'vitest';
import { parseAmountInput } from './money';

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
