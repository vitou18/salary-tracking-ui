import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import type { Expense } from '@/api/types';
import { CategoryMark } from '@/features/settings/categories/CategoryMark';
import { useCategoryIcons } from '@/features/settings/categories/useCategoryIcons';
import { formatDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';

/** Two letters for the round badge: "Food & drinks" → "FD", "Transport" → "TR". */
function initials(name: string): string {
  const words = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  const two = words.length > 1 ? `${words[0]![0]}${words[1]![0]}` : (words[0] ?? '').slice(0, 2);
  return two.toUpperCase();
}

/**
 * Spending rows as in the Dashboard design's "Today": badge (the category's icon, or its
 * initials when it has none), name, "Category · 12:30", and
 * the amount as money out. Each row opens the item in the Add / Edit spending pop-up.
 * `showDate` adds the day for lists that span the month.
 */
export function SpendingList({
  items,
  showDate = false,
}: {
  items: Expense[];
  showDate?: boolean;
}) {
  const { i18n } = useTranslation();
  const icons = useCategoryIcons();
  const { pathname, search } = useLocation();
  return (
    <ul className="divide-y divide-border">
      {items.map((e) => {
        const params = new URLSearchParams(search);
        params.set('expense', e.id);
        return (
          <li key={e.id}>
            <Link
              to={{ pathname, search: `?${params}` }}
              className="-mx-2 flex items-center gap-4 rounded-control px-2 py-3 hover:bg-subtle/60"
            >
              {icons.has(e.category.id) ? (
                <CategoryMark icon={icons.get(e.category.id)} color={e.category.color} size="lg" />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-11 shrink-0 place-items-center rounded-control bg-subtle text-body font-semibold text-ink"
                >
                  {initials(e.category.name)}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] text-ink">{e.name}</span>
                <span className="block truncate text-body text-muted">
                  {[
                    e.category.name,
                    showDate ? formatDate(e.localDate, i18n.language) : null,
                    e.localTime,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <span className="num shrink-0 text-[16px] font-semibold text-ink">
                {formatMoney(`-${e.amount}`, e.currency)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
