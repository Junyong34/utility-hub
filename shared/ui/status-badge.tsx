import * as React from 'react';

import { cn } from '@/shared/ui/class-names';

export type StatusTone = 'ok' | 'warning' | 'missing' | 'neutral';

const TONE_CLASS: Record<StatusTone, string> = {
  ok: 'border-emerald-700/25 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200',
  warning:
    'border-amber-700/30 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
  missing: 'border-hairline-strong bg-muted text-foreground dark:bg-muted/60',
  neutral: 'border-hairline-soft bg-surface text-muted-foreground',
};

const TONE_DOT: Record<StatusTone, string> = {
  ok: 'bg-emerald-600',
  warning: 'bg-amber-600',
  missing: 'bg-stone',
  neutral: 'bg-muted-foreground',
};

export interface StatusBadgeProps {
  tone: StatusTone;
  /** 색만으로 상태를 구분하지 않도록 항상 텍스트 라벨을 받는다. */
  children: React.ReactNode;
  className?: string;
}

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return (
    <span
      data-slot="status-badge"
      data-tone={tone}
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        TONE_CLASS[tone],
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 rounded-full', TONE_DOT[tone])}
      />
      {children}
    </span>
  );
}
