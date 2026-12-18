import { useTranslation } from 'react-i18next';
import { Button, Card } from '@/components/ui';
import { useCurrentUser, useLogout } from '@/features/auth/session';
import { DevicesCard } from './DevicesCard';

/**
 * Settings › Profile & app. M2 builds devices and log out; name, email, currency, language,
 * dark mode and password arrive in M10.
 */
export function ProfilePage() {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const logout = useLogout();

  return (
    <div className="space-y-section">
      <Card title={t('settings.account')}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-[16px] font-semibold text-ink">{me.fullName}</p>
            <p className="truncate text-body text-muted">{me.email}</p>
          </div>
          <Button
            variant="danger"
            icon="logout"
            loading={logout.isPending}
            onClick={() => logout.mutate()}
          >
            {t('settings.logout')}
          </Button>
        </div>
      </Card>
      <DevicesCard />
    </div>
  );
}
