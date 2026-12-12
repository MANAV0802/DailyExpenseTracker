export interface FormatDateOptions {
  timezone?: string;
  relative?: boolean;
  includeTime?: boolean;
}

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/**
 * Format a date in the team's timezone (default Asia/Kolkata) with optional relative labels.
 */
export function formatDate(
  input: Date | string | number,
  options: FormatDateOptions = {},
): string {
  const { timezone = DEFAULT_TIMEZONE, relative = false, includeTime = false } = options;
  const date = input instanceof Date ? input : new Date(input);

  if (Number.isNaN(date.getTime())) {
    return 'Invalid date';
  }

  if (relative) {
    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.round(diffMs / 1000);
    const diffMin = Math.round(diffSec / 60);
    const diffHr = Math.round(diffMin / 60);
    const diffDay = Math.round(diffHr / 24);

    if (Math.abs(diffSec) < 45) return 'Just now';
    if (Math.abs(diffMin) < 60) {
      return diffMin > 0 ? `${diffMin}m ago` : `in ${Math.abs(diffMin)}m`;
    }
    if (Math.abs(diffHr) < 24) {
      return diffHr > 0 ? `${diffHr}h ago` : `in ${Math.abs(diffHr)}h`;
    }
    if (Math.abs(diffDay) === 1) {
      return diffDay > 0 ? 'Yesterday' : 'Tomorrow';
    }
    if (Math.abs(diffDay) < 7) {
      return diffDay > 0 ? `${diffDay}d ago` : `in ${Math.abs(diffDay)}d`;
    }
  }

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit', hour12: true } : {}),
  }).format(date);
}
