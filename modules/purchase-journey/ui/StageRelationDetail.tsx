import Link from 'next/link';

import { JOURNEY_STAGES, type JourneyStageId } from '../domain/journey.ts';
import type { RelationCore, RelationItem } from '../domain/stage-relations.ts';

const ACTION_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center rounded-sm font-semibold text-primary-text underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/60';

/** 고른 항목의 설명, 이어지는 이유, 계산기와 다른 단계로 가는 버튼 */
export function StageRelationDetail({
  item,
  onStageSelect,
}: {
  item: RelationCore | RelationItem;
  onStageSelect: (stageId: JourneyStageId) => void;
}) {
  const relatedStage =
    'stageId' in item
      ? JOURNEY_STAGES.find(stage => stage.id === item.stageId)
      : undefined;

  return (
    <>
      <p className="leading-relaxed break-keep text-foreground">
        {item.description}
      </p>
      <p className="mt-1 leading-relaxed break-keep text-muted-foreground">
        {item.reason}
      </p>
      <div className="mt-1 flex flex-wrap gap-x-5">
        {item.tools.map(tool => (
          <Link
            key={tool.toolId}
            href={`/tools/${tool.toolId}`}
            prefetch={false}
            className={ACTION_CLASS}
          >
            {tool.label}
          </Link>
        ))}
        {relatedStage ? (
          <button
            type="button"
            className={ACTION_CLASS}
            onClick={() => onStageSelect(relatedStage.id)}
          >
            {relatedStage.name} 단계 보기
          </button>
        ) : null}
      </div>
    </>
  );
}
