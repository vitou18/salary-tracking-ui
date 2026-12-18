import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Category } from '@/api/types';
import { AlertBanner, Button, Modal } from '@/components/ui';
import { formErrorMessage } from '@/lib/formErrors';
import { queryKeys } from '@/lib/queryKeys';
import { deleteCategory } from './api';

/**
 * Delete with confirm. The counts on the category say beforehand whether the API will delete
 * or archive it, so the dialog says which (categories.md §1).
 */
export function DeleteCategoryDialog({
  category,
  onClose,
  onDone,
}: {
  category: Category | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const used = category ? category.expenseCount + category.recurringCount : 0;

  const remove = useMutation({
    mutationFn: (c: Category) => deleteCategory(c.id),
    onSuccess: (result, c) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allCategories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allDashboards });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allReports });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allExpenses });
      onDone(
        t(result.outcome === 'archived' ? 'categories.archived' : 'categories.deleted', {
          name: c.name,
        }),
      );
    },
  });

  const close = () => {
    remove.reset();
    onClose();
  };

  return (
    <Modal
      open={category !== null}
      onClose={close}
      variant="confirm"
      size="sm"
      title={category ? t('categories.deleteTitle', { name: category.name }) : ''}
      description={
        category
          ? used
            ? t('categories.deleteUsed', { name: category.name, count: used })
            : t('categories.deleteUnused')
          : undefined
      }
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
        <Button variant="secondary" onClick={close}>
          {t('categories.cancel')}
        </Button>
        <Button
          variant="danger"
          loading={remove.isPending}
          onClick={() => category && remove.mutate(category)}
        >
          {used ? t('categories.archiveConfirm') : t('categories.deleteConfirm')}
        </Button>
      </div>
    </Modal>
  );
}
