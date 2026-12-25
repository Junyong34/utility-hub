import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/shared/ui/class-names';

/** 보조 정보를 접어 둔다. 자바스크립트 없이도 열린다. */
export function Disclosure({
  title,
  open,
  onOpenChange,
  className,
  children,
}: {
  title: string;
  /** 다시 그려도 펼친 상태를 지켜야 할 때만 넘긴다. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details
      open={open}
      onToggle={event => onOpenChange?.(event.currentTarget.open)}
      className={cn(
        'group/disclosure border-t border-hairline-soft',
        className
      )}
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-md py-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open/disclosure:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
