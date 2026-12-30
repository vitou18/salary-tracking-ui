import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Currency, Language } from '@/api/types';
import { AlertBanner, Icon, Modal, Toggle, type IconName } from '@/components/ui';
import { getDashboard } from '@/features/dashboard/api';
import { useCurrentUser, useLogout, useUpdateMe } from '@/features/auth/session';
import { useCurrency } from '@/hooks/useCurrency';
import { LANGUAGES } from '@/i18n';
import { cn } from '@/lib/cn';
import { formErrorMessage } from '@/lib/formErrors';
import { initials } from '@/lib/initials';
import { uploadedSrc } from '@/lib/uploads';
import { CURRENCY_SIGN, formatMoney } from '@/lib/money';
import { ordinalDay } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { getAlertSettings } from './alerts/api';
import { listCategories } from './categories/api';
import { getIncomeSettings } from './income/api';

const LANGUAGE_NAME: Record<Language, string> = { en: 'English', km: 'ខ្មែរ' };
const CURRENCIES: Currency[] = ['USD', 'KHR'];

/** /settings: the list page from the Settings design, on phone and desktop alike. */
export function SettingsHome() {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const avatarSrc = uploadedSrc(me.avatar);
  const logout = useLogout();
  const update = useUpdateMe();

  return (
    <div className="max-w-2xl space-y-section">
      <h1 className="text-h1 text-ink">{t('pages.settings')}</h1>

      <section
        aria-label={t('settings.profile')}
        className="flex items-center gap-4 rounded-card border border-border bg-surface p-card"
      >
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt=""
            className="h-14 w-14 shrink-0 rounded-pill bg-subtle object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill bg-primary text-[20px] font-semibold text-on-primary"
          >
            {initials(me.fullName)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[18px] font-semibold text-ink">{me.fullName}</p>
          <p className="truncate text-body text-muted">{me.email}</p>
        </div>
        <Link
          to="/settings/profile"
          aria-label={t('settings.editProfile')}
          className="rounded-control px-2 py-1 text-[16px] font-semibold text-accent hover:bg-subtle"
        >
          {t('settings.edit')}
        </Link>
      </section>

      <Group label={t('settings.money')}>
        <MoneyRows />
      </Group>

      <Group label={t('settings.app')}>
        <CurrencyRow update={update} />
        <LanguageRow update={update} />
        <li className="flex items-center gap-4 px-card py-4">
          <span aria-hidden="true" className="flex-1 text-[16px] text-ink">
            {t('settings.darkMode')}
          </span>
          <Toggle
            hideLabel
            label={t('settings.darkMode')}
            checked={me.darkMode}
            disabled={update.isPending}
            onChange={(darkMode) => update.mutate({ darkMode })}
          />
        </li>
      </Group>
      {update.isError && (
        <AlertBanner tone="danger" role="alert" title={formErrorMessage(update.error, t)} />
      )}

      <Group label={t('settings.account')}>
        <LinkRow to="/settings/password" title={t('pages.settingsPassword')} />
        <LinkRow to="/settings/devices" title={t('pages.settingsDevices')} />
        <li>
          <button
            type="button"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
            className="flex w-full items-center px-card py-4 text-left text-[16px] font-medium text-danger hover:bg-subtle/60 disabled:opacity-60"
          >
            {logout.isPending ? t('settings.loggingOut') : t('settings.logout')}
          </button>
        </li>
      </Group>
      {logout.isError && (
        <AlertBanner tone="danger" role="alert" title={formErrorMessage(logout.error, t)} />
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={label}>
      <h2 className="mb-2 px-1 text-label uppercase tracking-wide text-muted">{label}</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {children}
      </ul>
    </section>
  );
}

const rowClass =
  'flex w-full items-center gap-4 px-card py-4 text-left transition-colors hover:bg-subtle/60';

function LinkRow({
  to,
  title,
  summary,
  icon,
  tone = 'primary',
}: {
  to: string;
  title: string;
  summary?: string;
  icon?: IconName;
  tone?: 'primary' | 'warning';
}) {
  return (
    <li>
      <Link to={to} className={rowClass}>
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-control',
              tone === 'primary' ? 'bg-primary-tint text-accent' : 'bg-warning-tint text-warning',
            )}
          >
            <Icon name={icon} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] text-ink">{title}</span>
          {summary !== undefined && (
            <span className="block text-body text-muted">{summary || ' '}</span>
          )}
        </span>
        <Icon name="next" className="shrink-0 text-muted" />
      </Link>
    </li>
  );
}

