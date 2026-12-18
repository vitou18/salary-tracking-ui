import clsx from 'clsx';
import { Wallet } from 'lucide-react';

/** The wallet tile from the Log in design. */
export function BrandMark({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        'inline-flex items-center justify-center bg-primary text-on-primary',
        size === 'lg' ? 'h-16 w-16 rounded-[18px]' : 'h-9 w-9 rounded-[10px]',
      )}
    >
      <Wallet className={size === 'lg' ? 'h-8 w-8' : 'h-5 w-5'} strokeWidth={2} />
    </span>
  );
}
