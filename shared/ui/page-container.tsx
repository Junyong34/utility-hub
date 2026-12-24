import type { ReactNode } from 'react';
import { cn } from '@/shared/ui/class-names';

export type PageContainerSize = 'workspace' | 'wide' | 'narrow';

export const PAGE_CONTAINER_SIZE_CLASS: Record<PageContainerSize, string> = {
  workspace: 'max-w-[100rem]',
  wide: 'max-w-[70rem]',
  narrow: 'max-w-3xl',
};

export const PAGE_CONTAINER_BASE_CLASS = 'mx-auto w-full px-4 sm:px-6';

export function pageContainerClassName(
  size: PageContainerSize = 'wide',
  className?: string
): string {
  return cn(
    PAGE_CONTAINER_BASE_CLASS,
    PAGE_CONTAINER_SIZE_CLASS[size],
    className
  );
}

interface PageContainerProps {
  children: ReactNode;
  size?: PageContainerSize;
  as?: 'div' | 'section' | 'header' | 'footer' | 'nav';
  className?: string;
}

export function PageContainer({
  children,
  size = 'wide',
  as: Component = 'div',
  className,
}: PageContainerProps) {
  return (
    <Component className={pageContainerClassName(size, className)}>
      {children}
    </Component>
  );
}
