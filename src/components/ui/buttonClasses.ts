import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'text' | 'danger';
export type ButtonSize = 'md' | 'lg';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary/90',
  secondary: 'border border-border bg-surface text-ink hover:bg-subtle',
  tonal: 'bg-primary-tint text-primary hover:bg-primary/15',
  text: 'px-1 text-primary hover:underline underline-offset-4',
  danger: 'bg-danger-tint text-danger hover:bg-danger/15',
};

const SIZE: Record<ButtonSize, string> = {
  md: 'h-control px-4', // 44 px, the sheet's button
  lg: 'h-12 px-5 text-[16px]', // full-width form buttons on Log in and Register
};

/**
 * Classes for anything that should look like a button, such as a router `<Link>`.
 * Disabled looks the same for every variant, as on the sheet.
 */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  block = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
} = {}): string {
  return cn(
    'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control text-body font-semibold transition-colors',
    'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-subtle disabled:text-muted disabled:no-underline',
    'aria-disabled:pointer-events-none aria-disabled:bg-subtle aria-disabled:text-muted',
    SIZE[size],
    VARIANT[variant],
    block && 'w-full',
    className,
  );
}
