import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Category, Currency, DashboardCurrency } from '@/api/types';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  Loading,
  Skeleton,
} from '@/components/ui';
import { getDashboard } from '@/features/dashboard/api';
import { useCurrency } from '@/hooks/useCurrency';
import { cn } from '@/lib/cn';
import { formErrorMessage } from '@/lib/formErrors';
import { formatMoney, toMinor } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import { listCategories, updateCategory } from './api';
import { CategoryFormModal, type CategoryEdit } from './CategoryFormModal';
import { DeleteCategoryDialog } from './DeleteCategoryDialog';

/**
 * Settings › Categories (design: "Settings › Categories"). Spending comes from this month's
 * dashboard (`byCategory`), in the selected currency only; budgets carry their own currency,
 * so a budget in the other currency is named, never compared.
 */
export function CategoriesPage() {
  const { t } = useTranslation();
  const currency = useCurrency();
  // Archived ones are fetched too: the "Show archived" list needs them, and it saves a call.
  const categories = useQuery({
    queryKey: queryKeys.categories(true),
    queryFn: () => listCategories(true),
  });
  const dashboard = useQuery({
    queryKey: queryKeys.dashboard(null),
    queryFn: () => getDashboard(),
  });
  const [editing, setEditing] = useState<CategoryEdit>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [message, setMessage] = useState('');

  const done = (text?: string) => {
    setEditing(null);
    setDeleting(null);
    setMessage(text ?? '');
  };

  const queries = [categories, dashboard];
  const block = dashboard.data?.currencies.find((c) => c.currency === currency);

  return (
    <div className="max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <p className="text-[15px] text-muted">{t('categories.subtitle')}</p>
        <Button
          icon="plus"
          className="shrink-0"
          onClick={() => {
            setMessage('');
            setEditing('new');
          }}
        >
          {t('categories.add')}
        </Button>
      </div>

      <p role="status" className="mt-3 text-body font-medium text-primary empty:hidden">
        {message}
      </p>

      <div className="mt-5">
        {queries.some((q) => q.isPending) ? (
          <Loading className="space-y-section">
            <Skeleton className="h-80 rounded-card" />
          </Loading>
        ) : queries.some((q) => q.isError) ? (
          <Card>
            <ErrorState
              error={queries.find((q) => q.isError)?.error}
              onRetry={() => queries.forEach((q) => void q.refetch())}
            />
          </Card>
        ) : (
          <CategoryLists
            categories={categories.data ?? []}
            block={block}
            currency={currency}
            onEdit={(c) => {
              setMessage('');
              setEditing(c);
            }}
            onDelete={(c) => {
              setMessage('');
              setDeleting(c);
            }}
            onRestored={(text) => setMessage(text)}
          />
        )}
      </div>

      <CategoryFormModal
        currency={currency}
        edit={editing}
        onClose={() => setEditing(null)}
        onDone={done}
      />
      <DeleteCategoryDialog category={deleting} onClose={() => setDeleting(null)} onDone={done} />
    </div>
  );
}

function CategoryLists({
  categories,
  block,
  currency,
  onEdit,
  onDelete,
  onRestored,
}: {
  categories: Category[];
  block: DashboardCurrency | undefined;
  currency: Currency;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
  onRestored: (message: string) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [showArchived, setShowArchived] = useState(false);
  const active = categories.filter((c) => !c.archived);
  const archived = categories.filter((c) => c.archived);

  const restore = useMutation({
    mutationFn: (c: Category) => updateCategory(c.id, { archived: false }),
    onSuccess: (c) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allCategories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allDashboards });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allReports });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allExpenses });
      onRestored(t('categories.restored', { name: c.name }));
    },
  });

  return (
    <div className="space-y-section">
      <Card padding="none">
        {active.length === 0 ? (
          <EmptyState icon="category" title={t('categories.empty')}>
            {t('categories.emptyHint')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {active.map((c) => (
              <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                <Swatch color={c.color} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] text-ink">{c.name}</p>
                  <Status category={c} block={block} currency={currency} />
                </div>
                <IconButton
                  icon="edit"
                  variant="ghost"
                  label={t('categories.edit', { name: c.name })}
                  onClick={() => onEdit(c)}
                />
                <IconButton
                  icon="delete"
                  variant="ghost"
                  label={t('categories.delete', { name: c.name })}
                  onClick={() => onDelete(c)}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {archived.length > 0 && (
        <div>
          <Button
            variant="text"
            aria-expanded={showArchived}
            onClick={() => setShowArchived((v) => !v)}
          >
            {showArchived
              ? t('categories.hideArchived')
              : t('categories.showArchived', { count: archived.length })}
          </Button>
          {showArchived && (
            <Card
              className="mt-3"
              title={t('categories.archivedTitle')}
              subtitle={t('categories.archivedHint')}
            >
              {restore.isError && (
                <AlertBanner
                  tone="danger"
                  role="alert"
                  className="mb-3"
                  title={formErrorMessage(restore.error, t)}
                />
              )}
              <ul className="divide-y divide-border">
                {archived.map((c) => (
                  <li key={c.id} className="flex items-center gap-4 py-3">
                    <Swatch color={c.color} faded />
                    <p className="min-w-0 flex-1 truncate text-[16px] text-muted">{c.name}</p>
                    <Button
                      variant="secondary"
                      aria-label={t('categories.restoreNamed', { name: c.name })}
                      loading={restore.isPending && restore.variables?.id === c.id}
                      onClick={() => restore.mutate(c)}
                    >
                      {t('categories.restore')}
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function Swatch({ color, faded }: { color: string; faded?: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: color }}
      className={cn('size-11 shrink-0 rounded-control', faded && 'opacity-50')}
    />
  );
}

/** "$86.20 of $100.00 budget", "$42.00 of $40.00 budget · over", "$35.00 · no budget". */
function Status({
  category,
  block,
  currency,
}: {
  category: Category;
  block: DashboardCurrency | undefined;
  currency: Currency;
}) {
  const { t } = useTranslation();
  const spent = block?.byCategory.find((b) => b.categoryId === category.id)?.amount ?? '0';
  const shown = formatMoney(spent, currency);
  const budget = category.budget;

  if (!budget)
    return <p className="text-body text-muted">{t('categories.noBudget', { spent: shown })}</p>;
  if (budget.currency !== currency)
    return (
      <p className="text-body text-muted">
        {t('categories.budgetInOther', { spent: shown, currency: budget.currency })}
      </p>
    );
  const over = toMinor(spent, currency) > toMinor(budget.amount, currency);
  return (
    <p className={cn('text-body', over ? 'text-danger' : 'text-muted')}>
      {t('categories.spentOf', { spent: shown, budget: formatMoney(budget.amount, currency) })}
      {over && ` · ${t('categories.over')}`}
    </p>
  );
}
