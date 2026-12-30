import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PiggyBank } from './PiggyBank';
import { piggyMood } from './piggyMood';

describe('piggyMood', () => {
  it('follows the share of income that is left', () => {
    expect(piggyMood('1000.00', '500.00', 'USD')).toBe('happy');
    expect(piggyMood('1000.00', '499.99', 'USD')).toBe('okay');
    expect(piggyMood('1000.00', '200.00', 'USD')).toBe('okay');
    expect(piggyMood('1000.00', '199.99', 'USD')).toBe('worried');
    expect(piggyMood('1000.00', '0.00', 'USD')).toBe('worried');
    expect(piggyMood('1000.00', '-0.01', 'USD')).toBe('broke');
    expect(piggyMood('4000000', '-1', 'KHR')).toBe('broke');
  });

  it('is okay when there is no income to measure against', () => {
    expect(piggyMood(null, null, 'USD')).toBe('okay');
    expect(piggyMood('0.00', '0.00', 'USD')).toBe('okay');
  });
});

describe('PiggyBank', () => {
  it('is decorative: hidden from screen readers', () => {
    const { container } = render(<PiggyBank mood="broke" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('data-mood', 'broke');
  });
});
