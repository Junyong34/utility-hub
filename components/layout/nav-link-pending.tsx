'use client';

import { useLinkStatus } from 'next/link';
import { cn } from '@/shared/ui/class-names';

/**
 * 메뉴를 누른 뒤 새 화면을 기다리는 동안 보이는 표시. `<Link>` 안에서만 동작한다.
 * 미리 받아 둔 화면은 바로 열리므로, 깜빡이지 않도록 100ms 뒤에 나타난다.
 */
export function NavLinkPending({ className }: { className?: string }) {
  const { pending } = useLinkStatus();

  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute opacity-0',
        pending &&
          'opacity-100 transition-opacity delay-100 duration-150 motion-safe:animate-pulse',
        className
      )}
    />
  );
}
