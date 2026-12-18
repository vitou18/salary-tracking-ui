import { describe, expect, it } from 'vitest';
import {
  addMonths,
  compareMonths,
  currentMonth,
  formatMonth,
  formatMonthName,
  isMonthKey,
  ordinalDay,
  type MonthKey,
} from './month';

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
    expect(formatMonth('2026-12' as MonthKey, 'km')).toBe('ធ្នូ 2026');
    expect(formatMonthName('2026-01' as MonthKey, 'km')).toBe('មករា');
  });
});

describe('currentMonth and ordinalDay', () => {
  it("uses the user's timezone at a month boundary", () => {
    const utcLastDay = new Date('2026-12-31T20:00:00Z'); // already 1 January in Phnom Penh
    expect(currentMonth('Asia/Phnom_Penh', utcLastDay)).toBe('2027-01');
    expect(currentMonth('UTC', utcLastDay)).toBe('2026-12');
  });

  it('writes paydays as ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 21, 22, 23, 28].map((d) => ordinalDay(d, 'en'))).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '21st',
      '22nd',
      '23rd',
      '28th',
    ]);
    expect(ordinalDay(5, 'km')).toBe('ថ្ងៃទី 5');
  });
});
