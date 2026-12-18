import { describe, expect, it } from 'vitest';
import { addMonths, compareMonths, formatMonth, isMonthKey, type MonthKey } from './month';

describe('month helpers', () => {
  it('validates YYYY-MM', () => {
    expect(isMonthKey('2026-12')).toBe(true);
    expect(isMonthKey('2026-13')).toBe(false);
    expect(isMonthKey('2026-1')).toBe(false);
  });

  it('adds across year ends both ways', () => {
    expect(addMonths('2026-12' as MonthKey, 1)).toBe('2027-01');
    expect(addMonths('2027-01' as MonthKey, -1)).toBe('2026-12');
    expect(addMonths('2026-12' as MonthKey, -6)).toBe('2026-06');
  });

  it('compares', () => {
    expect(compareMonths('2026-11' as MonthKey, '2026-12' as MonthKey)).toBe(-1);
    expect(compareMonths('2026-12' as MonthKey, '2026-12' as MonthKey)).toBe(0);
  });

  it('formats in English and Khmer', () => {
    expect(formatMonth('2026-12' as MonthKey, 'en')).toBe('December 2026');
    expect(formatMonth('2026-12' as MonthKey, 'en', 'short')).toBe('Dec 2026');
    expect(formatMonth('2026-12' as MonthKey, 'km')).toMatch(/ធ្នូ/);
  });
});
