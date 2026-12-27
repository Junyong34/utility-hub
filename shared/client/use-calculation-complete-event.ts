import { useEffect, useRef, type RefObject } from 'react';
import { trackGaEvent } from './analytics';

export type CalculatorEntrySource = 'home-hero' | 'handoff' | 'direct';

/**
 * 이 화면에서 값을 직접 고친 뒤 결과가 나오면 계산 완료를 한 번 기록한다.
 * 저장된 값의 복원이나 다른 화면에서 넘어온 값만으로는 세지 않는다.
 */
export function useCalculationCompleteEvent({
  toolId,
  hasEdited,
  hasResult,
  entrySourceRef,
}: {
  toolId: string;
  hasEdited: boolean;
  hasResult: boolean;
  /** 없으면 직접 방문으로 기록한다. */
  entrySourceRef?: RefObject<CalculatorEntrySource>;
}) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (!hasEdited || !hasResult || sentRef.current) return;
    sentRef.current = trackGaEvent('tool_calculation_complete', {
      tool_id: toolId,
      entry_source: entrySourceRef?.current ?? 'direct',
    });
  }, [entrySourceRef, hasEdited, hasResult, toolId]);
}
