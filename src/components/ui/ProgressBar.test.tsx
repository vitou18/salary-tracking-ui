import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  it('reports its value and shows it', () => {
    render(<ProgressBar label="Spent this month" value={61} />);
    const bar = screen.getByRole('progressbar', { name: 'Spent this month' });
    expect(bar).toHaveAttribute('aria-valuenow', '61');
    expect(screen.getByText('61%')).toBeInTheDocument();
  });

  it('caps the bar at 100 but says the real percent, in the warning colour', () => {
    render(<ProgressBar label="Transport budget" value={105} />);
    const bar = screen.getByRole('progressbar', { name: 'Transport budget' });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(bar).toHaveAttribute('aria-valuetext', '105%');
    expect(screen.getByText('105%')).toHaveClass('text-warning');
    expect(bar.firstElementChild).toHaveStyle({ width: '100%' });
  });

  it('treats a missing value as 0, not NaN', () => {
    render(<ProgressBar label="Budget" value={Number.NaN} />);
    expect(screen.getByText('0%')).toBeInTheDocument();
  });
});
