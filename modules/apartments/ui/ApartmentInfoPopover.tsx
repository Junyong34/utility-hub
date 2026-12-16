import * as React from 'react';
import { Info, X } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/ui/popover';

export interface ApartmentInfoPopoverProps {
  triggerLabel: string;
  title: string;
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  triggerClassName?: string;
}

/**
 * 목록의 '자료 안내'와 상세의 '자료 출처'에서 공통으로 쓰는 팝오버.
 * 포털로 띄워 결과 목록 위치와 스크롤을 밀지 않고, 뷰포트 가장자리 12px 여백을 유지한다.
 */
export function ApartmentInfoPopover({
  triggerLabel,
  title,
  children,
  align = 'end',
  triggerClassName,
}: ApartmentInfoPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className={cn(
            'h-6 shrink-0 gap-1 px-1.5 text-xs font-medium text-foreground underline-offset-2 hover:bg-surface hover:underline',
            triggerClassName
          )}
        >
          <Info aria-hidden="true" className="size-3 text-primary" />
          {triggerLabel}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align={align}
        sideOffset={8}
        collisionPadding={12}
        className="z-50 w-[min(22rem,calc(100vw-24px))] overflow-hidden p-0 text-xs shadow-card"
      >
        <div className="flex items-center justify-between gap-2 border-b border-hairline-soft bg-surface px-3.5 py-2.5">
          <p className="truncate font-semibold text-foreground">{title}</p>
          <PopoverClose asChild>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="닫기"
              className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden="true" className="size-3.5" />
            </Button>
          </PopoverClose>
        </div>

        <div className="max-h-[min(20rem,calc(var(--radix-popover-content-available-height,22rem)-3rem))] space-y-2.5 overflow-y-auto px-3.5 py-3 leading-relaxed text-muted-foreground">
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
}
