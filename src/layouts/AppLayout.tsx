import { PageOutlet } from '@/layouts/PageOutlet';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Icon, SolidIcon, type SolidIconName } from '@/components/ui';
import { SpendingModalHost } from '@/features/spending/SpendingModal';
import { ADD_SPENDING_SEARCH, NAV_ITEMS } from './navItems';

/**
 * Signed-in pages, the same on every screen: the page, and a bottom bar with Home and Report,
 * the round Add spending button raised in the middle on a cradle, then Settings and Profile.
 * Solid icons only; the current page's icon is dark, the others grey. The names are kept for
 * screen readers and show as tooltips.
 */
export function AppLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const addSpending = { pathname, search: ADD_SPENDING_SEARCH };
  // Profile has its own item, so Settings is not lit there.
  const onProfile = pathname.startsWith('/settings/profile');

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
        className="fixed inset-x-0 bottom-0 z-20 rounded-t-[28px] border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgb(0_0_0/0.06)]"
      >
        <div className="relative mx-auto grid max-w-md grid-cols-5 px-2">
          {NAV_ITEMS.slice(0, 2).map((item) => (
            <Tab
              key={item.to}
              to={item.to}
              end={item.end}
              icon={item.icon}
              label={t(item.shortKey)}
            />
          ))}

          <div className="relative flex justify-center">
            {/* The cradle: a disc of the bar's colour that lifts above its top edge. */}
            <span
              aria-hidden="true"
              className="absolute -top-9 h-[84px] w-[84px] rounded-full border-t border-border bg-surface shadow-[0_-6px_16px_rgb(0_0_0/0.06)]"
            />
            <Link
              to={addSpending}
              aria-label={t('nav.addSpending')}
              title={t('nav.addSpending')}
              className="relative -mt-7 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary text-on-primary shadow-fab transition-[background-color,transform] duration-200 hover:bg-primary-active active:scale-95"
            >
              <Icon name="plus" size={28} />
            </Link>
          </div>

          {NAV_ITEMS.slice(2).map((item) => (
            <Tab
              key={item.to}
              to={item.to}
              end={item.end}
              icon={item.icon}
              label={t(item.shortKey)}
              active={onProfile ? false : undefined}
            />
          ))}
          <Tab
            to="/settings/profile"
            end={false}
            icon="profile"
            label={t('pages.settingsProfile')}
          />
        </div>
      </nav>
    </div>
  );
}

function Tab({
  to,
  end,
  icon,
  label,
  active,
}: {
  to: string;
  end: boolean;
  icon: SolidIconName;
  label: string;
  /** Overrides the router's own match. */
  active?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      title={label}
      aria-current={active === false ? 'false' : 'page'}
      className={({ isActive }) =>
        clsx(
          'flex h-16 items-center justify-center transition-[color,transform] duration-200 active:scale-90',
          (active ?? isActive) ? 'text-ink' : 'text-muted/70 hover:text-muted',
        )
      }
    >
      <SolidIcon name={icon} size={26} />
      <span className="sr-only">{label}</span>
    </NavLink>
  );
}
