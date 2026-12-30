import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ApiError } from '@/api/errors';
import type { Category, CategoryPatch, Currency, Money } from '@/api/types';
import { AlertBanner, Button, ColorSwatches, Input, Modal } from '@/components/ui';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';
import { CURRENCY_SIGN, parseAmountInput } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import { CATEGORY_COLORS } from '@/styles/tokens';
import { createCategory, listCategories, updateCategory } from './api';
import { IconField } from './IconField';

/** null = closed; 'new' = add; a category = edit it. */
export type CategoryEdit = Category | 'new' | null;

export function CategoryFormModal({
  currency,
  edit,
  onClose,
  onDone,
}: {
  currency: Currency;
  edit: CategoryEdit;
  onClose: () => void;
  /** A sentence for the page's status line ("Food restored."). */
  onDone: (message?: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal
      open={edit !== null}
      onClose={onClose}
      size="sm"
      title={edit === 'new' ? t('categories.addTitle') : t('categories.editTitle')}
    >
      {/* Keyed so each opening starts from the row that was clicked. */}
      {edit && (
        <CategoryForm
          key={edit === 'new' ? 'new' : edit.id}
          currency={currency}
          category={edit === 'new' ? null : edit}
          onCancel={onClose}
          onDone={onDone}
        />
      )}
    </Modal>
  );
}

function CategoryForm({
  currency,
  category,
  onCancel,
  onDone,
}: {
  currency: Currency;
  category: Category | null;
  onCancel: () => void;
  onDone: (message?: string) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const budgetHere = category?.budget?.currency === currency ? category.budget : null;
  const budgetElsewhere = category?.budget && !budgetHere ? category.budget : null;
  /** An archived category holding the name the user typed (categories.md §4). */
  const [archivedMatch, setArchivedMatch] = useState<Category | null>(null);

  const schema = useMemo(
    () =>
      z
        .object({
          name: z
            .string()
            .trim()
            .min(1, t('categories.nameRequired'))
            .max(60, t('categories.nameLong')),
          color: z.string(),
          /** A filename from the upload service, or null for none. */
          icon: z.string().nullable(),
          budget: z.string(),
        })
        .superRefine((v, ctx) => {
          if (!v.budget.trim()) return;
          const amount = parseAmountInput(v.budget, currency);
          const message =
            amount === null
              ? t(
                  currency === 'USD'
                    ? 'auth.errors.amountInvalidUSD'
                    : 'auth.errors.amountInvalidKHR',
                )
              : /^0+(\.0+)?$/.test(amount)
                ? t('categories.budgetZero')
                : null;
          if (message) ctx.addIssue({ code: 'custom', path: ['budget'], message });
        }),
    [t, currency],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? '',
      color: category?.color ?? CATEGORY_COLORS[0].hex,
      icon: category?.icon ?? null,
      budget: budgetHere?.amount ?? '',
    },
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.allCategories });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allDashboards });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allReports });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allExpenses });
  };

  const save = useMutation({
    mutationFn: async (v: Values) => {
      const amount = parseAmountInput(v.budget, currency);
      const budget: Money | null = amount === null ? null : { currency, amount };
      if (!category) {
        return createCategory({
          name: v.name,
          color: v.color,
          ...(v.icon ? { icon: v.icon } : {}),
          ...(budget ? { budget } : {}),
        });
      }
      const patch: CategoryPatch = {};
      if (v.name !== category.name) patch.name = v.name;
      if (v.color !== category.color) patch.color = v.color;
      // null clears it; left out it is unchanged, so a rename cannot lose an icon.
      if (v.icon !== category.icon) patch.icon = v.icon;
      // Empty clears only a budget in this currency; one set in the other currency stays.
      if (budget) {
        if (budget.amount !== budgetHere?.amount || !budgetHere) patch.budget = budget;
      } else if (budgetHere) patch.budget = null;
      return Object.keys(patch).length ? updateCategory(category.id, patch) : category;
    },
    onSuccess: () => {
      refresh();
      onDone();
    },
    onError: async (error, v) => {
      if (error instanceof ApiError && error.status === 409) {
        // The name is taken. If an archived category holds it, offer to bring that one back.
        const lower = v.name.trim().toLowerCase();
        const match = (await listCategories(true).catch(() => [])).find(
          (c) => c.archived && c.name.toLowerCase() === lower,
        );
        if (match && !category) setArchivedMatch(match);
        else form.setError('name', { message: t('categories.duplicate', { name: v.name }) });
        return;
      }
      if (error instanceof ApiError && error.details.some((d) => d.field === 'budget.amount')) {
        const issue = error.details.find((d) => d.field === 'budget.amount')!.issue;
        form.setError('budget', { type: 'server', message: issue });
      }
      applyFieldErrors(error, form.setError, ['name', 'color', 'icon']);
    },
  });

  const restore = useMutation({
    mutationFn: (c: Category) => updateCategory(c.id, { archived: false }),
    onSuccess: (c) => {
      refresh();
      onDone(t('categories.restored', { name: c.name }));
    },
  });

  // useWatch, not form.watch(): watch() returns a fresh function each render, which stops the
  // React Compiler memoizing anything it is passed to.
  const pickedColor = useWatch({ control: form.control, name: 'color' });
  const errors = form.formState.errors;
  const fieldError = !!errors.name || !!errors.color || !!errors.budget;
  const failure = restore.isError
    ? restore.error
    : save.isError && !fieldError && !archivedMatch
      ? save.error
      : null;

  return (
    <form
      noValidate
      className="space-y-5 pb-2"
      onSubmit={form.handleSubmit((v) => {
        setArchivedMatch(null);
        save.mutate(v);
      })}
    >
      <Input
        label={t('categories.name')}
        maxLength={60}
        autoComplete="off"
        error={errors.name?.message}
        {...form.register('name', { onChange: () => setArchivedMatch(null) })}
      />

      {archivedMatch && (
        <AlertBanner
          tone="info"
          role="alert"
          title={t('categories.duplicateArchived', { name: archivedMatch.name })}
          action={
            <Button
              variant="tonal"
              loading={restore.isPending}
              onClick={() => restore.mutate(archivedMatch)}
            >
              {t('categories.restoreNamed', { name: archivedMatch.name })}
            </Button>
          }
        />
      )}

      <Controller
        control={form.control}
        name="color"
        render={({ field }) => (
          <ColorSwatches
            label={t('categories.color')}
            value={field.value}
            onChange={field.onChange}
            error={errors.color?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="icon"
        render={({ field }) => (
          <IconField
            value={field.value}
            color={pickedColor}
            disabled={save.isPending}
            onChange={field.onChange}
          />
        )}
      />

      <Input
        label={t('categories.budget')}
        prefix={CURRENCY_SIGN[currency]}
        inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
        placeholder={currency === 'USD' ? '0.00' : '0'}
        hint={
          budgetElsewhere
            ? t('categories.budgetOther', { currency: budgetElsewhere.currency })
            : t('categories.budgetHint', { currency })
        }
        error={errors.budget?.message}
        {...form.register('budget')}
      />

      {failure && <AlertBanner tone="danger" role="alert" title={formErrorMessage(failure, t)} />}

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="lg" onClick={onCancel}>
          {t('categories.cancel')}
        </Button>
        <Button type="submit" size="lg" loading={save.isPending}>
          {t('categories.save')}
        </Button>
      </div>
    </form>
  );
}
