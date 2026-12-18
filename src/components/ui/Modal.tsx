import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, Description } from '@headlessui/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Buttons pinned to the bottom (Save spending). */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** confirm: stays a small centred box on phones too (delete confirmations). */
  variant?: 'sheet' | 'confirm';
}

const WIDTH = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' } as const;

/**
 * Pop-up on Headless UI's Dialog: focus is trapped and returned, Esc and the backdrop close it,
 * the page behind is inert. As in the Add spending design, a `sheet` fills a phone screen with
 * a back button and the footer pinned to the bottom; from `sm` up it is a centred dialog.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  variant = 'sheet',
}: ModalProps) {
  const { t } = useTranslation();
  const sheet = variant === 'sheet';
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-black/40 transition-opacity duration-200 data-[closed]:opacity-0"
      />
      <div
        className={cn(
          'fixed inset-0 flex',
          sheet ? 'sm:items-center sm:justify-center sm:p-4' : 'items-center justify-center p-4',
        )}
      >
        <DialogPanel
          transition
          className={cn(
            'flex w-full flex-col overflow-hidden shadow-pop transition duration-200 data-[closed]:opacity-0',
            sheet
              ? 'h-full bg-page data-[closed]:translate-y-4 sm:h-auto sm:max-h-[90dvh] sm:rounded-card sm:bg-surface'
              : 'max-h-[90dvh] rounded-card bg-surface data-[closed]:scale-95',
            WIDTH[size],
          )}
        >
          <header className={cn('flex items-center gap-3 px-5 pb-2 pt-5', sheet && 'pt-6 sm:pt-5')}>
            {sheet && (
              <IconButton
                icon="back"
                label={t('common.back')}
                onClick={onClose}
                className="rounded-full sm:hidden"
              />
            )}
            <div className="min-w-0 flex-1">
              <DialogTitle
                className={cn('text-ink', sheet ? 'text-h1' : 'text-[18px] font-semibold')}
              >
                {title}
              </DialogTitle>
              {description && (
                <Description className="mt-1 text-body text-muted">{description}</Description>
              )}
            </div>
            <IconButton
              icon="close"
              variant="ghost"
              label={t('common.close')}
              onClick={onClose}
              className={cn('-mr-2 self-start', sheet && 'hidden sm:inline-flex')}
            />
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">{children}</div>
          {footer && (
            <footer className="flex flex-col-reverse gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:justify-end">
              {footer}
            </footer>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
