import { kmMonth, kmWeekday } from './khmer';
import { intlLocale } from './month';

/**
 * Calendar days as the user lives them: "YYYY-MM-DD" in their profile timezone, never the
 * browser's and never a slice of a UTC instant (docs/api/expenses.md §2).
 */
export type DateKey = string;

function parts(instant: Date, timeZone: string) {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) => Number(p.find((x) => x.type === type)?.value ?? 0);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

/** Today where the user is: "2026-12-17". */
export function localDate(timeZone: string, now = new Date()): DateKey {
  const { year, month, day } = parts(now, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The clock reading there: "17:30". */
export function localTime(timeZone: string, now = new Date()): string {
  const { hour, minute } = parts(now, timeZone);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** The zone's offset from UTC at that instant, in minutes (Phnom Penh: +420). */
function offsetMinutes(instant: Date, timeZone: string): number {
  const p = parts(instant, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(instant.getTime() / 1000) * 1000) / 60000);
}

/**
 * The instant of a wall-clock time on a day in a zone, as ISO 8601: midday on 14 Dec in Phnom
 * Penh is "2026-12-14T05:00:00.000Z". Midday by default, as the API's repeat job does:
 * midnight sits on the day boundary, where a rule change could move the day.
 */
export function zonedInstant(date: DateKey, timeZone: string, time = '12:00'): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const [hh, mm] = time.split(':').map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // Two passes settle the offset even next to a daylight-saving change.
  let offset = offsetMinutes(new Date(guess), timeZone);
  offset = offsetMinutes(new Date(guess - offset * 60000), timeZone);
  return new Date(guess - offset * 60000).toISOString();
}

/** "14 Dec 2026" / Khmer. Formatted in UTC from the date's own fields, so nothing shifts. */
export function formatDate(date: DateKey, language: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  if (language === 'km') return `${d} ${kmMonth(m)} ${y}`;
  return new Intl.DateTimeFormat(intlLocale(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(Date.UTC(y, m - 1, d));
}

/** "Sun, 14 Dec" for a day heading in a list. Same UTC trick as `formatDate`. */
export function formatDayHeading(date: DateKey, language: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  if (language === 'km') return `${kmWeekday(y, m, d)} ${d} ${kmMonth(m)}`;
  return new Intl.DateTimeFormat(intlLocale(language), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(Date.UTC(y, m - 1, d));
}

/** "Friday 18 December" / "សុក្រ 18 ធ្នូ": the dashboard's greeting line. */
export function formatLongDay(date: DateKey, language: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  if (language === 'km') return `${kmWeekday(y, m, d)} ${d} ${kmMonth(m)}`;
  return new Intl.DateTimeFormat(intlLocale(language), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(Date.UTC(y, m - 1, d));
}
