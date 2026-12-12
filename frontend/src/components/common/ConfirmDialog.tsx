import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { Button } from '@/components/ui/Button';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
}

/**
 * Responsive confirmation: draggable Vaul bottom sheet on mobile, Liquid Glass modal on desktop.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const isMobile = useMediaQuery('(max-width: 767px)');

  if (isMobile) {
    return (
      <Drawer.Root open={open} onOpenChange={onOpenChange}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 outline-none">
            <LiquidGlass strong className="rounded-b-none rounded-t-xl p-5 pb-safe">
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" />
              <Drawer.Title className="text-lg font-semibold text-text">{title}</Drawer.Title>
              <Drawer.Description className="mt-1.5 text-sm text-text-muted">
                {description}
              </Drawer.Description>
              <div className="mt-5 flex flex-col gap-2">
                <Button
                  variant={destructive ? 'danger' : 'primary'}
                  onClick={onConfirm}
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? 'Working...' : confirmLabel}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                  className="w-full"
                >
                  {cancelLabel}
                </Button>
              </div>
            </LiquidGlass>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-sm"
        onClick={() => !loading && onOpenChange(false)}
      />
      <LiquidGlass strong className="relative z-10 w-full max-w-md rounded-xl p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id="confirm-dialog-title" className="text-lg font-semibold text-text">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={() => !loading && onOpenChange(false)}
            className="rounded-sm p-1 text-text-muted hover:bg-surface-2 hover:text-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-text-muted">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Working...' : confirmLabel}
          </Button>
        </div>
      </LiquidGlass>
    </div>
  );
}
