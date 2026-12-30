import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/api/errors';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, uploadedSrc, uploadImage } from '@/lib/uploads';

/**
 * Pick an image, or take it off again. Used for a category icon and for the profile picture.
 *
 * The upload goes to this app's own /uploads, which the Worker forwards to the file service with
 * the token added; what comes back is a filename, and that filename is the whole of what the API
 * is told. So this component's value is a string or null, **never a URL**.
 *
 * The size and type are checked here as well as in the Worker. Not as a security measure -- the
 * Worker is where that has to hold, since a person can skip anything the browser does -- but so a
 * 3 MB photo is refused instantly instead of after a slow upload on a phone.
 *
 * The failure messages are shared (`uploads.*`), because they say nothing about what the picture
 * is for; the labels are passed in, because they do.
 */
export interface ImageUploadLabels {
  /** Names the field, e.g. "Icon" or "Profile picture". */
  field: string;
  choose: string;
  replace: string;
  remove: string;
  uploading: string;
  /** Sits under the control, and is replaced by any problem. */
  hint: string;
}

export function ImageUploadField({
  value,
  onChange,
  disabled,
  labels,
  placeholder,
  round,
}: {
  value: string | null;
  onChange: (name: string | null) => void;
  disabled?: boolean;
  labels: ImageUploadLabels;
  /** Shown in place of the preview when there is no image yet. */
  placeholder: ReactNode;
  /** A profile picture is a circle; a category icon is a rounded square. */
  round?: boolean;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const src = uploadedSrc(value);

  async function choose(file: File | undefined) {
    if (!file) return;
    setProblem('');

    if (file.size > MAX_IMAGE_BYTES) return setProblem(t('uploads.tooLarge'));
    if (!IMAGE_ACCEPT.split(',').includes(file.type)) return setProblem(t('uploads.wrongType'));

    setBusy(true);
    try {
      onChange(await uploadImage(file));
    } catch (error) {
      // 503 is the Worker saying UPLOADS_TOKEN is not set for this site. Telling someone to "try
      // again" would be a lie -- nothing they do will fix it.
      setProblem(
        error instanceof ApiError && error.status === 503
          ? t('uploads.notConfigured')
          : error instanceof ApiError && error.status === 422
            ? error.message
            : t('uploads.failed'),
      );
    } finally {
      setBusy(false);
      // Cleared so choosing the same file twice fires change again, which it otherwise would not.
      if (input.current) input.current.value = '';
    }
  }

  const shape = round ? 'rounded-full' : 'rounded-control';

  return (
    <div>
      <p className="mb-2 text-body font-medium text-ink">{labels.field}</p>

      <div className="flex items-center gap-4">
        {src ? (
          <img src={src} alt="" className={cn('size-14 shrink-0 bg-subtle object-cover', shape)} />
        ) : (
          placeholder
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            loading={busy}
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            {busy ? labels.uploading : value ? labels.replace : labels.choose}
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
              {labels.remove}
            </Button>
          )}
        </div>
      </div>

      {/* Hidden rather than styled: a file input cannot be restyled, and the Button above is what
          the design asks for. It keeps its label so a screen reader still names the control. */}
      <input
        ref={input}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        aria-label={labels.choose}
        onChange={(event) => void choose(event.target.files?.[0])}
      />

      <p className={cn('mt-2 text-body', problem ? 'text-danger' : 'text-muted')} role="status">
        {problem || labels.hint}
      </p>
    </div>
  );
}
