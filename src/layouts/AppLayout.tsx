import { PageOutlet } from '@/layouts/PageOutlet';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Icon, type IconName } from '@/components/ui';
import { SpendingModalHost } from '@/features/spending/SpendingModal';
import { ADD_SPENDING_SEARCH, NAV_ITEMS } from './navItems';

/**
 * Signed-in pages, the same on every screen: the page, and a bottom bar with Home and Report,
 * the round Add spending button in the middle, then Settings. On wide screens the bar's items
 * stay together in the middle instead of spreading across the screen.
 */
export function AppLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const addSpending = { pathname, search: ADD_SPENDING_SEARCH };

  return (
    <div className="min-h-dvh">
      {/* First stop for the keyboard: past the navigation to the page (WCAG 2.4.1). */}
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-3 text-body font-semibold text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t('nav.skip')}
      </a>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl px-5 pb-28 pt-6 outline-none lg:px-8 lg:pt-8"
      >
        <PageOutlet />
      </main>

      <SpendingModalHost />

      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {NAV_ITEMS.slice(0, 2).map((item) => (
            <BottomNavLink key={item.to} {...item} label={t(item.shortKey)} />
          ))}
          <div className="flex items-start justify-center">
            <Link
              to={addSpending}
              aria-label={t('nav.addSpending')}
              title={t('nav.addSpending')}
              className="-mt-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-fab transition-colors hover:bg-primary-active"
            >
              <Icon name="plus" size={28} />
            </Link>
          </div>
          {NAV_ITEMS.slice(2).map((item) => (
            <BottomNavLink key={item.to} {...item} label={t(item.shortKey)} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function BottomNavLink({
  to,
  end,
  icon,
  label,
}: {
  to: string;
  end: boolean;
  icon: IconName;
  label: string;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx(
          'flex flex-col items-center gap-1 py-2.5 text-label transition-colors',
          isActive ? 'font-semibold text-accent' : 'text-muted hover:text-ink',
        )
      }
    >
      <Icon name={icon} size={24} />
      {label}
    </NavLink>
  );
}
