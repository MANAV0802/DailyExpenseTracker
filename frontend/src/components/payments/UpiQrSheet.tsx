import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ExternalLink, QrCode, X } from 'lucide-react';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { Button } from '@/components/ui/Button';
import { fromPaise, formatCurrency } from '@/lib/money';

interface UpiQrSheetProps {
  open: boolean;
  onClose: () => void;
  payeeName: string;
  payeeUpiId: string | null;
  amountPaise: number;
  note?: string;
  onMarkPaid: () => void;
}

export function UpiQrSheet({
  open,
  onClose,
  payeeName,
  payeeUpiId,
  amountPaise,
  note = 'Team Expense Settlement',
  onMarkPaid,
}: UpiQrSheetProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const upiLink = payeeUpiId
    ? `upi://pay?pa=${encodeURIComponent(payeeUpiId)}&pn=${encodeURIComponent(payeeName)}&am=${fromPaise(amountPaise).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`
    : null;

  useEffect(() => {
    if (!open || !upiLink) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(upiLink, { width: 220, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [open, upiLink]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UPI Payment QR"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} />
      <LiquidGlass strong className="relative z-10 w-full max-w-sm rounded-xl p-6 text-center">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm p-1 text-text-muted hover:bg-surface-2 hover:text-text"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-accent">
          <QrCode className="h-5 w-5" />
        </div>
        <h3 className="font-display text-base font-bold text-text">Pay {payeeName}</h3>
        <p className="mt-0.5 text-sm font-semibold tabular-nums text-accent">
          {formatCurrency(amountPaise)}
        </p>

        {upiLink && qrDataUrl ? (
          <div className="my-4 flex flex-col items-center gap-3">
            <img
              src={qrDataUrl}
              alt={`UPI QR code for ${payeeName}`}
              className="h-48 w-48 rounded-lg border border-border bg-white p-2"
            />
            <p className="text-xs text-text-muted">UPI ID: {payeeUpiId}</p>
            <a href={upiLink} className="w-full">
              <Button variant="secondary" className="w-full">
                <ExternalLink className="h-4 w-4" />
                Open UPI App
              </Button>
            </a>
          </div>
        ) : (
          <p className="my-4 rounded-md border border-border bg-surface p-3 text-xs text-text-muted">
            {payeeName} has not added a UPI ID yet. You can pay via Cash/Bank and record it below.
          </p>
        )}

        <p className="mb-4 text-[11px] text-text-muted">
          LedgerGlass only records externally completed payments and never moves money directly.
        </p>

        <Button
          variant="accent"
          className="w-full"
          onClick={() => {
            onClose();
            onMarkPaid();
          }}
        >
          I&apos;ve Paid — Record Payment
        </Button>
      </LiquidGlass>
    </div>
  );
}
