import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ImageUploadField } from '@/components/ImageUploadField';
import { AlertBanner, Button, Card, Input } from '@/components/ui';
import { useCurrentUser, useUpdateMe } from '@/features/auth/session';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';
import { initials } from '@/lib/initials';

/**
 * Settings › Profile (the list page's Edit). The name and the picture are what can be edited
 * here: currency, language and dark mode sit on the list page, and the email address cannot
 * change in v1 (profile.md §2), so it is shown, not offered as a field.
 *
 * The picture is saved with the Save button, not the moment it is chosen, so it behaves like
 * every other field on the form -- the same as a category icon. What the upload itself returns
 * is a bare filename, and that is all the API is told (profile.md §2).
 */
export function ProfilePage() {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const update = useUpdateMe();
  const [saved, setSaved] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(1, t('profile.nameRequired')).max(100),
        avatar: z.string().nullable(),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: me.fullName, avatar: me.avatar },
  });

  const onSubmit = form.handleSubmit((v) => {
    setSaved(false);
    update.mutate(
      { fullName: v.fullName, avatar: v.avatar },
      {
        onSuccess: (next) => {
          form.reset({ fullName: next.fullName, avatar: next.avatar });
          setSaved(true);
        },
        onError: (error) => applyFieldErrors(error, form.setError, ['fullName', 'avatar']),
      },
    );
  });

  const avatar = useWatch({ control: form.control, name: 'avatar' });

  const otherError =
    update.isError && !form.formState.errors.fullName && formErrorMessage(update.error, t);

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-section">
      <Card>
        <div className="space-y-5">
          <ImageUploadField
            round
            value={avatar}
            disabled={update.isPending}
            onChange={(next) => {
              setSaved(false);
              form.setValue('avatar', next, { shouldDirty: true });
            }}
            labels={{
              field: t('profile.avatar'),
              choose: t('profile.avatarChoose'),
              replace: t('profile.avatarReplace'),
              remove: t('profile.avatarRemove'),
              uploading: t('profile.avatarUploading'),
              hint: t('profile.avatarHint'),
            }}
            placeholder={
              <span
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-primary text-[20px] font-semibold text-on-primary"
              >
                {initials(me.fullName)}
              </span>
            }
          />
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
          <p role="status" className="text-body font-medium text-accent">
            {t('profile.saved')}
          </p>
        )}
      </div>
    </form>
  );
}
