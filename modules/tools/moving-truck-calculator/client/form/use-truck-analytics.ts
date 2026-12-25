import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { trackGaEvent, type GaEventName } from '@/shared/client/analytics';
import { selectViewedArea } from '../../ui/calculator/screen-targets.ts';
import type { EstimateState } from './use-estimate.ts';

/** 요약이나 표가 절반 넘게 보여야 본 것으로 친다. */
const VISIBLE_RATIO = 0.5;

const RESULT_SELECTOR = selectViewedArea('result');
const COMPARISON_SELECTOR = selectViewedArea('comparison');

/**
 * 직접 고친 목록의 결과를 실제로 봤는지 기록한다. 화면을 여는 동안 이벤트마다
 * 한 번만 보내고, 짐 이름·크기·수량은 싣지 않는다. 복원만 한 목록은 세지 않는다.
 */
export function useTruckAnalytics({
  rootRef,
  estimate: { status, result },
  covered,
}: {
  rootRef: RefObject<HTMLElement | null>;
  estimate: EstimateState;
  /** 창이 결과를 가리고 있다. */
  covered: boolean;
}) {
  const sentRef = useRef(new Set<GaEventName>());
  const editedRef = useRef(false);
  const reducedRef = useRef(false);

  const send = useCallback((name: GaEventName) => {
    if (!sentRef.current.has(name) && trackGaEvent(name))
      sentRef.current.add(name);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || covered || status !== 'done' || !result) return;
    const isIncomplete = result.plans.some(
      ({ recommendation }) =>
        recommendation.kind === 'none' && recommendation.reason === 'incomplete'
    );
    if (isIncomplete) return;

    const observer = new IntersectionObserver(
      entries => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          send(
            target.matches(COMPARISON_SELECTOR)
              ? 'moving_truck_compare_view'
              : 'moving_truck_result_view'
          );
        }
      },
      { threshold: VISIBLE_RATIO }
    );
    const observe = (selector: string) =>
      root
        .querySelectorAll(selector)
        .forEach(element => observer.observe(element));
    if (editedRef.current) observe(RESULT_SELECTOR);
    if (reducedRef.current) observe(COMPARISON_SELECTOR);
    return () => observer.disconnect();
  }, [rootRef, covered, status, result, send]);

  return {
    trackEdit: useCallback(() => {
      editedRef.current = true;
      send('moving_truck_input');
    }, [send]),
    trackReduce: useCallback(() => {
      reducedRef.current = true;
    }, []),
  };
}
