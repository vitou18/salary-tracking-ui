import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { initials } from '@/lib/initials';
import { uploadedSrc } from '@/lib/uploads';

/**
 * Your profile picture as a link to Settings › Profile, or your initials when there is none or
 * it fails to load. 44 px to tap, 36 px to see.
 */
export function ProfileAvatar({
  name,
  avatar,
  className,
}: {
  name: string;
  avatar: string | null;
  className?: string;
}) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState<string | null>(null);
  const src = uploadedSrc(avatar);

  return (
    <Link
      to="/settings/profile"
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-pill ${className ?? ''}`}
    >
      {src && failed !== src ? (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          onError={() => setFailed(src)}
          className="h-9 w-9 rounded-pill bg-subtle object-cover ring-2 ring-primary"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-pill bg-primary text-label font-semibold text-on-primary"
        >
          {initials(name)}
        </span>
      )}
      <span className="sr-only">{t('pages.settingsProfile')}</span>
    </Link>
  );
}
