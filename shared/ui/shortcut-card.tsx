import * as React from 'react';
import Link from 'next/link';
import { ChevronRightIcon } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';

export interface ShortcutCardProps {
  href: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  className?: string;
}

/** 홈·허브에서 다음 화면으로 이동하는 바로가기 카드 */
export function ShortcutCard({
  href,
  title,
  description,
  icon,
  className,
}: ShortcutCardProps) {
  return (
    <Link
      href={href}
      data-slot="shortcut-card"
      className={cn(
        'group flex min-h-16 items-center gap-4 rounded-lg border border-hairline-soft bg-card px-4 py-4 text-card-foreground shadow-subtle transition-colors hover:border-primary/40 hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        className
      )}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary-text [&>svg]:size-5"
        >
          {icon}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-base font-semibold leading-snug">{title}</span>
        {description ? (
          <span className="text-sm text-muted-foreground">{description}</span>
        ) : null}
      </span>
      <ChevronRightIcon
        aria-hidden="true"
        className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}
