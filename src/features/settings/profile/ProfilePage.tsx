import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { AlertBanner, Button, Card, Input } from '@/components/ui';
import { useCurrentUser, useUpdateMe } from '@/features/auth/session';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';

/**
 * Settings › Profile (the list page's Edit). The name is the one thing to edit here: currency,
 * language and dark mode sit on the list page, and the email address cannot change in v1
 * (profile.md §2), so it is shown, not offered as a field.
 */
export function ProfilePage() {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const update = useUpdateMe();
  const [saved, setSaved] = useState(false);

  const schema = useMemo(
    () => z.object({ fullName: z.string().trim().min(1, t('profile.nameRequired')).max(100) }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: me.fullName },
  });

  const onSubmit = form.handleSubmit((v) => {
    setSaved(false);
    update.mutate(
      { fullName: v.fullName },
      {
        onSuccess: (next) => {
          form.reset({ fullName: next.fullName });
          setSaved(true);
        },
        onError: (error) => applyFieldErrors(error, form.setError, ['fullName']),
      },
    );
  });

  const otherError =
    update.isError && !form.formState.errors.fullName && formErrorMessage(update.error, t);

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-section">
      <Card>
        <div className="space-y-5">
          <Input
            label={t('profile.name')}
            autoComplete="name"
            error={form.formState.errors.fullName?.message}
            {...form.register('fullName', { onChange: () => setSaved(false) })}
          />
          <div>
            <p className="text-label text-muted">{t('profile.email')}</p>
            <p className="mt-1 break-all text-[16px] text-ink">{me.email}</p>
            <p className="mt-1 text-body text-muted">{t('profile.emailFixed')}</p>
          </div>
        </div>
      </Card>
      {otherError && <AlertBanner tone="danger" role="alert" title={otherError} />}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" loading={update.isPending}>
          {t('profile.save')}
        </Button>
        {saved && (
          <p role="status" className="text-body font-medium text-primary">
            {t('profile.saved')}
          </p>
        )}
      </div>
    </form>
  );
}
