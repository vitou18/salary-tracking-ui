import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { CATEGORY_COLORS } from '@/styles/tokens';

export interface ColorSwatchesProps {
  label: string;
  /** A palette hex, lower case. */
  value: string;
  onChange: (hex: string) => void;
  error?: string;
  className?: string;
}

/**
 * The category colour picker from the Categories design: the API's twelve colours as round
 * swatches, the chosen one ringed. Native radios underneath, so arrow keys move the choice and
 * each swatch is announced by its colour name ("Red, 1 of 12").
 */
export function ColorSwatches({ label, value, onChange, error, className }: ColorSwatchesProps) {
  const { t } = useTranslation();
  const name = useId();
  const errorId = `${name}-error`;
  return (
    <fieldset className={cn('min-w-0', className)} aria-describedby={error ? errorId : undefined}>
      <legend className="mb-2 text-body font-medium text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {CATEGORY_COLORS.map((c) => (
          <label key={c.hex} className="relative grid size-11 cursor-pointer place-items-center">
            <input
              type="radio"
              name={name}
              value={c.hex}
              checked={value === c.hex}
              onChange={() => onChange(c.hex)}
              aria-label={t(`colors.${c.name}`)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              style={{ backgroundColor: c.hex }}
              className={cn(
                'size-9 rounded-full transition-shadow',
                'peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-2 peer-checked:ring-offset-surface',
                'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary',
              )}
            />
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-label font-normal text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
