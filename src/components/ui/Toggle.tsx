import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Always required: it names the switch for screen readers even when hidden. */
  label: string;
  /** Draw only the switch; the label is still read out. */
  hideLabel?: boolean;
  description?: string;
  disabled?: boolean;
  className?: string;
}

/** On/off switch (role="switch"). With a visible label it is a settings row: text left, switch right. */
export function Toggle({
  checked,
  onChange,
  label,
  hideLabel,
  description,
  disabled,
  className,
}: ToggleProps) {
  const id = useId();
  const descId = `${id}-desc`;
  const control = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={hideLabel ? label : undefined}
      aria-describedby={description ? descId : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-accent' : 'bg-muted/40',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-block h-5 w-5 rounded-pill shadow transition-transform',
          // On the dark canvas the track is yellow, where a white knob would all but vanish.
          checked ? 'translate-x-6 bg-on-accent' : 'translate-x-1 bg-white',
        )}
      />
    </button>
  );

  if (hideLabel) return <span className={className}>{control}</span>;

  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <div className="min-w-0">
        <label htmlFor={id} className="text-body text-ink">
          {label}
        </label>
        {description && (
          <p id={descId} className="text-label font-normal text-muted">
            {description}
          </p>
        )}
      </div>
      {control}
    </div>
  );
}
