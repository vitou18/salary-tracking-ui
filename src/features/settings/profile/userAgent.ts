import { kmAgo } from '@/lib/khmer';
import { intlLocale } from '@/lib/month';
/**
 * "Chrome on Windows" from a User-Agent string. The string is untrusted text from the client
 * (docs/api/auth.md §2): it is only ever matched and rendered as plain text.
 */
export function describeUserAgent(ua: string | null): { browser: string; os: string } | null {
  if (!ua) return null;
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Chrome\/|CriOS\//.test(ua)
          ? 'Chrome'
          : /Safari\//.test(ua)
            ? 'Safari'
            : null;
  const os = /iPhone|iPad|iPod/.test(ua)
    ? 'iOS'
    : /Android/.test(ua)
      ? 'Android'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X|Macintosh/.test(ua)
          ? 'macOS'
          : /Linux|X11/.test(ua)
            ? 'Linux'
            : null;
  if (!browser && !os) return null;
  return { browser: browser ?? '—', os: os ?? '—' };
}

/** "2 days ago" in the UI language. The API's lastSeenAt is only accurate to the hour. */
export function relativeTime(iso: string, language: string, now = Date.now()): string | null {
  const diff = new Date(iso).getTime() - now;
  const hours = Math.round(diff / 3_600_000);
  if (Math.abs(hours) < 1) return null;
  if (language === 'km') return kmAgo(Math.abs(hours));
  const rtf = new Intl.RelativeTimeFormat(intlLocale(language), { numeric: 'auto' });
  return Math.abs(hours) < 24
    ? rtf.format(hours, 'hour')
    : rtf.format(Math.round(hours / 24), 'day');
}
