import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/api/errors';
import type { Currency } from '@/api/types';
import { AlertBanner, Button, Input, Modal, MonthSwitcher } from '@/components/ui';
import { formErrorMessage } from '@/lib/formErrors';
import { CURRENCY_SIGN, parseAmountInput } from '@/lib/money';
import { formatMonth, type MonthKey } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { deleteMonthlyIncome, getMonthlyIncome, putMonthlyIncome } from './api';

export interface MonthEdit {
  month: MonthKey;
  /** This currency's override, or null when the month uses the default. */
  amount: string | null;
  note: string | null;
  /** Editing a listed month: the month cannot change. Adding: pick any month. */
  fixedMonth: boolean;
}

export function MonthIncomeModal({
  currency,
  edit,
  onClose,
}: {
  currency: Currency;
  edit: MonthEdit | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <Modal
      open={edit !== null}
      onClose={onClose}
      size="sm"
      title={edit?.fixedMonth ? formatMonth(edit.month, i18n.language) : t('income.monthTitle')}
      description={t('income.monthHint')}
    >
      {/* Keyed so each opening starts from the row that was clicked. */}
      {edit && (
        <MonthForm
          key={`${edit.month}-${edit.fixedMonth}`}
          currency={currency}
          edit={edit}
          onDone={onClose}
        />
      )}
    </Modal>
  );
}

function MonthForm({
  currency,
  edit,
  onDone,
}: {
  currency: Currency;
  edit: MonthEdit;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [month, setMonth] = useState<MonthKey>(edit.month);
  const [amount, setAmount] = useState(edit.amount ?? '');
  const [note, setNote] = useState(edit.note ?? '');
  const [amountError, setAmountError] = useState<string | undefined>();

  const done = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.income });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allDashboards });
    void queryClient.invalidateQueries({ queryKey: queryKeys.allReports });
    onDone();
  };

  /** The other currency's overrides for this month, which every write must carry along. */
  const othersFor = async (m: MonthKey) =>
    ((await getMonthlyIncome(m))?.amounts ?? []).filter((a) => a.currency !== currency);

  const save = useMutation({
    mutationFn: async (value: string) => {
      const others = await othersFor(month);
      return putMonthlyIncome(month, [
        ...others,
        { currency, amount: value, note: note.trim() || null },
      ]);
    },
    onSuccess: done,
    onError: (error) => {
      const issue =
        error instanceof ApiError
          ? error.details.find((d) => d.field.endsWith('.amount'))
          : undefined;
      if (issue) setAmountError(issue.issue);
    },
  });

  // "Use default again" clears this currency only. DELETE would clear both, so it is used only
  // when this currency was the month's last override (income.md §2).
  const reset = useMutation({
    mutationFn: async () => {
      const others = await othersFor(month);
      if (others.length) await putMonthlyIncome(month, others);
      else await deleteMonthlyIncome(month);
    },
    onSuccess: done,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount.trim()) return setAmountError(t('income.amountRequired'));
    const value = parseAmountInput(amount, currency);
    if (value === null) {
      return setAmountError(
        t(currency === 'USD' ? 'auth.errors.amountInvalidUSD' : 'auth.errors.amountInvalidKHR'),
      );
    }
    setAmountError(undefined);
    save.mutate(value);
  };

  const failure =
    (save.isError && !amountError) || reset.isError ? (save.error ?? reset.error) : null;

  return (
    <form noValidate onSubmit={submit} className="space-y-5 pb-2">
      {!edit.fixedMonth && <MonthSwitcher block value={month} onChange={setMonth} />}
      <Input
        label={t('income.amount')}
        prefix={CURRENCY_SIGN[currency]}
        inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={amountError}
        autoFocus
      />
      <Input
        label={t('income.note')}
        placeholder={t('income.notePlaceholder')}
        maxLength={200}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {failure && <AlertBanner tone="danger" role="alert" title={formErrorMessage(failure, t)} />}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {edit.amount !== null ? (
          <Button variant="text" loading={reset.isPending} onClick={() => reset.mutate()}>
            {t('income.useDefault')}
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" loading={save.isPending}>
          {t('income.saveMonth')}
        </Button>
      </div>
    </form>
  );
}
