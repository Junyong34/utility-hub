'use client';

import type { BreadcrumbLink } from '../../../../shared/contracts/navigation.ts';
import { Breadcrumb } from '../../../../shared/ui/breadcrumb.tsx';
import { cn } from '../../../../shared/ui/class-names.ts';
import { ToolSwitcher } from './ToolSwitcher.tsx';

export interface ToolPageHeaderProps {
  currentToolId: string;
  breadcrumbItems: BreadcrumbLink[];
  className?: string;
}

/**
 * 도구 페이지 상단 브레드크럼 + 도구 전환 셀렉트 바.
 * 본문 컨테이너 내부 최상단에 배치해 좌우 끝 라인이 본문과 정확히 일치하게 유지한다.
 */
export function ToolPageHeader({
  currentToolId,
  breadcrumbItems,
  className,
}: ToolPageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3 border-b border-hairline-soft pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4',
        className
      )}
    >
      <Breadcrumb
        items={breadcrumbItems}
        className="min-w-0 flex-wrap text-xs sm:text-[13px]"
      />
      <div className="flex shrink-0 items-center gap-2.5 sm:justify-end">
        <span className="hidden text-xs font-medium text-muted-foreground md:inline">
          도구 전환
        </span>
        <ToolSwitcher
          currentToolId={currentToolId}
          size="sm"
          className="w-full border-hairline-strong/80 bg-card text-sm shadow-subtle transition-colors hover:border-primary/45 sm:w-60"
        />
      </div>
    </header>
  );
}
