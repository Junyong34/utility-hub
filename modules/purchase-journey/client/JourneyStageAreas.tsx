'use client';

import { JOURNEY_STAGES } from '../domain/journey.ts';
import { MAP_WIDTH, STAGE_COLUMNS } from '../domain/journey-map.ts';

export interface JourneyStageAreasProps {
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
}

/**
 * 그림 위에 겹치는 단계별 누르는 구역. 건물이 작아 단계 구역 전체를 누르게 한다.
 * 키보드와 화면 읽기 프로그램은 그림 아래의 단계 버튼을 쓴다.
 */
export function JourneyStageAreas({
  onSelect,
  onHover,
}: JourneyStageAreasProps) {
  return STAGE_COLUMNS.map((column, index) => (
    <div
      key={JOURNEY_STAGES[index].id}
      data-journey-area={JOURNEY_STAGES[index].id}
      onClick={() => onSelect(index)}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') onHover(index);
      }}
      onPointerLeave={() => onHover(null)}
      className="absolute inset-y-0 cursor-pointer touch-manipulation"
      style={{
        left: `${(column.x / MAP_WIDTH) * 100}%`,
        width: `${(column.width / MAP_WIDTH) * 100}%`,
      }}
    />
  ));
}
