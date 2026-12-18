import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('keeps a token font size next to a token colour', () => {
    expect(cn('text-body text-ink')).toBe('text-body text-ink');
  });
  it('lets a later class replace the same kind', () => {
    expect(cn('text-body text-muted', 'text-h2 text-ink')).toBe('text-h2 text-ink');
    expect(cn('rounded-control', 'rounded-pill')).toBe('rounded-pill');
    expect(cn('px-4 h-control', false, 'px-2')).toBe('h-control px-2');
  });
});
