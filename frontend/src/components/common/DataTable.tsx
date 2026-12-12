import React from 'react';
import { Surface } from '@/components/glass/Surface';
import { cn } from '@/utils/cn';

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  cell: (row: T) => React.ReactNode;
  hideOnMobileCard?: boolean;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataColumn<T>[];
  keyExtractor: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
  className?: string;
}

/**
 * Responsive data display: solid Surface table on >= 768px, stacked cards on mobile (< 768px).
 */
export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  onRowClick,
  emptyState,
  className,
}: DataTableProps<T>) {
  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className={cn('w-full', className)}>
      {/* Desktop / Tablet Table (solid surface per Rule 4.1.2) */}
      <Surface padding="none" className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2/70">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      'px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-muted',
                      col.align === 'right' && 'text-right',
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((row) => (
                <tr
                  key={keyExtractor(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-surface-2/60',
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 py-3.5 text-text',
                        col.align === 'right' && 'text-right',
                      )}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>

      {/* Mobile Cards (< 768px) */}
      <div className="space-y-3 md:hidden">
        {data.map((row) => (
          <Surface
            key={keyExtractor(row)}
            padding="sm"
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn(
              'space-y-2',
              onRowClick && 'cursor-pointer active:scale-[0.99]',
            )}
          >
            {columns
              .filter((c) => !c.hideOnMobileCard)
              .map((col) => (
                <div key={col.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-xs font-medium text-text-muted">{col.header}</span>
                  <div className={cn('min-w-0 text-right', col.align === 'left' && 'text-left')}>
                    {col.cell(row)}
                  </div>
                </div>
              ))}
          </Surface>
        ))}
      </div>
    </div>
  );
}
