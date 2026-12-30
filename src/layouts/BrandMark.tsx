import { cn } from '@/lib/cn';
import walletStill from '@/assets/wallet-still.svg';
import wallet from '@/assets/wallet.svg';

const SIZE = {
  sm: 'h-9 w-9', // sidebar
  lg: 'h-20 w-20', // Log in on a phone, the loading screen
  xl: 'h-40 w-40', // the sign-in panel on desktop
} as const;

/**
 * The wallet logo. Decorative: the app name always sits next to it or in the page title.
 *
 * `animated` uses the version where the notes float out of the wallet. It is drawn by CSS inside
 * the SVG, which stops for anyone who asked for reduced motion. Small sizes use the still copy, so
 * the sidebar is not moving all day.
 */
export function BrandMark({
  size = 'lg',
  animated = size !== 'sm',
  className,
}: {
  size?: keyof typeof SIZE;
  animated?: boolean;
  className?: string;
}) {
  return (
    <img
      src={animated ? wallet : walletStill}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn('inline-block shrink-0 select-none', SIZE[size], className)}
    />
  );
}
