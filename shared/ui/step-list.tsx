import * as React from 'react';

import { cn } from '@/shared/ui/class-names';

export interface StepListItem {
  id: string;
  title: string;
  description?: React.ReactNode;
  meta?: React.ReactNode;
}

export interface StepListProps {
  steps: StepListItem[];
  className?: string;
}

/** 번호가 붙은 순서 목록 (예: 계약 전 → 대출·잔금 → 이사 전후) */
export function StepList({ steps, className }: StepListProps) {
  return (
    <ol data-slot="step-list" className={cn('flex flex-col', className)}>
      {steps.map((step, index) => (
        <li key={step.id} className="relative flex gap-4 pb-5 last:pb-0">
          {index < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute top-8 bottom-0 left-[15px] w-px bg-hairline"
            />
          ) : null}
          <span
            aria-hidden="true"
            className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-action text-sm font-semibold text-on-primary-action"
          >
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold">{step.title}</span>
              {step.meta ? (
                <span className="text-xs text-muted-foreground">
                  {step.meta}
                </span>
              ) : null}
            </div>
            {step.description ? (
              <div className="text-sm text-muted-foreground">
                {step.description}
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
