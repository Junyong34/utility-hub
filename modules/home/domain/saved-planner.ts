import {
  buildDashboardSummary,
  formatCurrencyToKoreanUnits,
  formatDday,
  isPlannerStateEmpty,
  parsePlannerState,
} from '../../tools/move-in-planner/public.ts';

export interface SavedPlannerDigest {
  /** 잔금일 D-day. 잔금일을 입력하지 않았으면 null */
  balanceDday: string | null;
  /** 앞으로 필요한 현금 (잔금 필요 현금 + 아직 내지 않은 부대비용) */
  cashNeeded: string;
  /** 할 일 완료 수 / 전체 수 */
  todoProgress: string;
}

/**
 * 브라우저에 저장된 플래너 원문(JSON 문자열)을 홈 "이어서 하기" 카드용 요약으로 바꾼다.
 * 저장값이 없거나, 읽을 수 없거나, 아무것도 입력하지 않은 빈 플래너면 null이다.
 */
export function digestSavedPlanner(
  raw: string | null,
  today: string
): SavedPlannerDigest | null {
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  const result = parsePlannerState(parsed);
  if (!result.ok || isPlannerStateEmpty(result.state)) return null;

  const summary = buildDashboardSummary(result.state, today);

  return {
    balanceDday:
      summary.balanceDday === null ? null : formatDday(summary.balanceDday),
    cashNeeded: formatCurrencyToKoreanUnits(summary.totalCashNeeded),
    todoProgress: `${summary.checklist.doneCount}/${summary.checklist.totalCount}`,
  };
}