/** The MONEY rows, each with a one-line summary of the page behind it. */
function MoneyRows() {
  const { t, i18n } = useTranslation();
  const currency = useCurrency();
  const income = useQuery({ queryKey: queryKeys.incomeSettings, queryFn: getIncomeSettings });
  const categories = useQuery({
    queryKey: queryKeys.categories(false),
    queryFn: () => listCategories(false),
  });
  const alerts = useQuery({ queryKey: queryKeys.alertSettings, queryFn: getAlertSettings });
  const dashboard = useQuery({
    queryKey: queryKeys.dashboard(null),
    queryFn: () => getDashboard(),
  });

  let incomeSummary = '';
  if (income.data) {
    const payday = t('settings.payday', { day: ordinalDay(income.data.payday, i18n.language) });
    const amount = income.data.defaults.find((d) => d.currency === currency)?.amount;
    incomeSummary =
      income.data.mode === 'monthly'
        ? `${t('settings.incomeByMonth')} · ${payday}`
        : amount
          ? `${t('settings.incomeEveryMonth', { amount: formatMoney(amount, currency) })} · ${payday}`
          : `${t('settings.incomeNotSet')} · ${payday}`;
  }

  let alertSummary = '';
  if (alerts.data && dashboard.data) {
    const limit = dashboard.data.currencies.find((c) => c.currency === currency)?.dailyLimit;
    const warn = t('settings.warnAt', { pct: alerts.data.monthlyThresholdPct });
    alertSummary = `${
      limit
        ? t('settings.dailyLimit', { amount: formatMoney(limit, currency) })
        : t('settings.noDailyLimit')
    } · ${warn}`;
  }

  return (
    <>
      <LinkRow
        to="/settings/income"
        icon="wallet"
        title={t('pages.settingsIncome')}
        summary={incomeSummary}
      />
      <LinkRow
        to="/settings/categories"
        icon="category"
        title={t('pages.settingsCategories')}
        summary={
          categories.data ? t('settings.categoriesSummary', { count: categories.data.length }) : ''
        }
      />
      <LinkRow
        to="/settings/alerts"
        icon="bell"
        tone="warning"
        title={t('pages.settingsAlerts')}
        summary={alertSummary}
      />
    </>
  );
}

/** A row that opens a small pop-up with two choices; picking one saves it straight away. */
function ChoiceRow<T extends string>({
  title,
  hint,
  value,
  options,
  onPick,
}: {
  title: string;
  hint?: string;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onPick: (value: T) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <li>
      <button type="button" className={rowClass} onClick={() => setOpen(true)}>
        <span className="flex-1 text-[16px] text-ink">{title}</span>
        <span className="text-[16px] text-muted" lang={current?.lang}>
          {current?.label}
        </span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={hint}
        size="sm"
        variant="confirm"
      >
        <div role="radiogroup" aria-label={title} className="space-y-2">
          {options.map((o) => {
            const on = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={busy}
                lang={o.lang}
                onClick={async () => {
                  if (!on) {
                    setBusy(true);
                    try {
                      await onPick(o.value);
                    } catch {
                      // The page shows the error under the APP group.
                    } finally {
                      setBusy(false);
                    }
                  }
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-control border px-4 py-3 text-left text-[16px]',
                  on
                    ? 'border-accent bg-primary-tint font-semibold text-accent'
                    : 'border-border text-ink hover:bg-subtle',
                )}
              >
                {o.label}
                {on && <Icon name="check" />}
              </button>
            );
          })}
        </div>
      </Modal>
    </li>
  );
}

function CurrencyRow({ update }: { update: ReturnType<typeof useUpdateMe> }) {
  const { t } = useTranslation();
  const me = useCurrentUser();
  return (
    <ChoiceRow
      title={t('settings.currency')}
      hint={t('settings.currencyHint')}
      value={me.defaultCurrency}
      options={CURRENCIES.map((c) => ({ value: c, label: `${c} ${CURRENCY_SIGN[c]}` }))}
      onPick={(defaultCurrency) => update.mutateAsync({ defaultCurrency })}
    />
  );
}

function LanguageRow({ update }: { update: ReturnType<typeof useUpdateMe> }) {
  const { t } = useTranslation();
  const me = useCurrentUser();
  return (
    <ChoiceRow
      title={t('settings.language')}
      value={me.language}
      options={LANGUAGES.map((l) => ({ value: l, label: LANGUAGE_NAME[l], lang: l }))}
      onPick={(language) => update.mutateAsync({ language })}
    />
  );
}
