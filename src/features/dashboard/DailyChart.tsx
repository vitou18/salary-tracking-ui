import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Amount, Currency, DaySpend } from '@/api/types';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { formatMoney, toMinor } from '@/lib/money';

/**
 * One bar per day of the month, a dashed line at the daily limit. Over-limit days use the
 * warning colour and are named in the legend, so colour is never the only signal; hovering a
 * day shows its figure, and the same figures are one tap away as a table. `overLimit` comes
 * from the API, so a red bar and a figure read as over cannot disagree (reports.md §2).
 */
export function DailyChart({
  days,
  limit,
  currency,
  label,
}: {
  days: DaySpend[];
  limit: Amount | null;
  currency: Currency;
  /** Names the chart: "Spending each day of December 2026". */
  label: string;
}) {
  const { t, i18n } = useTranslation();
  const tableId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const amounts = days.map((d) => toMinor(d.amount, currency));
  const limitMinor = limit === null ? null : toMinor(limit, currency);
  const top = Math.max(1, ...amounts, limitMinor ?? 0) * 1.1;
  const overCount = days.filter((d) => d.overLimit).length;
  const pct = (n: number) => `${(n / top) * 100}%`;
  // Weekly ticks (1, 8, 15, 22, 29) and the last day, unless it would crowd the one before.
  const ticks = days.map((_, i) => i).filter((i) => i % 7 === 0);
  if (days.length - 1 - ticks.at(-1)! >= 3) ticks.push(days.length - 1);
  const shown = hover === null ? null : days[hover];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-label font-normal text-muted">
        <Key className="bg-primary">{t('dashboard.legendSpent')}</Key>
        {limitMinor !== null && (
          <>
            <Key className="bg-warning">{t('dashboard.legendOver')}</Key>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-ink/60" />
              {t('dashboard.legendLimit')}
            </span>
          </>
        )}
      </div>

      <div
        role="img"
        aria-label={`${label}. ${limitMinor !== null ? t('dashboard.chartSummary', { count: overCount }) : ''}`}
        className="relative h-40"
        onPointerLeave={() => setHover(null)}
      >
        {/* Recessive baseline; bars sit on it. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 border-t border-border" />
        {limitMinor !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-ink/60"
            style={{ bottom: pct(limitMinor) }}
          >
            <span className="num absolute -top-5 right-0 rounded bg-surface/90 px-1 text-label font-normal text-ink">
              {formatMoney(limit!, currency)}
            </span>
          </div>
        )}
        <div aria-hidden="true" className="absolute inset-0 flex items-end gap-[2px]">
          {days.map((d, i) => (
            <div
              key={d.date}
              className="flex h-full min-w-0 flex-1 items-end"
              onPointerEnter={() => setHover(i)}
            >
              <div
                className={cn(
                  'w-full rounded-t-[4px] transition-opacity',
                  d.overLimit ? 'bg-warning' : 'bg-primary',
                  hover !== null && hover !== i && 'opacity-50',
                )}
                style={{ height: amounts[i]! > 0 ? `max(2px, ${pct(amounts[i]!)})` : 0 }}
              />
            </div>
          ))}
        </div>
        {shown && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-20 -translate-x-1/2 whitespace-nowrap rounded-control bg-ink px-2.5 py-1.5 text-label text-surface shadow-pop"
            style={{
              left: `clamp(3.5rem, ${((hover! + 0.5) / days.length) * 100}%, calc(100% - 3.5rem))`,
              top: 0,
            }}
          >
            <span className="block font-normal opacity-80">
              {formatDate(shown.date, i18n.language)}
            </span>
            <span className="num font-semibold">{formatMoney(shown.amount, currency)}</span>
            {shown.overLimit && <span className="font-normal"> · {t('dashboard.overLimit')}</span>}
          </div>
        )}
      </div>

      <div aria-hidden="true" className="relative mt-1.5 h-4 text-label font-normal text-muted">
        {ticks.map((i) => (
          <span
            key={i}
            className="num absolute -translate-x-1/2"
            style={{ left: `${((i + 0.5) / days.length) * 100}%` }}
          >
            {Number(days[i]!.date.slice(8))}
          </span>
        ))}
      </div>

      <Button
        variant="text"
        className="mt-2"
        aria-expanded={showTable}
        aria-controls={tableId}
        onClick={() => setShowTable((v) => !v)}
      >
        {showTable ? t('dashboard.hideTable') : t('dashboard.showTable')}
      </Button>
      <div id={tableId} hidden={!showTable} className="mt-2 max-h-72 overflow-y-auto">
        <table className="w-full text-body">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr className="text-left text-label text-muted">
              <th scope="col" className="py-1 font-medium">
                {t('dashboard.day')}
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                {t('dashboard.amount')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {days.map((d) => (
              <tr key={d.date}>
                <th scope="row" className="py-1.5 text-left font-normal text-ink">
                  {formatDate(d.date, i18n.language)}
                </th>
                <td className="num py-1.5 text-right text-ink">
                  {formatMoney(d.amount, currency)}
                  {d.overLimit && (
                    <span className="ml-2 text-label text-warning">{t('dashboard.overLimit')}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Key({ className, children }: { className: string; children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={cn('size-2.5 rounded-sm', className)} />
      {children}
    </span>
  );
}
