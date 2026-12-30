import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/ui';
import { BrandMark } from '@/layouts/BrandMark';
import { PageOutlet } from '@/layouts/PageOutlet';

/**
 * Log in, Register, Forgot and Reset password. One narrow column on a phone; on a desktop the
 * form sits on the right and a panel on the left says what the app is for.
 */
export function AuthLayout() {
  const { t } = useTranslation();
  const points = [t('auth.panel.point1'), t('auth.panel.point2'), t('auth.panel.point3')];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <aside className="hidden flex-col border-r border-border bg-surface p-12 lg:flex">
        <div className="my-auto max-w-md">
          <BrandMark size="xl" />
          <p className="mt-8 text-[44px] font-bold leading-[1.1] tracking-[-0.5px] text-accent">
            {t('app.tagline')}
          </p>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">{t('auth.panel.body')}</p>
          <ul className="mt-8 space-y-3">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-3 text-body text-ink">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-primary text-on-primary">
                  <Icon name="check" size={16} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-label font-normal text-muted">{t('auth.panel.private')}</p>
      </aside>

      <div className="flex justify-center px-6 py-10 sm:items-center lg:px-12">
        <main className="w-full max-w-[420px]">
          <PageOutlet />
        </main>
      </div>
    </div>
  );
}
