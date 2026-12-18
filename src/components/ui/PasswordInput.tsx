import { forwardRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './Button';
import { Input, type InputProps } from './Input';

/** Password field with the design's eye button to show what was typed. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'suffix'>>(
  function PasswordInput(props, ref) {
    const { t } = useTranslation();
    const [shown, setShown] = useState(false);
    return (
      <Input
        ref={ref}
        {...props}
        type={shown ? 'text' : 'password'}
        spellCheck={false}
        autoCapitalize="none"
        suffix={
          <IconButton
            variant="ghost"
            icon={shown ? 'eye-off' : 'eye'}
            label={shown ? t('auth.hidePassword') : t('auth.showPassword')}
            aria-pressed={shown}
            onClick={() => setShown((s) => !s)}
          />
        }
      />
    );
  },
);
