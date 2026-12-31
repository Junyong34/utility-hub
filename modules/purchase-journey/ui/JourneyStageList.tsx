import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';
import { JOURNEY_STAGES } from '../domain/journey.ts';

/** 그림의 열 비율(`domain/journey-map.ts`의 STAGE_WEIGHTS)과 같다. */
export const JOURNEY_COLUMNS_CLASS =
  'lg:grid-cols-[1fr_1fr_1.12fr_1.5fr_1fr_1fr]';

export interface JourneyStageListProps {
  selectedIndex: number;
}

/**
 * 단계별 질문·계산기·비용.
 * 넓은 화면은 여섯 단계를 모두, 좁은 화면은 고른 단계 하나를 보여준다.
 */
export function JourneyStageList({ selectedIndex }: JourneyStageListProps) {
  const selected = JOURNEY_STAGES[selectedIndex];
  const columnClass = (index: number) =>
    cn('min-w-0 lg:block lg:px-3', index !== selectedIndex && 'hidden');

  return (
    <div className="relative isolate">
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 -z-10 hidden lg:grid',
          JOURNEY_COLUMNS_CLASS
        )}
      >
        {JOURNEY_STAGES.map((stage, index) => (
          <span
            key={stage.id}
            className={cn(
              'rounded-b-xl bg-cream opacity-0 transition-opacity duration-150 motion-reduce:transition-none',
              index === selectedIndex && 'opacity-80'
            )}
          />
        ))}
      </div>

      <div className={cn('lg:grid', JOURNEY_COLUMNS_CLASS)}>
        {JOURNEY_STAGES.map((stage, index) => {
          const isSelected = index === selectedIndex;
          return (
            <section
              key={stage.id}
              id={stage.id}
              data-journey-column
              aria-labelledby={`journey-${stage.id}-title`}
              className={cn(
                columnClass(index),
                'scroll-mt-32 pt-5 lg:scroll-mt-40 lg:pt-4 lg:pb-4 short-desktop:pt-2'
              )}
            >
              <p className="text-sm font-semibold text-primary-text lg:hidden">
                {stage.moment}
              </p>
              <h3
                id={`journey-${stage.id}-title`}
                className="mt-1.5 text-2xl leading-tight font-bold tracking-tight break-keep text-foreground lg:mt-0 lg:min-h-[2.75em] lg:text-[1.0625rem] lg:leading-snug"
              >
                {stage.question.join(' ')}
              </h3>
              <p className="mt-2.5 leading-relaxed break-keep text-muted-foreground lg:hidden">
                {stage.description}
              </p>
              <ul className="mt-4 lg:mt-2">
                {stage.tools.map((tool, toolIndex) => {
                  const isPrimary = isSelected && toolIndex === 0;
                  return (
                    <li key={tool.toolId}>
                      <Link
                        href={`/tools/${tool.toolId}`}
                        prefetch={false}
                        className={cn(
                          'flex min-h-12 items-center justify-between gap-1.5 py-1.5 leading-snug font-semibold break-keep outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 lg:min-h-11 lg:text-[0.9375rem]',
                          isPrimary
                            ? 'rounded-lg bg-primary-action px-4 text-on-primary-action active:bg-primary-action-active lg:-mx-1 lg:px-2.5'
                            : 'border-b border-hairline-strong text-foreground hover:text-primary-text'
                        )}
                      >
                        <span>
                          {isPrimary ? (
                            <>
                              <span className="lg:hidden">
                                {tool.actionLabel}
                              </span>
                              <span className="hidden lg:inline">
                                {tool.label}
                              </span>
                            </>
                          ) : (
                            tool.label
                          )}
                          {tool.note ? (
                            <span
                              className={cn(
                                'block text-[0.8125rem] font-normal',
                                !isPrimary && 'text-muted-foreground'
                              )}
                            >
                              {tool.note}
                            </span>
                          ) : null}
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className={cn(
                            'size-4 shrink-0',
                            !isPrimary && 'text-muted-foreground'
                          )}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <p className="hidden border-y border-hairline-strong px-3 py-3.5 leading-relaxed break-keep text-muted-foreground lg:block">
        <strong className="me-2.5 font-bold text-primary-text">
          {selected.name}
        </strong>
        {selected.description}
      </p>

      <section
        aria-labelledby="journey-costs-title"
        className="mt-6 rounded-xl bg-cream px-4 py-4 lg:mt-0 lg:bg-transparent lg:px-0 lg:pt-5"
      >
        <h3
          id="journey-costs-title"
          className="text-[1.0625rem] font-bold text-foreground lg:px-3"
        >
          이때 나가는 돈
        </h3>
        <div className={cn('mt-1.5 lg:grid', JOURNEY_COLUMNS_CLASS)}>
          {JOURNEY_STAGES.map((stage, index) => (
            <div
              key={stage.id}
              data-journey-column
              className={columnClass(index)}
            >
              <h4 className="sr-only">{stage.name}</h4>
              {stage.costs.length ? (
                <ul>
                  {stage.costs.map(cost => (
                    <li
                      key={cost.label}
                      className={cn(
                        'py-1 text-[0.9375rem] leading-snug break-keep text-foreground',
                        cost.isMain ? 'font-bold' : 'font-medium'
                      )}
                    >
                      {cost.label}
                      {cost.note ? (
                        <span className="block text-[0.8125rem] font-normal text-muted-foreground">
                          {cost.note}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-1 text-[0.9375rem] text-muted-foreground">
                  아직 없어요
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
