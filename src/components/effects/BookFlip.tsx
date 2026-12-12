import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, List } from 'lucide-react';
import { cn } from '@/utils/cn';
import { EFFECTS_CONFIG, useEffectsLevel } from '@/lib/effects';

export interface BookPage {
  id: string;
  title: string;
  content: React.ReactNode;
}

export interface BookFlipProps {
  pages: BookPage[];
  initialPage?: number;
  onPageChange?: (index: number) => void;
  className?: string;
  label?: string;
}

/**
 * 3D ledger page-turn viewer for statements, receipts, and month-end wizard.
 * Includes keyboard navigation, swipe/button controls, and an accessible List View toggle.
 */
export function BookFlip({
  pages,
  initialPage = 0,
  onPageChange,
  className,
  label = 'Ledger pages',
}: BookFlipProps) {
  const [current, setCurrent] = useState(initialPage);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [listView, setListView] = useState(false);
  const { effectiveLevel } = useEffectsLevel();

  const total = pages.length;

  const goTo = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= total || nextIndex === current) return;
      setDirection(nextIndex > current ? 1 : -1);
      setCurrent(nextIndex);
      onPageChange?.(nextIndex);
    },
    [current, total, onPageChange],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(current - 1);
      }
    },
    [current, goTo],
  );

  if (total === 0) return null;

  const activePage = pages[current] ?? pages[0];
  const durationSec =
    effectiveLevel === 'full'
      ? EFFECTS_CONFIG.durations.bookFlipMs / 1000
      : effectiveLevel === 'lite'
        ? 0.22
        : 0;

  return (
    <section
      aria-label={label}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      className={cn('focus:outline-none', className)}
    >
      {/* Controls Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-text-muted">
            Page {current + 1} of {total}
          </span>
          {activePage && (
            <span className="text-sm font-semibold text-text">· {activePage.title}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setListView((v) => !v)}
            aria-pressed={listView}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-2"
          >
            <List className="h-3.5 w-3.5" />
            {listView ? 'Book view' : 'List view'}
          </button>
          {!listView && (
            <>
              <button
                type="button"
                onClick={() => goTo(current - 1)}
                disabled={current === 0}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-surface text-text hover:bg-surface-2 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                disabled={current >= total - 1}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-surface text-text hover:bg-surface-2 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {listView ? (
        <div className="space-y-4">
          {pages.map((page, idx) => (
            <div
              key={page.id}
              role="region"
              aria-label={page.title}
              className="rounded-lg border border-border bg-surface p-5 shadow-elev-1"
            >
              <div className="mb-2 text-xs font-medium text-text-muted">
                Page {idx + 1}: {page.title}
              </div>
              {page.content}
            </div>
          ))}
        </div>
      ) : (
        <div className="relative" style={{ perspective: '1400px' }}>
          <AnimatePresence mode="wait" initial={false}>
            {activePage && (
              <motion.div
                key={activePage.id}
                role="region"
                aria-label={activePage.title}
                style={{
                  transformOrigin: 'left center',
                  backfaceVisibility: 'hidden',
                }}
                initial={
                  effectiveLevel === 'full'
                    ? {
                        rotateY: direction > 0 ? 18 : -18,
                        opacity: 0,
                        scale: 0.98,
                      }
                    : effectiveLevel === 'lite'
                      ? { opacity: 0, x: direction * 12 }
                      : { opacity: 1 }
                }
                animate={{ rotateY: 0, opacity: 1, scale: 1, x: 0 }}
                exit={
                  effectiveLevel === 'full'
                    ? {
                        rotateY: direction > 0 ? -24 : 24,
                        opacity: 0,
                        scale: 0.98,
                      }
                    : effectiveLevel === 'lite'
                      ? { opacity: 0, x: -direction * 12 }
                      : { opacity: 1 }
                }
                transition={{
                  duration: durationSec,
                  ease: [...EFFECTS_CONFIG.easing.standard],
                }}
                drag={effectiveLevel !== 'off' ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.15}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) goTo(current + 1);
                  else if (info.offset.x > 60) goTo(current - 1);
                }}
                className="relative overflow-hidden rounded-lg border border-border bg-surface p-5 shadow-elev-2 sm:p-6"
              >
                {/* Subtle spine curl shadow on left */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/5 to-transparent dark:from-black/25"
                />
                <div className="relative">{activePage.content}</div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Page Dots */}
          <div className="mt-3 flex items-center justify-center gap-1.5">
            {pages.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                aria-label={`Go to ${p.title}`}
                aria-current={idx === current ? 'page' : undefined}
                onClick={() => goTo(idx)}
                className={cn(
                  'h-2 rounded-full transition-all',
                  idx === current ? 'w-6 bg-accent' : 'w-2 bg-border hover:bg-text-muted/50',
                )}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
