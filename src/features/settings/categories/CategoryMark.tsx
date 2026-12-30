import { useState } from 'react';
import { cn } from '@/lib/cn';
import { uploadedSrc } from '@/lib/uploads';

const SIZE = {
  /** In a chip or a tile, before the name. */
  sm: 'size-5 rounded',
  /** In a list of categories with amounts (dashboard, report). */
  md: 'size-6 rounded',
  /** A list row's badge. */
  lg: 'size-11 rounded-control',
} as const;

const DOT = {
  sm: 'size-2.5 rounded-sm',
  md: 'size-3 rounded-sm',
  lg: 'size-11 rounded-control',
} as const;

/**
 * A category's mark wherever it is drawn: its icon when it has one, otherwise its colour, as on
 * the Categories page. Decorative (`alt=""`): the name is always beside it. If the image cannot
 * be loaded, the colour shows instead of a broken picture.
 */
export function CategoryMark({
  icon,
  color,
  size = 'sm',
  className,
}: {
  icon: string | null | undefined;
  color: string;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = failed ? null : uploadedSrc(icon);
  if (src)
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn('shrink-0 bg-subtle object-cover', SIZE[size], className)}
      />
    );
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: color }}
      className={cn('shrink-0', DOT[size], className)}
    />
  );
}
