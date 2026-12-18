import { resolveExpectedInflow, type InflowTiming } from './expected-inflow.ts';

export type { InflowTiming };

export type PreCalcNoticeId =
  | 'collateral-and-rate'
  | 'policy-scope'
  | 'inflow-timing'
  | 'estimated-costs';

export interface PreCalcNoticeInput {
  collateralConfirmed: boolean;
  loanRateConfirmed: boolean;
  canJudgeMortgageLimit: boolean;
  expectedInflowWon: number;
  inflowTiming: InflowTiming;
  balanceDate?: string;
  expectedInflowDate?: string;
  managementFeeSource: 'bill' | 'complex-reference' | 'estimated' | 'none';
  moveInCostsEstimated: boolean;
}

export interface PreCalcNotice {
  id: PreCalcNoticeId;
  title: string;
  message: string;
  actionLabel: string;
}

export function buildPreCalcNotices(
  input: PreCalcNoticeInput
): PreCalcNotice[] {
  const notices: PreCalcNotice[] = [];

  if (!input.collateralConfirmed || !input.loanRateConfirmed) {
    notices.push({
      id: 'collateral-and-rate',
      title: '담보평가액과 금리 미확정',
      message:
        '은행의 담보평가액과 적용 금리에 따라 한도와 월 납입액이 달라질 수 있어요.',
      actionLabel: '담보가·금리 확인하기',
    });
  }

  if (!input.canJudgeMortgageLimit) {
    notices.push({
      id: 'policy-scope',
      title: '정책 적용 기준 확인 필요',
      message:
        '신청 예정일에 적용할 대출 기준을 확인 중이에요. 입력한 대출액으로 월 상환액을 먼저 볼 수 있어요.',
      actionLabel: '신청 예정일·조건 보기',
    });
  }

  const inflowResolution = resolveExpectedInflow({
    expectedInflowWon: input.expectedInflowWon,
    inflowTiming: input.inflowTiming,
    balanceDate: input.balanceDate,
    expectedInflowDate: input.expectedInflowDate,
  });

  if (inflowResolution.noticeTitle && inflowResolution.noticeMessage) {
    notices.push({
      id: 'inflow-timing',
      title: inflowResolution.noticeTitle,
      message: inflowResolution.noticeMessage,
      actionLabel: '자금 일정 수정하기',
    });
  }

  if (input.managementFeeSource !== 'bill' || input.moveInCostsEstimated) {
    notices.push({
      id: 'estimated-costs',
      title: '관리비·입주 비용 추정치 포함',
      message: '계절별 사용량과 공사 견적에 따라 실제 비용이 달라질 수 있어요.',
      actionLabel: '고지서·견적 직접 수정하기',
    });
  }

  return notices;
}
