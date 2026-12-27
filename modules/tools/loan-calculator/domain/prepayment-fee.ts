/**
 * 중도상환수수료 계산기
 * 대출 기간 중 조기 상환 시 발생하는 수수료 계산
 */

import { addYears } from 'date-fns';

/**
 * 중도상환수수료 계산 결과
 */
export interface PrepaymentFeeResult {
  prepaymentFee: number;
  /** 상환일부터 수수료가 없어지는 날까지 */
  remainingDays: number;
  /** 대출일부터 수수료가 없어지는 날까지 */
  totalDays: number;
  appliedFeeRate: number;
  isExempted: boolean;
}

/**
 * 날짜 간 일수 계산 (일(day) 단위)
 * @param startDate 시작 날짜
 * @param endDate 종료 날짜
 * @returns 일수 (정수)
 */
function calculateDaysDifference(startDate: Date, endDate: Date): number {
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  const timeDifference = endDate.getTime() - startDate.getTime();
  return Math.max(0, Math.floor(timeDifference / millisecondsPerDay));
}

/**
 * 중도상환수수료 계산
 *
 * 수수료는 대출일부터 3년까지만 붙으므로, 만기가 더 길면 3년째 되는 날을 만기로 보고 나눈다.
 * 은행 안내의 계산식은 `상환금액 × 수수료율 × 남은 일수 ÷ 대출기간(최대 3년)`이다(2026-12-27 확인).
 * https://kbthink.com/loan/borrow-guide/early-repayment-fee-reduction.html
 *
 * @param repaymentAmount 중도 상환할 금액
 * @param feeRate 수수료율 (%)
 * @param loanDate 대출일자
 * @param repaymentDate 실제 상환일자
 * @param maturityDate 계약 만기일자
 * @param exemptionYears 중도상환수수료 면제 기간 (년)
 * @returns 계산 결과
 */
export function calculatePrepaymentFee(
  repaymentAmount: number,
  feeRate: number,
  loanDate: Date,
  repaymentDate: Date,
  maturityDate: Date,
  exemptionYears: number = 3
): PrepaymentFeeResult {
  // 입력값 유효성 검사
  if (
    repaymentAmount <= 0 ||
    feeRate < 0 ||
    loanDate > repaymentDate ||
    repaymentDate > maturityDate
  ) {
    return {
      prepaymentFee: 0,
      remainingDays: 0,
      totalDays: 0,
      appliedFeeRate: 0,
      isExempted: false,
    };
  }

  // 수수료를 매기는 마지막 날: 면제가 시작되는 날(대출일 기준 +N년 달력 날짜)과 만기 중 빠른 날
  const exemptionEndDate = addYears(loanDate, exemptionYears);
  const feeEndDate =
    exemptionEndDate < maturityDate ? exemptionEndDate : maturityDate;
  const totalDays = calculateDaysDifference(loanDate, feeEndDate);
  const remainingDays = calculateDaysDifference(repaymentDate, feeEndDate);

  // 면제 기간 이후인 경우, 수수료 없음
  if (repaymentDate >= exemptionEndDate) {
    return {
      prepaymentFee: 0,
      remainingDays,
      totalDays,
      appliedFeeRate: 0,
      isExempted: true,
    };
  }

  // 일반 수수료 계산
  // 중도상환수수료 = 상환금액 × 수수료율 × (잔존일수 / 전체일수)
  let prepaymentFee = 0;

  if (totalDays > 0) {
    const feeRateDecimal = feeRate / 100;
    const ratio = remainingDays / totalDays;
    prepaymentFee = repaymentAmount * feeRateDecimal * ratio;
  }

  return {
    prepaymentFee: Math.round(prepaymentFee),
    remainingDays,
    totalDays,
    appliedFeeRate: feeRate,
    isExempted: false,
  };
}

/**
 * 날짜 문자열 파싱 (YYYY-MM-DD 형식)
 */
export function parseDate(dateString: string): Date | null {
  if (!dateString) return null;

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

/**
 * 날짜를 문자열로 포맷팅 (YYYY-MM-DD)
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
