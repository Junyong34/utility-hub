import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** 보조 정보를 접어 둔다. 자바스크립트 없이도 열린다. */
export function Disclosure({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="group border-t border-hairline-soft">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-md py-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
