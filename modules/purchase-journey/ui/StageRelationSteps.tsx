import { ChevronDown } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';
import type { JourneyStageId } from '../domain/journey.ts';
import type { StageRelation } from '../domain/stage-relations.ts';
import { StageRelationDetail } from './StageRelationDetail.tsx';

/** 좁은 화면의 관계도. 순서대로 위에서 아래로 쌓고 누른 항목 바로 아래에 설명을 편다. */
export function StageRelationSteps({
  relation,
  expandedId,
  onToggle,
  onStageSelect,
}: {
  relation: StageRelation;
  expandedId: string | null;
  onToggle: (id: string) => void;
  onStageSelect: (stageId: JourneyStageId) => void;
}) {
  const { before, core, after, sequence } = relation;

  return [before, [core], after].map((items, groupIndex) => (
    <section key={relation.groups[groupIndex]}>
      <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
        {relation.groups[groupIndex]}
      </h3>
      <ol>
        {items.map((item, index) => {
          const isCore = item.id === core.id;
          const isExpanded = item.id === expandedId;
          const isFirst = groupIndex === 0 && index === 0;
          const isLast = groupIndex === 2 && index === items.length - 1;
          return (
            <li key={item.id} className="relative pb-2.5 ps-6.5">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute start-1.75 w-0.5 bg-beige-deep',
                  isFirst ? 'top-8' : 'top-0',
                  isLast ? 'h-8' : 'bottom-0'
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'absolute start-0.75 top-7 size-2.5 rounded-full border-2',
                  isCore
                    ? 'border-primary-text bg-primary-text'
                    : 'border-slate bg-background'
                )}
              />
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => onToggle(item.id)}
                className={cn(
                  'flex min-h-16 w-full cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-start break-keep outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                  isCore
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-beige-deep bg-background text-foreground',
                  isExpanded && !isCore && 'border-primary-text bg-cream'
                )}
              >
                <span>
                  <span className="block text-[1.0625rem] leading-snug font-bold">
                    {item.name}
                  </span>
                  <span
                    className={cn(
                      'block text-sm leading-snug',
                      !isCore && 'text-muted-foreground'
                    )}
                  >
                    {'link' in item ? `${item.link} · ` : null}
                    {item.summary}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'size-5 shrink-0 transition-transform duration-150 motion-reduce:transition-none',
                    isExpanded && 'rotate-180'
                  )}
                />
              </button>
              {isExpanded ? (
                <div className="px-3.5 pt-3">
                  <StageRelationDetail
                    item={item}
                    onStageSelect={onStageSelect}
                  />
                </div>
              ) : null}
              {item.id === sequence?.fromId ? (
                <p className="pt-2.5 text-sm font-semibold text-primary-text">
                  {sequence.label}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  ));
}
