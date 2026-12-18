import { describe, expect, it } from 'vitest';
import { describeUserAgent, relativeTime } from './userAgent';

describe('describeUserAgent', () => {
  it.each([
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
      'Chrome',
      'Windows',
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0',
      'Edge',
      'Windows',
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Version/18.1 Mobile Safari/604.1',
      'Safari',
      'iOS',
    ],
    [
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0 Mobile Safari/537.36',
      'Chrome',
      'Android',
    ],
    [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:133.0) Gecko/20100101 Firefox/133.0',
      'Firefox',
      'macOS',
    ],
  ])('%s', (ua, browser, os) => {
    expect(describeUserAgent(ua)).toEqual({ browser, os });
  });

  it('gives up on nothing or nonsense', () => {
    expect(describeUserAgent(null)).toBeNull();
    expect(describeUserAgent('<img src=x onerror=alert(1)>')).toBeNull();
  });
});

describe('relativeTime', () => {
  const now = Date.parse('2026-12-18T12:00:00Z');
  it('says hours, then days, and nothing under an hour', () => {
    expect(relativeTime('2026-12-18T11:30:00Z', 'en', now)).toBeNull();
    expect(relativeTime('2026-12-18T09:00:00Z', 'en', now)).toBe('3 hours ago');
    expect(relativeTime('2026-12-16T12:00:00Z', 'en', now)).toBe('2 days ago');
    expect(relativeTime('2026-12-18T09:00:00Z', 'km', now)).toBe('3 ម៉ោងមុន');
    expect(relativeTime('2026-12-17T12:00:00Z', 'km', now)).toBe('ម្សិលមិញ');
    expect(relativeTime('2026-12-16T12:00:00Z', 'km', now)).toBe('2 ថ្ងៃមុន');
  });
});
