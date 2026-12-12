import { cn } from '@/utils/cn';

export type StatusKind =
  | 'confirmed'
  | 'settled'
  | 'pending'
  | 'rejected'
  | 'disputed'
  | 'overdue'
  | 'draft';

const STATUS_STYLES: Record<StatusKind, { label: string; classes: string }> = {
  confirmed: {
    label: 'Confirmed',
    classes: 'bg-success/12 text-success border-success/25',
  },
  settled: {
    label: 'Settled',
    classes: 'bg-success/12 text-success border-success/25',
  },
  pending: {
    label: 'Pending',
    classes: 'bg-warning/15 text-warning border-warning/30',
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-danger/12 text-danger border-danger/25',
  },
  disputed: {
    label: 'Disputed',
    classes: 'bg-dispute/15 text-dispute border-dispute/30',
  },
  overdue: {
    label: 'Overdue',
    classes: 'bg-danger/12 text-danger border-danger/25',
  },
  draft: {
    label: 'Draft',
    classes: 'bg-surface-2 text-text-muted border-border',
  },
};

export interface StatusBadgeProps {
  status: StatusKind;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        style.classes,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {label ?? style.label}
    </span>
  );
}
