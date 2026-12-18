import { describe, expect, it } from 'vitest';
import { formatDate, localDate, zonedInstant } from './date';

describe("dates in the user's timezone", () => {
  it('localDate uses the zone, not UTC (expenses.md §2)', () => {
    expect(localDate('Asia/Phnom_Penh', new Date('2026-12-22T16:59:00Z'))).toBe('2026-12-22');
    expect(localDate('Asia/Phnom_Penh', new Date('2026-12-22T17:01:00Z'))).toBe('2026-12-23');
    expect(localDate('Europe/London', new Date('2026-12-22T17:01:00Z'))).toBe('2026-12-22');
  });

  it('zonedInstant turns a local wall-clock time into the instant', () => {
    expect(zonedInstant('2026-12-14', 'Asia/Phnom_Penh')).toBe('2026-12-14T05:00:00.000Z');
    expect(zonedInstant('2026-12-22', 'Asia/Phnom_Penh', '23:59')).toBe('2026-12-22T16:59:00.000Z');
    // Summer time: London is UTC+1 in July.
    expect(zonedInstant('2026-07-01', 'Europe/London')).toBe('2026-07-01T11:00:00.000Z');
  });

  it('formatDate', () => {
    expect(formatDate('2026-12-14', 'en')).toBe('14 Dec 2026');
  });
});
