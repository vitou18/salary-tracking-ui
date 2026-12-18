import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '@/api/errors';
import { ErrorState, Loading, Modal, SkeletonText } from '@/components/ui';
import { queryKeys } from '@/lib/queryKeys';
import { getExpense } from './api';

/**
 * The form and its validation libraries load when the pop-up first opens (M11 performance), so
 * the dashboard and every other page start without them.
 */
const SpendingForm = lazy(() =>
  import('./SpendingForm').then((m) => ({ default: m.SpendingForm })),
);

const formFallback = (
  <Loading>
    <SkeletonText lines={6} />
  </Loading>
);

/**
 * The Add / Edit spending pop-up, on any signed-in page. `?add=spending` opens it empty;
 * `?expense=<id>` opens that item. Closing drops the parameter, so Back closes it too.
 * After a save the pop-up closes and a short message says what happened.
 */
export function SpendingModalHost() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const adding = params.get('add') === 'spending';
  const editId = params.get('expense');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const close = (text?: string) => {
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        next.delete('add');
        next.delete('expense');
        return next;
      },
      { replace: true },
    );
    if (text) setMessage(text);
  };

  return (
    <>
      <Modal
        open={adding || editId !== null}
        onClose={() => close()}
        title={editId ? t('spending.editTitle') : t('spending.addTitle')}
      >
        <Suspense fallback={formFallback}>
          {editId ? (
            <EditSpending key={editId} id={editId} onDone={close} />
          ) : (
            adding && <SpendingForm expense={null} onDone={close} />
          )}
        </Suspense>
      </Modal>
      <p
        role="status"
        className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-sm rounded-control bg-ink px-4 py-3 text-center text-body font-medium text-surface shadow-pop empty:hidden lg:bottom-8"
      >
        {message}
      </p>
    </>
  );
}

function EditSpending({ id, onDone }: { id: string; onDone: (message?: string) => void }) {
  const { t } = useTranslation();
  const expense = useQuery({ queryKey: queryKeys.expense(id), queryFn: () => getExpense(id) });
  if (expense.isPending)
    return (
      <Loading>
        <SkeletonText lines={6} />
      </Loading>
    );
  if (expense.isError) {
    const gone = expense.error instanceof ApiError && expense.error.status === 404;
    return gone ? (
      <p className="py-6 text-center text-body text-muted">{t('spending.notFound')}</p>
    ) : (
      <ErrorState error={expense.error} onRetry={() => void expense.refetch()} />
    );
  }
  return <SpendingForm expense={expense.data} onDone={onDone} />;
}
