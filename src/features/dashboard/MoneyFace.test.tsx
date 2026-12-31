import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MoneyFace } from './MoneyFace';
import { moneyMood, type MoodInput } from './moneyMood';

/** A 30-day month with $3,000 income ($100 a day), nothing spent today. */
const mood = (remaining: string | null, daysRemaining: number, more: Partial<MoodInput> = {}) =>
  moneyMood({
    currency: 'USD',
    income: '3000.00',
    remaining,
    spentToday: '0.00',
    dailyLimit: '100.00',
    daysInMonth: 30,
    daysRemaining,
    ...more,
  });

describe('moneyMood', () => {
  it('judges what is left against how much of the month is left', () => {
    // half gone on day 25 (6 days left): far ahead of plan
    expect(mood('1500.00', 6)).toBe('rich');
    // half gone on day 5 (26 days left): $57 a day against $100
    expect(mood('1500.00', 26)).toBe('nervous');
    // half gone at mid-month: on plan
    expect(mood('1500.00', 15)).toBe('good');
  });

  it('feels rich just after payday, and nervous when payday money goes fast', () => {
    expect(mood('3000.00', 30)).toBe('rich');
    expect(mood('2100.00', 30)).toBe('nervous'); // 30% gone on day 1
  });

  it('needs at least 30% left to feel rich on pace alone', () => {
    expect(mood('600.00', 2)).toBe('good'); // 20% left, two days to go
    expect(mood('900.00', 2)).toBe('rich'); // 30% left
  });

  it('takes one step off when today is over the daily limit', () => {
    expect(mood('3000.00', 30, { spentToday: '100.01' })).toBe('good');
    expect(mood('1500.00', 15, { spentToday: '150.00' })).toBe('nervous');
    expect(mood('1500.00', 26, { spentToday: '150.00' })).toBe('nervous');
    expect(mood('3000.00', 30, { spentToday: '500.00', dailyLimit: null })).toBe('rich');
  });

  it('judges a past month by what was saved', () => {
    expect(mood('600.00', 0)).toBe('rich');
    expect(mood('150.00', 0)).toBe('good');
    expect(mood('149.99', 0)).toBe('nervous');
  });

  it('is nearly broke with $10 (៛40,000) or less left, whatever the pace', () => {
    expect(mood('10.00', 1)).toBe('nearly');
    expect(mood('0.01', 15)).toBe('nearly');
    expect(mood('10.01', 1)).not.toBe('nearly');
    const riel = { currency: 'KHR', income: '4000000', dailyLimit: '133333' } as const;
    expect(mood('40000', 1, riel)).toBe('nearly');
    expect(mood('40100', 1, riel)).not.toBe('nearly');
  });

  it('is over with nothing left or up to $10 (៛40,000) over, and broke past that', () => {
    expect(mood('0.00', 15)).toBe('over');
    expect(mood('-0.01', 10)).toBe('over');
    expect(mood('-10.00', 10)).toBe('over');
    expect(mood('-10.01', 10)).toBe('broke');
    const riel = { currency: 'KHR', income: '4000000', dailyLimit: '133333' } as const;
    expect(mood('-1', 10, riel)).toBe('over');
    expect(mood('-40000', 10, riel)).toBe('over');
    expect(mood('-40100', 10, riel)).toBe('broke');
  });

  it('is good, a neutral face, when there is no income to measure against', () => {
    expect(mood(null, 10, { income: null })).toBe('good');
    expect(mood('0.00', 10, { income: '0.00' })).toBe('good');
  });
});

describe('MoneyFace', () => {
  it('is decorative: hidden from screen readers', () => {
    const { container } = render(<MoneyFace mood="broke" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('data-mood', 'broke');
  });
});
