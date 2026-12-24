'use client';

import type { BreadcrumbLink } from '../../../../shared/contracts/navigation.ts';
import { Breadcrumb } from '../../../../shared/ui/breadcrumb.tsx';
import { cn } from '../../../../shared/ui/class-names.ts';
import { FloatingShareButton } from '@/shared/client/floating-share-button';
import { hasCalculatorToolbar } from '@/shared/domain/app-shell-routes';
import { ToolSwitcher } from './ToolSwitcher.tsx';

export interface ToolPageHeaderProps {
  currentToolId: string;
  breadcrumbItems: BreadcrumbLink[];
  className?: string;
  shareCopyLinkLabel?: string;
}

/**
 * 도구 페이지 상단 브레드크럼 + 도구 전환 셀렉트 바.
 * 본문 컨테이너 내부 최상단에 배치해 좌우 끝 라인이 본문과 정확히 일치하게 유지한다.
 */
export function ToolPageHeader({
  currentToolId,
  breadcrumbItems,
  className,
  shareCopyLinkLabel,
}: ToolPageHeaderProps) {
  const calculator = hasCalculatorToolbar('/tools/' + currentToolId);
  return (
    <header
      data-calculator-header={calculator || undefined}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-b border-hairline-soft pb-4',
        className
      )}
    >
      <Breadcrumb
        items={breadcrumbItems}
        className="min-w-0 flex-wrap wrap-anywhere text-xs sm:text-[13px]"
      />
      <div className="flex w-full min-w-0 items-center gap-2.5 sm:w-auto sm:justify-end">
        <span className="hidden text-xs font-medium text-muted-foreground md:inline">
          도구 전환
        </span>
        <ToolSwitcher
          currentToolId={currentToolId}
          size={calculator ? 'default' : 'sm'}
          className="w-full min-w-0 border-hairline-strong/80 bg-card text-sm shadow-subtle transition-colors hover:border-primary/45 sm:w-60"
        />
        {calculator && (
          <FloatingShareButton toolbar copyLinkLabel={shareCopyLinkLabel} />
        )}
      </div>
    </header>
  );
}
