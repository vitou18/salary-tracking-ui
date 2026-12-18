import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Session } from '@/api/types';
import { Badge, Button, Card, ErrorState, Icon, Loading, SkeletonText } from '@/components/ui';
import { deleteSession, listSessions } from '@/features/auth/api';
import { useCurrentUser, useSignedOut } from '@/features/auth/session';
import { formatDate, localDate } from '@/lib/date';
import { queryKeys } from '@/lib/queryKeys';
import { describeUserAgent, relativeTime } from './userAgent';

/** Settings › Signed-in devices: where the account is signed in, with sign-out per device. */
export function DevicesCard() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const signedOut = useSignedOut();
  const sessions = useQuery({ queryKey: queryKeys.sessions, queryFn: listSessions });

  const signOut = useMutation({
    mutationFn: (s: Session) => deleteSession(s.id),
    // Signing out the current session is logging out: the API cleared the cookie too.
    onSuccess: (_void, s) =>
      s.current ? signedOut() : queryClient.invalidateQueries({ queryKey: queryKeys.sessions }),
  });

  return (
    <div className="space-y-section">
      <p className="text-[15px] text-muted">{t('devices.subtitle')}</p>
      <Card>
        {sessions.isPending ? (
          <Loading>
            <SkeletonText lines={4} />
          </Loading>
        ) : sessions.isError ? (
          <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
        ) : (
          <ul className="divide-y divide-border">
            {sessions.data.map((s) => (
              <DeviceRow
                key={s.id}
                session={s}
                busy={signOut.isPending && signOut.variables?.id === s.id}
                onSignOut={() => signOut.mutate(s)}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function DeviceRow({
  session,
  busy,
  onSignOut,
}: {
  session: Session;
  busy: boolean;
  onSignOut: () => void;
}) {
  const { t, i18n } = useTranslation();
  const me = useCurrentUser();
  const device = describeUserAgent(session.userAgent);
  const name = device ? t('devices.on', device) : t('devices.unknown');
  const when = relativeTime(session.lastSeenAt, i18n.language);
  const signedIn = formatDate(localDate(me.timezone, new Date(session.createdAt)), i18n.language);
  const mobile = device?.os === 'iOS' || device?.os === 'Android';

  return (
    <li className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[auto_1fr_auto]">
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-subtle text-ink">
        <Icon name={mobile ? 'user' : 'globe'} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium text-ink">
          {/* Plain text only: the user agent comes from the client. */}
          <span className="break-words">{name}</span>
          {session.current && <Badge tone="safe">{t('devices.thisDevice')}</Badge>}
        </p>
        <p className="text-label font-normal text-muted">
          {when ? t('devices.lastActive', { when }) : t('devices.activeNow')} ·{' '}
          {t('devices.signedIn', { date: signedIn })}
        </p>
      </div>
      <Button
        variant={session.current ? 'danger' : 'secondary'}
        loading={busy}
        onClick={onSignOut}
        className="col-start-2 justify-self-start sm:col-start-auto sm:justify-self-end"
      >
        {session.current ? t('devices.signOutThis') : t('devices.signOut')}
      </Button>
    </li>
  );
}
