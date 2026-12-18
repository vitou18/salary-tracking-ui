import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';

export interface TabItem {
  to: string;
  label: string;
}

/**
 * Settings tabs (Profile & app · Salary & income · Categories · Spending alerts). Each tab is
 * its own route, so these are links: the active one gets aria-current="page". Scrolls sideways
 * on a phone instead of wrapping.
 */
export function Tabs({
  label,
  items,
  className,
}: {
  label: string;
  items: TabItem[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn('-mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0', className)}>
      <ul className="flex min-w-max gap-6 border-b border-border">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cn(
                  '-mb-px inline-flex h-11 items-center border-b-2 text-[15px] transition-colors',
                  isActive
                    ? 'border-primary font-semibold text-primary'
                    : 'border-transparent text-muted hover:text-ink',
                )
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
