'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

/** 같은 페이지의 제목으로 이동한다. Next.js 링크는 스크롤만 하므로 초점도 옮긴다. */
export function JumpLink({
  targetId,
  className,
  children,
}: {
  /** `tabIndex={-1}`이 있는 요소의 id. */
  targetId: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={`#${targetId}`}
      className={className}
      onClick={() =>
        document.getElementById(targetId)?.focus({ preventScroll: true })
      }
    >
      {children}
    </Link>
  );
}
