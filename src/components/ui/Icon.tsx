import { cn } from '@/lib/cn';
import { ICONS, type IconName } from './icons';
import { SolidIcon, type SolidIconName } from './SolidIcon';

/** Icons drawn solid (things), by their name here; every other name stays a line (controls). */
const SOLID: Partial<Record<IconName, SolidIconName>> = {
  home: 'home',
  report: 'report',
  settings: 'settings',
  user: 'profile',
  wallet: 'wallet',
  category: 'category',
  bell: 'bell',
  alert: 'alert',
  download: 'download',
};

export interface IconProps {
  name: IconName;
  /** Pixels. The sheet draws on a 24 px grid; 20 sits inside buttons and inputs. */
  size?: 16 | 20 | 24 | 28;
  /** Give a label only when the icon carries meaning on its own; otherwise it is hidden. */
  label?: string;
  className?: string;
}

/**
 * Things are solid (see `SOLID`); controls are a 2 px stroke with round caps and joins. Colour
 * comes from `currentColor` either way.
 */
export function Icon({ name, size = 20, label, className }: IconProps) {
  const solid = SOLID[name];
  if (solid) return <SolidIcon name={solid} size={size} label={label} className={className} />;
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
