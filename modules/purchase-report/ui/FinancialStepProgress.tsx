import { Check } from 'lucide-react';
import { cn } from '@/shared/ui/class-names';
import type { ReportStepId } from '../domain/step-completion.ts';

export type FinancialStepId = ReportStepId;

export interface FinancialStepItem {
  id: FinancialStepId;
  accessibleLabel: string;
  shortTitle: string;
  subtitle: string;
  completed: boolean;
}

export interface FinancialStepProgressProps {
  steps: readonly FinancialStepItem[];
  activeStep: FinancialStepId;
  onSelectStep: (step: FinancialStepId) => void;
}

export function FinancialStepProgress({
  steps,
  activeStep,
  onSelectStep,
}: FinancialStepProgressProps) {
  const activeItem =
    steps.find(step => step.id === activeStep) ?? steps[0] ?? null;
  const completedCount = steps.filter(step => step.completed).length;

  return (
    <div
      data-testid="financial-step-progress"
      className="space-y-4 border-b border-hairline-soft pt-4 pb-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-xs font-bold tracking-wide text-primary-text">
            STEP {activeStep} / {steps.length}
          </span>
          {activeItem ? (
            <span className="text-sm font-semibold text-foreground">
              {activeItem.shortTitle}
              <span className="ms-1.5 text-xs font-normal text-muted-foreground">
                · {activeItem.subtitle}
              </span>
            </span>
          ) : null}
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {completedCount}/{steps.length} 단계 입력됨
        </span>
      </div>

      <ol
        role="tablist"
        aria-label="재무 입력 단계 선택"
        className="grid grid-cols-5 gap-0"
      >
        {steps.map((step, index) => {
          const isActive = activeStep === step.id;
          const showCheck = !isActive && step.completed;
          const prevLineDone = index > 0 && step.id <= activeStep;
          const nextLineDone = index < steps.length - 1 && step.id < activeStep;

          return (
            <li key={step.id} className="relative min-w-0">
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute top-[18px] start-0 end-1/2 h-0.5 -translate-y-1/2',
                    prevLineDone ? 'bg-primary' : 'bg-hairline-soft'
                  )}
                />
              ) : null}
              {index < steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute top-[18px] start-1/2 end-0 h-0.5 -translate-y-1/2',
                    nextLineDone ? 'bg-primary' : 'bg-hairline-soft'
                  )}
                />
              ) : null}

              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? 'step' : undefined}
                aria-label={step.accessibleLabel}
                onClick={() => onSelectStep(step.id)}
                className="group relative z-10 flex w-full min-w-0 appearance-none flex-col items-center gap-2 rounded-lg border-0 bg-transparent px-1 py-0.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                    isActive
                      ? 'border-transparent bg-primary-action text-on-primary-action shadow-xs ring-4 ring-primary/15'
                      : showCheck
                        ? 'border-transparent bg-foreground text-canvas ring-4 ring-canvas'
                        : 'border-hairline-soft bg-canvas text-muted-foreground ring-4 ring-canvas group-hover:border-primary/50 group-hover:text-foreground'
                  )}
                >
                  {showCheck ? (
                    <Check aria-hidden="true" className="size-4 stroke-[2.5]" />
                  ) : (
                    step.id
                  )}
                </span>

                <span className="flex w-full min-w-0 flex-col items-center px-0.5 leading-tight">
                  <span
                    className={cn(
                      'block break-keep text-[11px] sm:text-xs',
                      isActive
                        ? 'font-bold text-foreground'
                        : showCheck
                          ? 'font-medium text-foreground/85'
                          : 'font-medium text-muted-foreground group-hover:text-foreground'
                    )}
                  >
                    {step.shortTitle}
                  </span>
                  <span
                    className={cn(
                      'mt-0.5 hidden text-[11px] sm:block',
                      isActive
                        ? 'font-medium text-primary-text'
                        : showCheck
                          ? 'text-muted-foreground'
                          : 'text-muted-foreground/80'
                    )}
                  >
                    {isActive
                      ? '작성 중'
                      : step.completed
                        ? '입력됨'
                        : step.subtitle}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
