import { useTranslation } from 'react-i18next';
import type { CategoryChange, Currency } from '@/api/types';
import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatMoney, toMinor } from '@/lib/money';
import { CategoryMark } from '@/features/settings/categories/CategoryMark';
import { useCategoryIcons } from '@/features/settings/categories/useCategoryIcons';
import { formatMonthName, type MonthKey } from '@/lib/month';

/**
 * This month beside last month, per category, largest first (reports.md §2). A category spent
 * only last month stays in the list at 0, because "you stopped spending on this" is the point.
 * Choosing a row filters the spending list to that category.
 */
export function ByCategory({
  rows,
  currency,
  month,
  previousMonth,
  selected,
  onSelect,
}: {
  rows: CategoryChange[];
  currency: Currency;
  month: MonthKey;
  previousMonth: MonthKey;
  selected: string | undefined;
  onSelect: (categoryId: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const icons = useCategoryIcons();
  const prevName = formatMonthName(previousMonth, i18n.language);
  return (
    <Card
      title={t('reports.byCategory')}
      subtitle={rows.length ? t('reports.byCategoryHint') : undefined}
    >
      {rows.length === 0 ? (
        <p className="mt-2 text-body text-muted">
          {t('reports.noCategories', {
            currency,
            month: formatMonthName(month, i18n.language),
            previous: prevName,
          })}
        </p>
      ) : (
        <table className="mt-3 w-full text-[16px]">
          <thead>
            <tr className="border-b border-border text-left text-label font-normal text-muted">
              <th scope="col" className="py-2 font-normal">
                {t('reports.category')}
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                {t('reports.spent')}
              </th>
              <th scope="col" className="w-24 py-2 text-right font-normal">
                {t('reports.vs', { month: prevName })}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => {
              const change = toMinor(r.change, currency);
              return (
                <tr key={r.categoryId} className={cn(selected === r.categoryId && 'bg-subtle/60')}>
                  <th scope="row" className="py-0 text-left font-normal">
                    <button
                      type="button"
                      onClick={() => onSelect(r.categoryId)}
                      aria-pressed={selected === r.categoryId}
                      className="flex min-h-12 w-full items-center gap-2.5 py-2 text-left text-ink hover:text-primary"
                    >
                      <CategoryMark icon={icons.get(r.categoryId)} color={r.color} size="md" />
                      <span className="truncate">{r.name}</span>
                    </button>
                  </th>
                  <td
                    className={cn(
                      'num py-2 text-right font-semibold',
                      r.overBudget ? 'text-warning' : 'text-ink',
                    )}
                  >
                    {formatMoney(r.amount, currency)}
                    {r.overBudget && <span className="sr-only">, {t('dashboard.overBudget')}</span>}
                  </td>
                  <td
                    className={cn(
                      'num py-2 text-right',
                      change > 0 ? 'text-warning' : change < 0 ? 'text-primary' : 'text-muted',
                    )}
                  >
                    {r.changePct === null && change > 0
                      ? t('reports.new')
                      : `${change > 0 ? '+' : ''}${formatMoney(r.change, currency)}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}
