import { addDays, format, isValid, parseISO } from 'date-fns';

// 취득세 신고·납부 기한 (2026-12-11 국가법령정보센터 원문 확인)
// - 60일·등기 신청 접수일: 「지방세법」 제20조제1항·제4항(2026-07-01 시행)
//   https://www.law.go.kr/법령/지방세법/제20조
// - 취득일: 유상승계취득은 사실상의 잔금지급일, 그 전에 등기하면 등기일
//   「지방세법 시행령」 제20조제2항·제14항(2026-12-03 시행)
//   https://www.law.go.kr/법령/지방세법시행령/제20조
// - 초일 불산입: 「지방세기본법」 제23조(2026-10-02 시행) → 「민법」 제157조
//   https://www.law.go.kr/법령/지방세기본법/제23조
//   https://www.law.go.kr/법령/민법/제157조
// - 토·일요일, 공휴일·대체공휴일, 노동절이면 다음 날: 「지방세기본법」 제24조제1항
//   https://www.law.go.kr/법령/지방세기본법/제24조
const FILING_PERIOD_DAYS = 60;

export const LAND_PERMIT_TAX_DEADLINE_NOTICE =
  '토지거래허가 전에 대금을 완납했다면 허가일·지정 해제일·축소일 등 해당 사유가 발생한 날부터 60일 이내에 신고·납부해야 해요. 해당 날짜와 등기 신청 전 신고·납부 여부를 관할 시·군·구 세무부서에 확인하세요.';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const HOLIDAY_NOTICE =
  '60일째가 토·일요일, 공휴일, 노동절이면 다음 날까지로 늘어나지만 이 날짜에는 반영하지 않았어요.';

export type AcquisitionTaxDeadlineRule =
  | 'sixty-days-from-acquisition'
  | 'registration-filing';

export interface AcquisitionTaxDeadlineInput {
  /** 취득일(YYYY-MM-DD). 매매는 보통 잔금일 */
  acquisitionDate: string;
  /** 소유권 이전등기 신청 접수일(YYYY-MM-DD). 모르면 생략 */
  registrationDate?: string;
}

export interface AcquisitionTaxDeadline {
  /** 신고·납부 기한(YYYY-MM-DD). 휴일 연장은 반영하지 않는다. */
  dueDate: string;
  rule: AcquisitionTaxDeadlineRule;
  /** 화면에 그대로 보여줄 안내문 */
  notice: string;
}

function assertDate(value: string, field: string): void {
  if (!DATE_PATTERN.test(value) || !isValid(parseISO(value))) {
    throw new RangeError(`${field}은(는) YYYY-MM-DD 형식의 날짜여야 합니다.`);
  }
}

/**
 * 매매로 취득한 주택의 취득세 신고·납부 기한을 구한다.
 * 상속·증여와 토지거래허가 전에 대금을 완납한 경우는 기산일이 달라 다루지 않는다.
 *
 * @throws {RangeError} 날짜가 YYYY-MM-DD 형식의 실제 날짜가 아닐 때
 */
export function getAcquisitionTaxDeadline({
  acquisitionDate,
  registrationDate,
}: AcquisitionTaxDeadlineInput): AcquisitionTaxDeadline {
  assertDate(acquisitionDate, 'acquisitionDate');
  const sixtiethDay = format(
    addDays(parseISO(acquisitionDate), FILING_PERIOD_DAYS),
    'yyyy-MM-dd'
  );

  if (registrationDate === undefined) {
    return {
      dueDate: sixtiethDay,
      rule: 'sixty-days-from-acquisition',
      notice: `취득일(보통 잔금일)부터 60일 이내에 신고·납부해야 해요. 그 전에 등기를 신청하면 접수일까지 내야 해요. ${HOLIDAY_NOTICE}`,
    };
  }

  assertDate(registrationDate, 'registrationDate');

  if (registrationDate <= sixtiethDay) {
    return {
      dueDate: registrationDate,
      rule: 'registration-filing',
      notice: '등기를 신청하는 날까지 취득세를 신고·납부해야 해요.',
    };
  }

  return {
    dueDate: sixtiethDay,
    rule: 'sixty-days-from-acquisition',
    notice: `등기 예정일이 더 늦어도 취득일(보통 잔금일)부터 60일 이내에 신고·납부해야 해요. ${HOLIDAY_NOTICE}`,
  };
}
