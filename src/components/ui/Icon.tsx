import { cn } from '@/lib/cn';
import { ICONS, type IconName } from './icons';

export interface IconProps {
  name: IconName;
  /** Pixels. The sheet draws on a 24 px grid; 20 sits inside buttons and inputs. */
  size?: 16 | 20 | 24 | 28;
  /** Give a label only when the icon carries meaning on its own; otherwise it is hidden. */
  label?: string;
  className?: string;
}

/** 2 px stroke, round caps and joins, colour from `currentColor`, as the sheet specifies. */
export function Icon({ name, size = 20, label, className }: IconProps) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      width={size}
      height={size}
      strokeWidth={2}
      className={cn('shrink-0', className)}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    />
  );
}
