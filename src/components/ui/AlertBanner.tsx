import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';
import { Icon, type IconProps } from './Icon';

export type AlertTone = 'warning' | 'danger' | 'info';

const TONE: Record<AlertTone, { box: string; icon: IconProps['name'] }> = {
  warning: { box: 'border-warning-border bg-warning-tint text-warning', icon: 'alert' },
  danger: { box: 'border-danger/30 bg-danger-tint text-danger', icon: 'alert' },
  info: { box: 'border-primary/30 bg-primary-tint text-primary', icon: 'bell' },
};

export interface AlertBannerProps {
  title: string;
  children?: ReactNode;
  tone?: AlertTone;
  /** A link or button under the text. */
  action?: ReactNode;
  /** Shows a close button; the caller decides what dismissing means. */
  onDismiss?: () => void;
  dismissLabel?: string;
  /**
   * status (default): read out politely when it appears (overspend banner).
   * alert: interrupts; for errors the user must act on.
   */
  role?: 'status' | 'alert';
  className?: string;
}

/** "You're spending too much today": the sheet's alert banner. */
export function AlertBanner({
  title,
  children,
  tone = 'warning',
  action,
  onDismiss,
  dismissLabel = 'Dismiss',
  role = 'status',
  className,
}: AlertBannerProps) {
  const t = TONE[tone];
  return (
    <div role={role} className={cn('flex gap-3 rounded-card border p-4', t.box, className)}>
      <Icon name={t.icon} size={24} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="text-[16px] font-semibold leading-6">{title}</p>
        {children && <div className="mt-0.5 text-body">{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
      {onDismiss && (
        <IconButton
          icon="close"
          variant="ghost"
          label={dismissLabel}
          onClick={onDismiss}
          className="-mr-2 -mt-2 h-9 w-9 text-current hover:bg-black/5"
        />
      )}
    </div>
  );
}
