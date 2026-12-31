import { cn } from '@/lib/cn';

export type SolidIconName =
  | 'home'
  | 'report'
  | 'settings'
  | 'profile'
  | 'wallet'
  | 'category'
  | 'bell'
  | 'alert'
  | 'download';

/**
 * Solid icons, drawn on a 24 px grid to match each other, for things (pages, money, alerts);
 * controls such as arrows, close and search stay as lines. `Icon` uses these where one exists. One colour, from `currentColor`; holes (the door, the gear's centre, the wallet's
 * clasp) are cut with the even-odd rule, so what is behind shows through them.
 */
const SHAPES: Record<SolidIconName, JSX.Element> = {
  home: (
    <path d="M3.6 10.1 10.6 3.5a2 2 0 0 1 2.8 0l7 6.6c.4.4.6.9.6 1.5V19a2 2 0 0 1-2 2h-3.5v-5a1.5 1.5 0 0 0-1.5-1.5h-4A1.5 1.5 0 0 0 8.5 16v5H5a2 2 0 0 1-2-2v-7.4c0-.6.2-1.1.6-1.5z" />
  ),
  report: (
    <>
      <rect x="3" y="12" width="5" height="9" rx="1.6" />
      <rect x="9.5" y="3" width="5" height="18" rx="1.6" />
      <rect x="16" y="8" width="5" height="13" rx="1.6" />
    </>
  ),
  settings: (
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z"
    />
  ),
  profile: (
    <>
      <circle cx="12" cy="7.5" r="4.5" />
      <path d="M3.5 20.2c0-4 3.8-6.7 8.5-6.7s8.5 2.7 8.5 6.7c0 .7-.6 1.3-1.3 1.3H4.8c-.7 0-1.3-.6-1.3-1.3z" />
    </>
  ),
  wallet: (
    <>
      <path d="M6 3h9.5A1.5 1.5 0 0 1 17 4.5V5H5.2A2 2 0 0 1 6 3z" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5 6.5h14a3 3 0 0 1 3 3V18a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9.5a3 3 0 0 1 3-3zM15 13.75a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z"
      />
    </>
  ),
  category: (
    <>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="3.75" />
    </>
  ),
  bell: (
    <>
      <path d="M12 2.5A6.5 6.5 0 0 0 5.5 9v3.6l-1.6 2.9a1 1 0 0 0 .9 1.5h14.4a1 1 0 0 0 .9-1.5l-1.6-2.9V9A6.5 6.5 0 0 0 12 2.5z" />
      <path d="M9.2 18.5h5.6a2.8 2.8 0 0 1-5.6 0z" />
    </>
  ),
  alert: (
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M10.3 3.9a2 2 0 0 1 3.4 0l8 13.6a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM11 9v4.5a1 1 0 0 0 2 0V9a1 1 0 0 0-2 0zm1 6.75a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"
    />
  ),
  download: (
    <>
      <path d="M12 2.75A1.25 1.25 0 0 1 13.25 4v8.23l2.37-2.37a1.25 1.25 0 1 1 1.77 1.77l-4.5 4.5a1.25 1.25 0 0 1-1.77 0l-4.5-4.5a1.25 1.25 0 1 1 1.77-1.77l2.36 2.37V4A1.25 1.25 0 0 1 12 2.75z" />
      <rect x="3" y="17.5" width="18" height="3.75" rx="1.875" />
    </>
  ),
};

export interface SolidIconProps {
  name: SolidIconName;
  size?: 16 | 20 | 24 | 26 | 28;
  /** Give a label only when the icon carries meaning on its own; otherwise it is hidden. */
  label?: string;
  className?: string;
}

export function SolidIcon({ name, size = 24, label, className }: SolidIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      className={cn('shrink-0', className)}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {SHAPES[name]}
    </svg>
  );
}
