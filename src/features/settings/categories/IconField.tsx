import { useTranslation } from 'react-i18next';
import { ImageUploadField } from '@/components/ImageUploadField';
import { Icon } from '@/components/ui';

/**
 * Pick an icon for a category, or take it off again.
 *
 * The upload itself, and every failure message, live in `ImageUploadField`, which the profile
 * picture uses too. What is category-specific is here: the wording, and a placeholder drawn in the
 * category's own colour so the preview shows what the row will show.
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

  return (
    <ImageUploadField
      value={value}
      onChange={onChange}
      disabled={disabled}
      labels={{
        field: t('categories.icon'),
        choose: t('categories.iconChoose'),
        replace: t('categories.iconReplace'),
        remove: t('categories.iconRemove'),
        uploading: t('categories.iconUploading'),
        hint: t('categories.iconHint'),
      }}
      placeholder={
        <span
          aria-hidden="true"
          style={{ backgroundColor: color }}
          className="grid size-14 shrink-0 place-items-center rounded-control text-white/70"
        >
          <Icon name="image" size={24} />
        </span>
      }
    />
  );
}
