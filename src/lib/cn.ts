import clsx, { type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { fontSize, radius, shadow } from '@/styles/tokens';

/**
 * Taught our token names, so a caller's `className` replaces the matching default instead of
 * fighting it. Without this, `text-body` reads as a colour and is dropped next to `text-ink`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: Object.keys(fontSize) }],
      rounded: [{ rounded: Object.keys(radius) }],
      shadow: [{ shadow: Object.keys(shadow) }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
