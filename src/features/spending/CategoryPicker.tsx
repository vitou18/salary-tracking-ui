import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Category } from '@/api/types';
import { CategoryMark } from '@/features/settings/categories/CategoryMark';
import { useCategoryIcons } from '@/features/settings/categories/useCategoryIcons';
import { cn } from '@/lib/cn';

/**
 * The category tiles of the Add spending design: three to a row, the category's icon (or its
 * colour when it has none) and the name,
 * the chosen one in primary. Native radios underneath (arrow keys, "Food, 1 of 6").
 */
export function CategoryPicker({
  categories,
  value,
  onChange,
  error,
}: {
  categories: Pick<Category, 'id' | 'name' | 'color' | 'archived'>[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const { t } = useTranslation();
  const name = useId();
  const errorId = `${name}-error`;
  const icons = useCategoryIcons();
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between">
        <legend className="float-left text-body font-medium text-ink">
          {t('spending.category')}
        </legend>
        <Link
          to="/settings/categories"
          className="text-body font-semibold text-primary underline-offset-4 hover:underline"
        >
          {t('spending.manage')}
        </Link>
      </div>
      {categories.length === 0 ? (
        <p className="clear-both text-body text-muted">{t('spending.noCategories')}</p>
      ) : (
        <div className="clear-both grid grid-cols-2 gap-2 sm:grid-cols-3">
          {categories.map((c) => (
            <label key={c.id} className="relative min-w-0">
              <input
                type="radio"
                name={name}
                value={c.id}
                checked={value === c.id}
                onChange={() => onChange(c.id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-control border px-3 text-[15px] transition-colors',
                  'border-border bg-surface text-ink hover:bg-subtle',
                  'peer-checked:border-2 peer-checked:border-primary peer-checked:bg-primary-tint peer-checked:font-medium peer-checked:text-primary',
                  'peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2',
                  error && 'border-danger',
                )}
              >
                <CategoryMark icon={icons.get(c.id)} color={c.color} />
                <span className="truncate">
                  {c.archived ? t('spending.archivedCategory', { name: c.name }) : c.name}
                </span>
              </span>
            </label>
          ))}
        </div>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-label font-normal text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
