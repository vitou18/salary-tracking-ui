import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { forwardRef, useId, useMemo, useState, type InputHTMLAttributes } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ApiError } from '@/api/errors';
import {
  PAYMENT_METHODS,
  type Currency,
  type Expense,
  type ExpensePatch,
  type PaymentMethod,
} from '@/api/types';
import {
  AlertBanner,
  Button,
  Card,
  Input,
  Modal,
  Segmented,
  Select,
  Textarea,
  Toggle,
} from '@/components/ui';
import { useCurrentUser } from '@/features/auth/session';
import { getDashboard } from '@/features/dashboard/api';
import { listCategories } from '@/features/settings/categories/api';
import { useCurrency } from '@/hooks/useCurrency';
import { cn } from '@/lib/cn';
import { localDate, zonedInstant } from '@/lib/date';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';
import { CURRENCY_SIGN, formatMoney, fromMinor, parseAmountInput, toMinor } from '@/lib/money';
import { addMonths, formatMonth, ordinalDay, type MonthKey } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { CategoryPicker } from './CategoryPicker';
import { createExpense, createRecurringExpense, deleteExpense, updateExpense } from './api';

/** A repeat lands on days 1–28 only (expenses.md §4), so the 30th repeats on the 28th. */
const repeatDay = (date: string) => Math.min(Number(date.slice(8, 10)), 28);

/**
 * Add spending (design: "Add spending"), and edit / delete when `expense` is given. One
 * amount in one currency: the switch picks which, starting from the user's selected currency.
 */
