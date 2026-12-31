import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';
import { JOURNEY_STAGES, type JourneyStageId } from '../domain/journey.ts';
import type { RelationCore, RelationItem } from '../domain/stage-relations.ts';

const PRIMARY_ACTION_CLASS =
  'inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary-action px-4 text-sm font-semibold whitespace-nowrap text-on-primary-action transition-colors outline-none hover:bg-primary-action-active focus-visible:ring-3 focus-visible:ring-ring/60 active:bg-primary-action-active';

const SECONDARY_ACTION_CLASS =
  'inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-beige-deep bg-canvas px-4 text-sm font-semibold whitespace-nowrap text-foreground transition-colors outline-none hover:border-primary/50 hover:bg-cream-soft focus-visible:ring-3 focus-visible:ring-ring/60';

/** 고른 항목의 설명, 이어지는 이유, 계산기와 다른 단계로 가는 버튼 */
export function StageRelationDetail({
  item,
  onStageSelect,
  layout = 'inline',
}: {
  item: RelationCore | RelationItem;
  onStageSelect: (stageId: JourneyStageId) => void;
  layout?: 'inline' | 'split';
}) {
  const relatedStage =
    'stageId' in item
      ? JOURNEY_STAGES.find(stage => stage.id === item.stageId)
      : undefined;
  const hasActions = item.tools.length > 0 || Boolean(relatedStage);

  const actions = hasActions ? (
    <div
      className={cn(
        'flex flex-wrap gap-2',
        layout === 'split' ? 'shrink-0 md:flex-col md:items-end' : 'mt-3'
      )}
    >
      {item.tools.map((tool, index) => (
        <Link
          key={tool.toolId}
          href={`/tools/${tool.toolId}`}
          prefetch={false}
          className={
            index === 0 ? PRIMARY_ACTION_CLASS : SECONDARY_ACTION_CLASS
          }
        >
          {tool.label}
          <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
        </Link>
      ))}
      {relatedStage ? (
        <button
          type="button"
          className={
            item.tools.length === 0
              ? PRIMARY_ACTION_CLASS
              : SECONDARY_ACTION_CLASS
          }
          onClick={() => onStageSelect(relatedStage.id)}
        >
          {relatedStage.name} 단계 보기
          <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
        </button>
      ) : null}
    </div>
  ) : null;

  if (layout === 'split') {
    return (
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6">
        <div className="min-w-0 space-y-1">
          <p className="text-sm leading-relaxed break-keep text-foreground">
            {item.description}
          </p>
          <p className="text-[0.8125rem] leading-relaxed break-keep text-muted-foreground">
            {item.reason}
          </p>
        </div>
        {actions}
      </div>
    );
  }

  return (
    <>
      <p className="text-sm leading-relaxed break-keep text-foreground">
        {item.description}
      </p>
      <p className="mt-1 text-[0.8125rem] leading-relaxed break-keep text-muted-foreground">
        {item.reason}
      </p>
      {actions}
    </>
  );
}
