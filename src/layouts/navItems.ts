import type { SolidIconName } from '@/components/ui';

export interface NavItem {
  to: string;
  end: boolean;
  icon: Extract<SolidIconName, 'home' | 'report' | 'settings'>;
  /** Label in the desktop sidebar. */
  labelKey: 'nav.dashboard' | 'nav.reports' | 'nav.settings';
  /** Shorter label in the phone bottom bar (design: Home · Report · Settings). */
  shortKey: 'nav.home' | 'nav.report' | 'nav.settings';
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', end: true, icon: 'home', labelKey: 'nav.dashboard', shortKey: 'nav.home' },
  {
    to: '/reports',
    end: false,
    icon: 'report',
    labelKey: 'nav.reports',
    shortKey: 'nav.report',
  },
  {
    to: '/settings',
    end: false,
    icon: 'settings',
    labelKey: 'nav.settings',
    shortKey: 'nav.settings',
  },
];

/** The Add spending pop-up opens on any page from this search param. */
export const ADD_SPENDING_SEARCH = '?add=spending';

/** The same pop-up, editing one item: `?expense=<id>`. Lists link here (M7, M8). */
export const editSpendingSearch = (id: string) => `?expense=${encodeURIComponent(id)}`;
