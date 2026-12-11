'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';

interface FieldHelpPopoverProps {
  label: string;
  content: string;
}

/**
 * 터치·클릭·키보드로 여닫는 필드 도움말 팝오버 (아이콘 없이 텍스트 트리거 사용)
 */
export function FieldHelpPopover({ label, content }: FieldHelpPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label} 도움말`}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-surface text-[11px] font-semibold leading-none text-muted-foreground transition-colors duration-150 hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          ?
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 p-3 text-xs leading-relaxed text-foreground shadow-card"
      >
        <p className="whitespace-pre-line">{content}</p>
      </PopoverContent>
    </Popover>
  );
}
