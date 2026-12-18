import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'safe' | 'over' | 'neutral';

const TONE: Record<BadgeTone, string> = {
  safe: 'bg-primary-tint text-primary', // "Saved $31.30"
  over: 'bg-warning-tint text-warning', // "Over $12.10"
  neutral: 'bg-subtle text-ink', // "No budget"
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'num inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-label font-semibold',
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
