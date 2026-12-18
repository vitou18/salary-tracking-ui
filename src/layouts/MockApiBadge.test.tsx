import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MockApiBadge } from './MockApiBadge';

describe('MockApiBadge', () => {
  it('shows only while the mock API is on', () => {
    const { rerender } = render(<MockApiBadge enabled />);
    expect(screen.getByRole('note')).toHaveTextContent('Mock API');
    rerender(<MockApiBadge enabled={false} />);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });
});
