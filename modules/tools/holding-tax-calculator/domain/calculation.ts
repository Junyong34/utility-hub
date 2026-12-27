import { isValid, parseISO } from 'date-fns';
import { calculateProgressiveTax } from '../../../../shared/domain/progressive-tax.ts';
import {
  HOLDING_TAX_POLICY as policy,
  HOLDING_TAX_SCHEDULE_2027 as schedule,
  PROPERTY_BRACKETS,
  SINGLE_BRACKETS,
  GENERAL_BRACKETS,
  THREE_PLUS_BRACKETS,
} from './policies.ts';

export interface HoldingTaxUnit {
  price: number;
  share: number;
  urban: boolean | null;
  previousPrice?: number;
}
export interface HoldingTaxProperty {
  units: readonly HoldingTaxUnit[];
  singleHousehold: boolean | null;
  age: number;
  holdingYears: number;
  /** 올해 보유 주택을 전년에도 보유한 것으로 재계산한 총세액 상당액. */
  priorTax?: number;
}
export interface HoldingTaxInput {
  assessmentDate: string;
  contractDate?: string;
  closingDate?: string;
  registrationDate?: string;
  property?: HoldingTaxProperty;
}
type Payer = 'buyer' | 'seller' | 'unknown';
type Failure = { kind: 'invalid' | 'unsupported'; reason: string };
export type HoldingTaxResult =
  | Failure
  | {
      kind: 'schedule';
      assessmentDate: string;
      payer: Payer;
      deadlines: typeof schedule.deadlines;
      reasons: string[];
    }
  | {
      kind: 'calculated';
      assessmentDate: string;
      payer: Payer;
      deadlines: typeof policy.deadlines;
      propertyBase: number;
      propertyTax: number;
      urbanTax: number;
      educationTax: number;
      comprehensiveBase: number;
      doubleTaxCredit: number;
      seniorCredit: number;
      holdingCredit: number;
      capCredit: number;
      comprehensiveTax: number;
      ruralTax: number;
      total: number;
      payments: [number, number, number];
      warnings: string[];
    };

function validDate(date: string) {
  return /^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) && isValid(parseISO(date));
}
function invalid(reason: string): Failure {
  return { kind: 'invalid', reason };
}
function nonnegative(value: number) {
  return Number.isSafeInteger(value) && value >= 0;
}
function validate({
  units,
  singleHousehold,
  age,
  holdingYears,
  priorTax,
}: HoldingTaxProperty): Failure | undefined {
  if (typeof singleHousehold !== 'boolean')
    return invalid('1세대 1주택 여부를 선택하세요.');
  if (!Array.isArray(units) || !units.length)
    return invalid('주택을 한 채 이상 입력하세요.');
  if (singleHousehold && units.length !== 1)
    return invalid('1세대 1주택은 주택 한 채만 입력하세요.');
  if (
    singleHousehold &&
    (!nonnegative(age) || !nonnegative(holdingYears) || holdingYears > age)
  )
    return invalid(
      '만 나이와 보유 기간을 확인하세요. 보유 기간은 나이보다 길 수 없습니다.'
    );
  if (priorTax !== undefined && !nonnegative(priorTax))
    return invalid('직전 연도 총세액 상당액을 0원 이상으로 입력하세요.');
  let sum = 0;
  for (const unit of units) {
    if (
      !unit ||
      !nonnegative(unit.price) ||
      unit.price === 0 ||
      !Number.isSafeInteger((sum += unit.price))
    )
      return invalid(
        '공시가격을 1원 이상으로 입력하고 합계가 너무 크지 않은지 확인하세요.'
      );
    if (
      unit.previousPrice !== undefined &&
      (!nonnegative(unit.previousPrice) || unit.previousPrice === 0)
    )
      return invalid('전년도 공시가격은 1원 이상으로 입력하거나 비워 두세요.');
    if (typeof unit.urban !== 'boolean')
      return invalid('각 주택의 도시지역분 부과 여부를 선택하세요.');
    if (!Number.isFinite(unit.share) || unit.share <= 0 || unit.share > 100)
      return invalid('지분은 0% 초과 100% 이하로 입력하세요.');
    if (unit.share !== 100)
      return {
        kind: 'unsupported',
        reason:
          '공동명의 주택은 지원하지 않습니다. 소유 지분이 100%인 단독명의 주택만 계산합니다.',
      };
  }
}

