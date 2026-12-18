import { ChartNoAxesColumn, House, Settings, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  end: boolean;
  icon: LucideIcon;
  /** Label in the desktop sidebar. */
  labelKey: 'nav.dashboard' | 'nav.reports' | 'nav.settings';
  /** Shorter label in the phone bottom bar (design: Home · Report · Settings). */
  shortKey: 'nav.home' | 'nav.report' | 'nav.settings';
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', end: true, icon: House, labelKey: 'nav.dashboard', shortKey: 'nav.home' },
  {
    to: '/reports',
    end: false,
    icon: ChartNoAxesColumn,
    labelKey: 'nav.reports',
    shortKey: 'nav.report',
  },
  {
    to: '/settings',
    end: false,
    icon: Settings,
    labelKey: 'nav.settings',
    shortKey: 'nav.settings',
  },
];

/** The Add spending pop-up opens on any page from this search param (built in M6). */
export const ADD_SPENDING_SEARCH = '?add=spending';