export function SpendingForm({
  expense,
  onDone,
}: {
  expense: Expense | null;
  onDone: (message?: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const me = useCurrentUser();
  const selectedCurrency = useCurrency();
  const queryClient = useQueryClient();
  const today = localDate(me.timezone);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const categories = useQuery({
    queryKey: queryKeys.categories(false),
    queryFn: () => listCategories(false),
  });
  const dashboard = useQuery({
    queryKey: queryKeys.dashboard(null),
    queryFn: () => getDashboard(),
  });

  const schema = useMemo(
    () =>
      z
        .object({
          currency: z.enum(['USD', 'KHR']),
          amount: z.string(),
          name: z.string().trim().min(1, t('spending.errors.nameRequired')),
          categoryId: z.string().min(1, t('spending.errors.categoryRequired')),
          date: z
            .string()
            .min(1, t('spending.errors.dateRequired'))
            .refine((d) => d <= today, t('spending.errors.dateFuture')),
          paymentMethod: z.enum(PAYMENT_METHODS as [PaymentMethod, ...PaymentMethod[]]),
          note: z.string(),
          repeat: z.boolean(),
        })
        .superRefine((v, ctx) => {
          const issue = amountIssue(v.amount, v.currency, t);
          if (issue) ctx.addIssue({ code: 'custom', path: ['amount'], message: issue });
        }),
    [t, today],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      currency: expense?.currency ?? selectedCurrency,
      amount: expense?.amount ?? '',
      name: expense?.name ?? '',
      categoryId: expense?.category.id ?? '',
      date: expense?.localDate ?? today,
      paymentMethod: expense?.paymentMethod ?? 'cash',
      note: expense?.note ?? '',
      repeat: false,
    },
  });
  const [currency, amount, date] = useWatch({
    control: form.control,
    name: ['currency', 'amount', 'date'],
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.allExpenses });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allDashboards });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allReports });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allCategories });
  };

  const save = useMutation({
    mutationFn: async (v: Values): Promise<string> => {
      const value = parseAmountInput(v.amount, v.currency)!;
      const note = v.note.trim() || null;
      if (!expense) {
        await createExpense({
          categoryId: v.categoryId,
          name: v.name,
          currency: v.currency,
          amount: value,
          paymentMethod: v.paymentMethod,
          note,
          // Today: leave it out and the API stamps now. Another day: midday there.
          ...(v.date === today ? {} : { spentAt: zonedInstant(v.date, me.timezone) }),
        });
        if (!v.repeat) return t('spending.saved');
        try {
          await createRecurringExpense({
            categoryId: v.categoryId,
            name: v.name,
            currency: v.currency,
            amount: value,
            dayOfMonth: repeatDay(v.date),
            paymentMethod: v.paymentMethod,
          });
          return t('spending.savedRepeat');
        } catch {
          return t('spending.repeatFailed');
        }
      }
      const patch: ExpensePatch = {};
      if (v.name !== expense.name) patch.name = v.name;
      if (v.categoryId !== expense.category.id) patch.categoryId = v.categoryId;
      if (v.paymentMethod !== expense.paymentMethod) patch.paymentMethod = v.paymentMethod;
      if (note !== expense.note) patch.note = note;
      // Same clock time on the new day, so moving a date never reorders the day's items.
      if (v.date !== expense.localDate)
        patch.spentAt = zonedInstant(v.date, me.timezone, expense.localTime);
      const changed =
        v.currency !== expense.currency || value !== expense.amount
          ? { currency: v.currency, amount: value }
          : {};
      const body = { ...patch, ...changed } as ExpensePatch;
      if (Object.keys(body).length) await updateExpense(expense.id, body);
      return t('spending.updated');
    },
    onSuccess: (message) => {
      refresh();
      onDone(message);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        form.setError('categoryId', { message: t('spending.errors.categoryArchived') });
        void queryClient.invalidateQueries({ queryKey: queryKeys.allCategories });
        return;
      }
      applyFieldErrors(error, form.setError, ['amount', 'name', 'categoryId', 'note']);
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteExpense(expense!.id),
    onSuccess: () => {
      refresh();
      setConfirmDelete(false);
      onDone(t('spending.deleted'));
    },
  });

  // An item in an archived category keeps it until the user picks another (expenses.md §6.4).
  const options = [
    ...(categories.data ?? []),
    ...(expense?.category.archived ? [expense.category] : []),
  ];

  const errors = form.formState.errors;
  const fieldError = Object.keys(errors).length > 0;
  const repeatFrom = (() => {
    const day = repeatDay(date || today);
    const thisMonth = today.slice(0, 7) as MonthKey;
    const start = day <= Number(today.slice(8)) ? addMonths(thisMonth, 1) : thisMonth;
    return t('spending.repeatFrom', {
      day: ordinalDay(day, i18n.language),
      month: formatMonth(start, i18n.language),
    });
  })();

  return (
    <form noValidate className="space-y-5 pb-2" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
      <Card className="text-center">
        <AmountField
          currency={currency}
          text={amount ?? ''}
          error={errors.amount?.message}
          {...form.register('amount')}
        />
        <TodayHint
          amount={amount}
          currency={currency}
          date={date}
          dashboardToday={dashboard.data?.today}
          block={dashboard.data?.currencies.find((c) => c.currency === currency)}
          expense={expense}
        />
        <Controller
          control={form.control}
          name="currency"
          render={({ field }) => (
            <Segmented
              className="mt-4"
              label={t('spending.currency')}
              value={field.value}
              onChange={field.onChange}
              options={(['USD', 'KHR'] as Currency[]).map((c) => ({
                value: c,
                label: `${CURRENCY_SIGN[c]} ${c}`,
              }))}
            />
          )}
        />
      </Card>

      <Input
        label={t('spending.name')}
        placeholder={t('spending.namePlaceholder')}
        autoComplete="off"
        maxLength={200}
        error={errors.name?.message}
        {...form.register('name')}
      />

      <Controller
        control={form.control}
        name="categoryId"
        render={({ field }) => (
          <CategoryPicker
            categories={options}
            value={field.value}
            onChange={field.onChange}
            error={errors.categoryId?.message}
          />
        )}
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          type="date"
          label={t('spending.date')}
          max={today}
          error={errors.date?.message}
          {...form.register('date')}
        />
        <Select label={t('spending.paidWith')} {...form.register('paymentMethod')}>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {t(`spending.methods.${m}`)}
            </option>
          ))}
        </Select>
      </div>

      <Textarea label={t('spending.note')} rows={3} maxLength={500} {...form.register('note')} />

      {expense ? (
        expense.recurringId && <p className="text-body text-muted">{t('spending.fromRepeat')}</p>
      ) : (
        <Card>
          <Controller
            control={form.control}
            name="repeat"
            render={({ field }) => (
              <Toggle
                label={t('spending.repeat')}
                description={field.value ? repeatFrom : t('spending.repeatHint')}
                checked={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Card>
      )}

      {save.isError && !fieldError && (
        <AlertBanner tone="danger" role="alert" title={formErrorMessage(save.error, t)} />
      )}

      <div className={cn('flex flex-col gap-3', expense && 'sm:flex-row-reverse')}>
        <Button type="submit" size="lg" block loading={save.isPending}>
          {expense ? t('spending.saveChanges') : t('spending.save')}
        </Button>
        {expense && (
          <Button variant="danger" size="lg" block onClick={() => setConfirmDelete(true)}>
            {t('spending.delete')}
          </Button>
        )}
      </div>

      {expense && (
        <Modal
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          variant="confirm"
          size="sm"
          title={t('spending.deleteTitle')}
          description={t('spending.deleteBody', {
            name: expense.name,
            amount: formatMoney(expense.amount, expense.currency),
          })}
        >
          {remove.isError && (
            <AlertBanner
              tone="danger"
              role="alert"
              className="mb-3"
              title={formErrorMessage(remove.error, t)}
            />
          )}
          <div className="grid grid-cols-2 gap-3 pb-2">
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              {t('spending.cancel')}
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              {t('spending.delete')}
            </Button>
          </div>
        </Modal>
      )}
    </form>
  );
}

function amountIssue(
  input: string,
  currency: Currency,
  t: ReturnType<typeof useTranslation>['t'],
): string | null {
  if (!input.trim()) return t('spending.errors.amountRequired');
  const value = parseAmountInput(input, currency);
  if (value === null)
    return t(currency === 'USD' ? 'auth.errors.amountInvalidUSD' : 'auth.errors.amountInvalidKHR');
  if (toMinor(value, currency) <= 0) return t('spending.errors.amountZero');
  return null;
}

/** The big centred amount of the design: "$ 12.50". The input is as wide as its text. */
const AmountField = forwardRef<
  HTMLInputElement,
  { currency: Currency; text: string; error?: string } & InputHTMLAttributes<HTMLInputElement>
>(function AmountField({ currency, text, error, ...input }, ref) {
  const { t } = useTranslation();
  const id = useId();
  const placeholder = currency === 'USD' ? '0.00' : '0';
  return (
    <div>
      <label htmlFor={id} className="text-body text-muted">
        {t('spending.amount')}
      </label>
      <div className="mt-1 flex items-center justify-center gap-2">
        <span aria-hidden="true" className="text-[32px] font-bold text-muted">
          {CURRENCY_SIGN[currency]}
        </span>
        <input
          ref={ref}
          id={id}
          inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
          placeholder={placeholder}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          style={{ width: `${Math.min(Math.max((text || placeholder).length, 1), 14) + 0.5}ch` }}
          className="num min-w-0 max-w-full bg-transparent text-[44px] font-bold leading-tight text-ink placeholder:text-border focus:outline-none"
          {...input}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-label font-normal text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

/** "Today after this: $41.00 of $11.29 limit", from this month's dashboard. Today only. */
function TodayHint({
  amount,
  currency,
  date,
  dashboardToday,
  block,
  expense,
}: {
  amount: string;
  currency: Currency;
  date: string;
  dashboardToday: string | undefined;
  block: { spentToday: string; dailyLimit: string | null } | undefined;
  expense: Expense | null;
}) {
  const { t } = useTranslation();
  const value = parseAmountInput(amount ?? '', currency);
  if (!value || !dashboardToday || date !== dashboardToday) return null;
  // Editing today's item: it is already in spentToday, so count it once.
  const already =
    expense && expense.localDate === dashboardToday && expense.currency === currency
      ? toMinor(expense.amount, currency)
      : 0;
  const after = toMinor(block?.spentToday ?? '0', currency) - already + toMinor(value, currency);
  const limit = block?.dailyLimit ?? null;
  const over = limit !== null && after > toMinor(limit, currency);
  const shown = formatMoney(fromMinor(after, currency), currency);
  return (
    <p
      className={cn('mt-2 text-body', over ? 'font-medium text-warning' : 'text-muted')}
      aria-live="polite"
    >
      {limit === null
        ? t('spending.todayAfterNoLimit', { after: shown })
        : t('spending.todayAfter', { after: shown, limit: formatMoney(limit, currency) })}
    </p>
  );
}
