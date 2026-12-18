import clsx from 'clsx';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { ADD_SPENDING_SEARCH, NAV_ITEMS } from './navItems';

/**
 * Signed-in pages. Desktop (lg+): sidebar and top bar. Phone: bottom bar with the round
 * Add spending button in the middle, as in the Dashboard and Settings designs.
 */
export function AppLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const addSpending = { pathname, search: ADD_SPENDING_SEARCH };

  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface px-4 py-6 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-3 rounded-control px-2">
          <BrandMark size="sm" />
          <span className="text-h2 text-ink">{t('app.name')}</span>
        </Link>
        <nav aria-label={t('nav.main')} className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, end, icon: Icon, labelKey }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  'flex min-h-control items-center gap-3 rounded-control px-3 text-body transition-colors',
                  isActive
                    ? 'bg-primary-tint font-medium text-primary'
                    : 'text-ink hover:bg-subtle',
                )
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {t(labelKey)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 hidden h-16 items-center justify-end border-b border-border bg-surface/90 px-8 backdrop-blur lg:flex">
          <Link
            to={addSpending}
            className="inline-flex h-control items-center gap-2 rounded-control bg-primary px-4 text-body font-semibold text-on-primary hover:bg-primary/90"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            {t('nav.addSpending')}
          </Link>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-28 pt-6 lg:px-8 lg:pb-10 lg:pt-8">
          <Outlet />
        </main>
      </div>

      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV_ITEMS.slice(0, 2).map((item) => (
          <BottomNavLink key={item.to} {...item} label={t(item.shortKey)} />
        ))}
        <div className="flex items-start justify-center">
          <Link
            to={addSpending}
            aria-label={t('nav.addSpending')}
            className="-mt-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg shadow-primary/30"
          >
            <Plus className="h-7 w-7" aria-hidden="true" />
          </Link>
        </div>
        {NAV_ITEMS.slice(2).map((item) => (
          <BottomNavLink key={item.to} {...item} label={t(item.shortKey)} />
        ))}
      </nav>
    </div>
  );
}

function BottomNavLink({
  to,
  end,
  icon: Icon,
  label,
}: {
  to: string;
  end: boolean;
  icon: (typeof NAV_ITEMS)[number]['icon'];
  label: string;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx(
          'flex flex-col items-center gap-1 py-2.5 text-label',
          isActive ? 'font-semibold text-primary' : 'text-muted',
        )
      }
    >
      <Icon className="h-6 w-6" aria-hidden="true" />
      {label}
    </NavLink>
  );
}
