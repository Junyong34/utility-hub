import type { CostItem } from './planner-types.ts';

/** 부대비용 빠른 추가 항목 */
export const COST_QUICK_ADD_LABELS: readonly string[] = [
  '취득세',
  '중개보수',
  '인지세',
  '법무사 수수료',
  '국민주택채권',
  '이사비용',
  '입주청소',
  '줄눈',
  '에어컨 이전설치',
  '인터넷 설치',
];

export interface CostSummary {
  totalCount: number;
  doneCount: number;
  /** 전체 예상액 */
  totalEstimated: number;
  /** 실제 지출 합계 (완료 여부와 무관하게 입력한 실제 금액) */
  totalActual: number;
  /** 아직 내지 않은 금액: 완료하지 않은 항목의 (실제 금액이 있으면 실제, 없으면 예상) 합계 */
  unpaidAmount: number;
  /** 완료한 항목 수 비율 (0~100 정수) */
  completionPercent: number;
}

function expectedAmount(item: CostItem): number {
  return item.actual > 0 ? item.actual : item.estimated;
}

export function summarizeCosts(costs: readonly CostItem[]): CostSummary {
  const totalCount = costs.length;
  const doneCount = costs.filter(item => item.done).length;

  return {
    totalCount,
    doneCount,
    totalEstimated: costs.reduce((sum, item) => sum + item.estimated, 0),
    totalActual: costs.reduce((sum, item) => sum + item.actual, 0),
    unpaidAmount: costs
      .filter(item => !item.done)
      .reduce((sum, item) => sum + expectedAmount(item), 0),
    completionPercent:
      totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100),
  };
}