// 정수 원 단위 절사. 두 세액의 곱은 안전 정수 범위를 넘을 수 있다.
function fraction(amount: number, numerator: number, denominator = 100) {
  return Number((BigInt(amount) * BigInt(numerator)) / BigInt(denominator));
}

function localTaxes(
  { units, singleHousehold }: HoldingTaxProperty,
  warnings: string[]
) {
  const price = units.reduce((sum, u) => sum + u.price, 0);
  const ratio = singleHousehold
    ? policy.singleRatios.find(t => price <= t.through)!.percent
    : policy.propertyRate;
  const brackets =
    singleHousehold && price <= policy.singleRateLimit
      ? SINGLE_BRACKETS
      : PROPERTY_BRACKETS;
  let propertyBase = 0,
    propertyTax = 0,
    urbanTax = 0,
    educationTax = 0;
  let mayBillOnce = false;
  for (const unit of units) {
    const raw = fraction(unit.price, ratio);
    const base =
      unit.previousPrice === undefined
        ? raw
        : Math.min(
            raw,
            fraction(unit.previousPrice, ratio) +
              fraction(raw, policy.baseGrowth)
          );
    const tax = Math.floor(calculateProgressiveTax(base, brackets));
    const urban = unit.urban
      ? fraction(base, policy.urbanPerTenThousand, 10000)
      : 0;
    propertyBase += base;
    propertyTax += tax;
    urbanTax += urban;
    educationTax += fraction(tax, policy.educationRate);
    if (tax + urban <= policy.localSingleBillLimit) mayBillOnce = true;
  }
  if (units.some(unit => unit.previousPrice === undefined))
    warnings.push(
      '전년도 공시가격이 없는 주택은 재산세 과세표준 상한 적용 전 추정액입니다.'
    );
  if (mayBillOnce)
    warnings.push(
      '7월과 9월에 나누어 표시했습니다. 재산세가 20만 원 이하인 주택은 조례에 따라 7월에 한꺼번에 낼 수 있습니다.'
    );
  warnings.push(
    '2024년 전에 재산세가 과세된 주택의 종전 세부담 상한과 지역자원시설세, 조례별 세율 조정은 반영하지 않았습니다.'
  );
  return { price, ratio, propertyBase, propertyTax, urbanTax, educationTax };
}

function nationalTaxes(
  property: HoldingTaxProperty,
  local: ReturnType<typeof localTaxes>,
  warnings: string[]
) {
  const { singleHousehold, units, age, holdingYears, priorTax } = property;
  const { price, ratio, propertyTax } = local;
  const deduction = singleHousehold
    ? policy.singleDeduction
    : policy.generalDeduction;
  const comprehensiveBase = fraction(
    Math.max(0, price - deduction),
    policy.comprehensiveRate
  );
  const gross = Math.floor(
    calculateProgressiveTax(
      comprehensiveBase,
      units.length >= 3 ? THREE_PLUS_BRACKETS : GENERAL_BRACKETS
    )
  );

  // 종합부동산세법 시행규칙 별지 제35호서식 ⑦~⑩. 분자는 단일 0.4%,
  // 분모는 과표상한 적용 전의 합산 공시가격에 표준 누진세율을 적용한다.
  const overlap = fraction(
    comprehensiveBase,
    ratio * policy.overlapPerThousand,
    100_000
  );
  const standard = Math.floor(
    calculateProgressiveTax(fraction(price, ratio), PROPERTY_BRACKETS)
  );
  const doubleTaxCredit = standard
    ? Math.min(gross, fraction(propertyTax, overlap, standard))
    : 0;
  const net = gross - doubleTaxCredit;
  const seniorRate = singleHousehold
    ? (policy.senior.find(([min]) => age >= min)?.[1] ?? 0)
    : 0;
  const holdingRate = singleHousehold
    ? (policy.holding.find(([min]) => holdingYears >= min)?.[1] ?? 0)
    : 0;
  const seniorCredit = fraction(net, seniorRate);
  const holdingCredit = fraction(
    net,
    Math.min(holdingRate, policy.creditLimit - seniorRate)
  );
  const beforeCap = net - seniorCredit - holdingCredit;
  const capCredit =
    priorTax === undefined
      ? 0
      : Math.min(
          beforeCap,
          Math.max(
            0,
            propertyTax + beforeCap - fraction(priorTax, policy.capRate)
          )
        );
  if (priorTax === undefined && beforeCap > 0)
    warnings.push(
      '직전 연도 총세액 상당액이 없어 종합부동산세 세부담 상한 적용 전 추정액입니다.'
    );
  const comprehensiveTax = beforeCap - capCredit;
  const ruralTax = fraction(comprehensiveTax, policy.ruralRate);
  return {
    comprehensiveBase,
    doubleTaxCredit,
    seniorCredit,
    holdingCredit,
    capCredit,
    comprehensiveTax,
    ruralTax,
  };
}

