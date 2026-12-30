import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/api/errors';
import { Button, Icon } from '@/components/ui';
import { cn } from '@/lib/cn';
import { ICON_ACCEPT, MAX_ICON_BYTES, iconSrc, uploadIcon } from './uploads';

/**
 * Pick an icon for a category, or take it off again.
 *
 * The upload goes to this app's own /uploads, which the Worker forwards to the file service with
 * the token added; what comes back is a filename, and that filename is the whole of what the API
 * is told (docs/api/categories.md §4). So this component's value is a string or null, never a URL.
 *
 * The size and type are checked here as well as in the Worker. Not as a security measure -- the
 * Worker is where that has to hold -- but so a 3 MB photo is refused instantly instead of after a
 * slow upload on a phone.
 */
export function IconField({
  value,
  color,
  disabled,
  onChange,
}: {
  value: string | null;
  /** Drawn when there is no icon, so the preview shows what the row will show. */
  color: string;
  disabled?: boolean;
  onChange: (icon: string | null) => void;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const src = iconSrc(value);

  async function choose(file: File | undefined) {
    if (!file) return;
    setProblem('');

    if (file.size > MAX_ICON_BYTES) return setProblem(t('categories.iconTooLarge'));
    if (!ICON_ACCEPT.split(',').includes(file.type))
      return setProblem(t('categories.iconWrongType'));

    setBusy(true);
    try {
      onChange(await uploadIcon(file));
    } catch (error) {
      // 503 is the Worker saying UPLOADS_TOKEN is not set for this site. Telling someone to "try
      // again" would be a lie -- nothing they do will fix it.
      setProblem(
        error instanceof ApiError && error.status === 503
          ? t('categories.iconNotConfigured')
          : error instanceof ApiError && error.status === 422
            ? error.message
            : t('categories.iconFailed'),
      );
    } finally {
      setBusy(false);
      // Cleared so choosing the same file twice fires change again, which it otherwise would not.
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div>
      <p className="mb-2 text-body font-medium text-ink">{t('categories.icon')}</p>

      <div className="flex items-center gap-4">
        {src ? (
          <img
            src={src}
            alt=""
            className="size-14 shrink-0 rounded-control bg-subtle object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            style={{ backgroundColor: color }}
            className={cn('grid size-14 shrink-0 place-items-center rounded-control text-white/70')}
          >
            <Icon name="image" size={24} />
          </span>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            loading={busy}
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            {busy
              ? t('categories.iconUploading')
              : value
                ? t('categories.iconReplace')
                : t('categories.iconChoose')}
          </Button>
          {value && (
            <Button
              variant="text"
              disabled={disabled || busy}
              onClick={() => {
                setProblem('');
                onChange(null);
              }}
            >
              {t('categories.iconRemove')}
            </Button>
          )}
        </div>
      </div>

      {/* Hidden rather than styled: a file input cannot be restyled, and the Button above is what
          the design asks for. It keeps its label so a screen reader still names the control. */}
      <input
        ref={input}
        type="file"
        accept={ICON_ACCEPT}
        className="sr-only"
        aria-label={t('categories.iconChoose')}
        onChange={(event) => void choose(event.target.files?.[0])}
      />

      <p className={cn('mt-2 text-body', problem ? 'text-danger' : 'text-muted')} role="status">
        {problem || t('categories.iconHint')}
      </p>
    </div>
  );
}
