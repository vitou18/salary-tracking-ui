import { PageOutlet } from '@/layouts/PageOutlet';
import clsx from 'clsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Icon, type IconName } from '@/components/ui';
import { useCurrentUser } from '@/features/auth/session';
import { SpendingModalHost } from '@/features/spending/SpendingModal';
import { initials } from '@/lib/initials';
import { uploadedSrc } from '@/lib/uploads';
import { BrandMark } from './BrandMark';
import { ADD_SPENDING_SEARCH, NAV_ITEMS } from './navItems';

/**
 * Signed-in pages. Phone: an app bar at the top that stays put while the page scrolls.
 * Desktop (lg+): sidebar, and a round Add spending button fixed at the bottom
 * right. Phone: bottom bar with the same round button in the middle.
 */
export function AppLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const me = useCurrentUser();
  const addSpending = { pathname, search: ADD_SPENDING_SEARCH };

  return (
    <div className="min-h-dvh lg:flex">
      {/* First stop for the keyboard: past the navigation to the page (WCAG 2.4.1). */}
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-3 text-body font-semibold text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t('nav.skip')}
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface px-4 py-6 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-3 rounded-control px-2">
          <BrandMark size="sm" />
          <span className="text-h2 text-ink">{t('app.name')}</span>
        </Link>
        <nav aria-label={t('nav.main')} className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, end, icon, labelKey }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  'flex min-h-control items-center gap-3 rounded-control px-3 text-body transition-colors',
                  isActive ? 'bg-primary-tint font-medium text-accent' : 'text-ink hover:bg-subtle',
                )
              }
            >
              <Icon name={icon} />
              {t(labelKey)}
            </NavLink>
          ))}
        </nav>
        {/* Add spending floats at the bottom right, in reach wherever the page is scrolled. It's
            inside the sidebar so it belongs to a landmark; `fixed` takes it out of the sidebar's box. */}
        <Link
          to={addSpending}
          aria-label={t('nav.addSpending')}
          title={t('nav.addSpending')}
          className="fixed bottom-8 right-8 z-20 hidden h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-fab transition-colors hover:bg-primary-active lg:inline-flex"
        >
          <Icon name="plus" size={28} />
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phone app bar: stays at the top while the page scrolls under it. */}
        <header className="sticky top-0 z-30 border-b border-border bg-page/85 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center justify-between gap-3 pl-5 pr-3">
            <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-control">
              <BrandMark size="sm" />
              {/* Logo only: the name is for screen readers, so the link still says where it goes. */}
              <span className="sr-only">{t('app.name')}</span>
            </Link>
            {/* 44 px to tap, 36 px to see. */}
            <Link
              to="/settings/profile"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill"
            >
              <Avatar name={me.fullName} avatar={me.avatar} />
              <span className="sr-only">{t('pages.settingsProfile')}</span>
            </Link>
          </div>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto outline-none w-full max-w-5xl flex-1 px-5 pb-28 pt-6 lg:px-8 lg:pb-28 lg:pt-8"
        >
          <PageOutlet />
        </main>
      </div>

      <SpendingModalHost />

      <nav
        aria-label={t('nav.bottom')}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV_ITEMS.slice(0, 2).map((item) => (
          <BottomNavLink key={item.to} {...item} label={t(item.shortKey)} />
        ))}
        <div className="flex items-start justify-center">
          <Link
            to={addSpending}
            aria-label={t('nav.addSpending')}
            className="-mt-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-fab"
          >
            <Icon name="plus" size={28} />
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
          'flex flex-col items-center gap-1 py-2.5 text-label',
          isActive ? 'font-semibold text-accent' : 'text-muted',
        )
      }
    >
      <Icon name={icon} size={24} />
      {label}
    </NavLink>
  );
}

/** Your profile picture, or your initials when there is none or it fails to load. */
function Avatar({ name, avatar }: { name: string; avatar: string | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = uploadedSrc(avatar);
  if (src && failed !== src) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        onError={() => setFailed(src)}
        className="h-9 w-9 rounded-pill bg-subtle object-cover ring-2 ring-primary"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 items-center justify-center rounded-pill bg-primary text-label font-semibold text-on-primary"
    >
      {initials(name)}
    </span>
  );
}
