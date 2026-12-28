import * as React from 'react';
import Link from 'next/link';

import { cn } from '@/shared/ui/class-names';

export interface StatTileProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  /** 지정하면 타일 전체가 해당 화면으로 이동하는 링크가 된다. */
  href?: string;
  emphasis?: boolean;
  className?: string;
}

/** 숫자 하나를 요약해 보여주는 타일 */
export function StatTile({
  label,
  value,
  hint,
  href,
  emphasis = false,
  className,
}: StatTileProps) {
  const body = (
    <>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span
        className={cn(
          'font-semibold tabular-nums leading-tight',
          emphasis ? 'text-2xl text-primary-text' : 'text-xl'
        )}
      >
        {value}
      </span>
      {hint ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </>
  );

  const classes = cn(
    'flex min-w-0 flex-col gap-1 rounded-lg border border-hairline-soft bg-card px-4 py-3 text-card-foreground',
    href &&
      'transition-colors hover:border-primary/40 hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
    className
  );

  if (href) {
    return (
      <Link href={href} data-slot="stat-tile" className={classes}>
        {body}
      </Link>
    );
  }

  return (
    <div data-slot="stat-tile" className={classes}>
      {body}
    </div>
  );
}
