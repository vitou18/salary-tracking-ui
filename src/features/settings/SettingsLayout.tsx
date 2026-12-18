import { PageOutlet } from '@/layouts/PageOutlet';
import { useTranslation } from 'react-i18next';
import { Link, useMatches } from 'react-router-dom';
import { Icon } from '@/components/ui';
import type { SettingsTitle } from './settingsRoutes';

/**
 * Settings, as in the design: `/settings` is the list page (it draws its own heading), and
 * every page under it has the round ‹ back button with the page's name as its title. No tabs.
 * The title comes from the route's `handle`.
 */
export function SettingsLayout() {
  const { t } = useTranslation();
  const title = useMatches()
    .map((m) => (m.handle as { title?: SettingsTitle } | undefined)?.title)
    .reverse()
    .find(Boolean);

  if (!title) return <PageOutlet />;
  return (
    <div className="max-w-2xl">
      <div className="mb-3 flex items-center gap-4">
        <Link
          to="/settings"
          aria-label={t('settings.back')}
          title={t('settings.back')}
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-pill border border-border bg-surface text-ink transition-colors hover:bg-subtle"
        >
          <Icon name="back" />
        </Link>
        <h1 className="min-w-0 text-h1 text-ink">{t(title)}</h1>
      </div>
      <PageOutlet />
    </div>
  );
}