export function calculateHoldingTax(input: HoldingTaxInput): HoldingTaxResult {
  const {
    assessmentDate,
    contractDate,
    closingDate,
    registrationDate,
    property,
  } = input;
  if (!validDate(assessmentDate) || !assessmentDate.endsWith('-06-01'))
    return invalid('과세기준일은 해당 연도 6월 1일입니다.');
  if (
    assessmentDate !== policy.assessmentDate &&
    assessmentDate !== schedule.assessmentDate
  )
    return {
      kind: 'unsupported',
      reason:
        '아직 지원하지 않는 기간입니다. 2026년 세액과 2027년 일정만 확인할 수 있습니다.',
    };
  if (
    [contractDate, closingDate, registrationDate].some(
      date => date !== undefined && !validDate(date)
    )
  )
    return invalid('매매계약일, 잔금일과 등기일을 확인하세요.');
  if (
    contractDate &&
    ((closingDate && closingDate < contractDate) ||
      (registrationDate && registrationDate < contractDate))
  )
    return invalid('잔금일과 등기일은 매매계약일보다 빠를 수 없습니다.');
  let payer: Payer = 'unknown';
  if (
    (registrationDate && registrationDate <= assessmentDate) ||
    (closingDate && closingDate <= assessmentDate)
  )
    payer = 'buyer';
  else if (closingDate) payer = 'seller';
  if (assessmentDate === schedule.assessmentDate)
    return {
      kind: 'schedule',
      assessmentDate,
      payer,
      deadlines: schedule.deadlines,
      reasons: [
        '재산세는 2027년에 적용할 1세대 1주택 특례세율과 공정시장가액비율이 확정된 뒤 계산할 수 있어요.',
        '종합부동산세는 2027년부터 거주 여부에 따라 공제액이 달라져요. 공정시장가액비율과 거주 판정 기준을 정하는 시행령이 나온 뒤 계산할 수 있어요.',
      ],
    };
  if (!property)
    return invalid('2026년 세액 계산에 필요한 주택 자료를 입력하세요.');
  const error = validate(property);
  if (error) return error;
  const warnings: string[] = [];
  const local = localTaxes(property, warnings);
  const { propertyBase, propertyTax, urbanTax, educationTax } = local;
  const national = nationalTaxes(property, local, warnings);
  const localTotal = propertyTax + educationTax + urbanTax;
  const july = Math.floor(localTotal / 2);
  const december = national.comprehensiveTax + national.ruralTax;
  return {
    kind: 'calculated',
    assessmentDate,
    payer,
    deadlines: policy.deadlines,
    propertyBase,
    propertyTax,
    urbanTax,
    educationTax,
    ...national,
    total: localTotal + december,
    payments: [july, localTotal - july, december],
    warnings,
  };
}
