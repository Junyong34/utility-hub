import { isValid, parseISO } from 'date-fns';
import { HOLDING_TAX_POLICY as policy } from './policies.ts';

export interface HoldingTaxInput {
  assessmentDate: string;
  contractDate?: string;
  closingDate?: string;
  registrationDate?: string;
  property?: {
    price: number;
    homes: number;
    resident: boolean | null;
    residenceMonths: number;
    age: number;
    share: number;
    regulated: boolean | null;
    priorTax?: number;
  };
}

export type HoldingTaxResult =
  | { kind: 'invalid' | 'unsupported'; reason: string }
  | {
      kind: 'schedule';
      assessmentDate: string;
      deadlines: typeof policy.deadlines;
      payer: 'buyer' | 'seller' | 'unknown';
      reasons: string[];
    };

function validDate(date: string) {
  return /^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) && isValid(parseISO(date));
}

function validate(input: HoldingTaxInput) {
  const { contractDate, closingDate, registrationDate } = input;
  if (
    [contractDate, closingDate, registrationDate].some(
      date => date !== undefined && !validDate(date)
    )
  )
    return '매매계약일, 잔금일과 등기일을 확인하세요.';
  if (
    contractDate &&
    ((closingDate && closingDate < contractDate) ||
      (registrationDate && registrationDate < contractDate))
  )
    return '잔금일과 등기일은 매매계약일보다 빠를 수 없습니다.';
  if (!input.property) return;
  const {
    price,
    homes,
    resident,
    residenceMonths,
    age,
    share,
    regulated,
    priorTax,
  } = input.property;
  if (!Number.isSafeInteger(price) || price <= 0)
    return '공시가격을 1원 이상으로 입력하세요.';
  if (!Number.isSafeInteger(homes) || homes < 1)
    return '주택 수를 1 이상 정수로 입력하세요.';
  if (typeof resident !== 'boolean' || typeof regulated !== 'boolean')
    return '실거주와 조정대상지역 여부를 선택하세요.';
  if (!Number.isSafeInteger(age) || age < 0)
    return '만 나이를 0 이상 정수로 입력하세요.';
  if (
    !Number.isSafeInteger(residenceMonths) ||
    residenceMonths < 0 ||
    Math.floor(residenceMonths / 12) > age
  )
    return '거주 기간은 나이를 넘지 않도록 0개월부터 정수로 입력하세요.';
  if (!Number.isFinite(share) || share <= 0 || share > 100)
    return '지분을 0% 초과 100% 이하로 입력하세요.';
  if (
    priorTax !== undefined &&
    (!Number.isSafeInteger(priorTax) || priorTax < 0)
  )
    return '전년도 세액을 0원 이상으로 입력하세요.';
}

export function calculateHoldingTax(input: HoldingTaxInput): HoldingTaxResult {
  const { assessmentDate, closingDate, registrationDate } = input;
  if (!validDate(assessmentDate) || !assessmentDate.endsWith('-06-01'))
    return { kind: 'invalid', reason: '과세기준일은 해당 연도 6월 1일입니다.' };
  if (assessmentDate < policy.from || assessmentDate > policy.through)
    return {
      kind: 'unsupported',
      reason:
        '아직 지원하지 않는 기간입니다. 2027년 과세 일정만 확인할 수 있습니다.',
    };
  const error = validate(input);
  if (error) return { kind: 'invalid', reason: error };

  // 일반 매매에서 선등기가 없다면 잔금 지급일이 기준이다.
  let payer: 'buyer' | 'seller' | 'unknown' = 'unknown';
  if (
    (registrationDate && registrationDate <= assessmentDate) ||
    (closingDate && closingDate <= assessmentDate)
  )
    payer = 'buyer';
  else if (closingDate) payer = 'seller';

  const reasons = [
    '재산세는 2027년 1세대 1주택 특례세율과 공정시장가액비율을 확인해야 합니다. 지방교육세와 도시지역분도 계산하지 않습니다.',
    '종합부동산세는 2027년 공제액과 세율, 공정시장가액비율을 확인해야 합니다. 재산세 중복분과 고령자·장기보유 세액공제, 세부담 상한의 적용 기준이 확인되기 전에는 농어촌특별세도 계산하지 않습니다.',
  ];
  if (input.property?.priorTax === undefined)
    reasons.push(
      '전년도 세액을 입력하지 않아 세부담 상한 적용 여부도 확인할 수 없습니다.'
    );
  return {
    kind: 'schedule',
    assessmentDate,
    payer,
    deadlines: policy.deadlines,
    reasons,
  };
}
