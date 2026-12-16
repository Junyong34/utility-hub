import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/shared/ui/class-names';

export interface MoreInputsProps {
  /** 펼치지 않아도 지금 계산에 쓰는 값을 알려준다. */
  appliedValues: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

/** 답하지 않아도 계산할 수 있는 선택 입력 묶음. */
export function MoreInputs({
  appliedValues,
  open,
  onToggle,
  children,
}: MoreInputsProps) {
  const id = React.useId();
  const contentId = `${id}-content`;
  const valuesId = `${id}-values`;

  return (
    <div className="rounded-lg border border-hairline-soft bg-surface">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        aria-describedby={valuesId}
        onClick={onToggle}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        더 정확하게 계산하기 (선택)
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
            open && 'rotate-180'
          )}
        />
      </button>
      <p id={valuesId} className="px-4 pb-3 text-xs text-muted-foreground">
        지금 적용한 값: {appliedValues}
      </p>
      <div
        id={contentId}
        hidden={!open}
        className="space-y-5 border-t border-hairline-soft p-4"
      >
        {children}
      </div>
    </div>
  );
}
