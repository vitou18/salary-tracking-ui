import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { Tabs } from '@/components/ui';

/** Settings pages share a title and the four tabs from the design's navigation sheet. */
export function SettingsLayout() {
  const { t } = useTranslation();
  return (
    <div>
      <h1 className="text-h1 text-ink">{t('pages.settings')}</h1>
      <Tabs
        className="mb-6 mt-4"
        label={t('settings.sections')}
        items={[
          { to: '/settings/profile', label: t('pages.settingsProfile') },
          { to: '/settings/income', label: t('pages.settingsIncome') },
          { to: '/settings/categories', label: t('pages.settingsCategories') },
          { to: '/settings/alerts', label: t('pages.settingsAlerts') },
        ]}
      />
      <Outlet />
    </div>
  );
}
