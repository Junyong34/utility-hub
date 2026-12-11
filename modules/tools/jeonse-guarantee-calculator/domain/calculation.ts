import {
  addDays,
  addYears,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from 'date-fns';
import type {
  EligibilityCheck,
  EligibilityStatus,
} from '../../../../shared/contracts/eligibility.ts';
import {
  HUG_FEE_RATES,
  HUG_POLICY,
  HUG_SOCIAL_DISCOUNTS,
  type HugSocialDiscount,
} from './policies.ts';

export type HugHousingType =
  | 'apartment'
  | 'multi-house'
  | 'multi-unit'
  | 'officetel'
  | 'elderly'
  | 'ineligible';
export type HugContract =
  | { kind: 'new'; balanceDate: string; moveInDate: string; signedDate: string }
  | { kind: 'renewal-increase' }
  | { kind: 'renewal-unchanged' };

export interface HugGuaranteeInput {
  isCapitalArea: boolean;
  housingType: HugHousingType;
  valuation: { kind: 'market' | 'assessed'; amount: number };
  deposit: number;
  monthlyRent: number;
  seniorLien: number;
  priorityTenantDeposits: number | null;
  additionalTenantDeposits: number | null;
  otherContractsVerified: boolean;
  contract: HugContract;
  startDate: string;
  endDate: string;
  applicationDate: string;
  socialDiscount: HugSocialDiscount;
}

interface HugCheck extends EligibilityCheck {
  id: string;
  label: string;
}

type HugFee =
  | {
      kind: 'estimated';
      ratePercent: number;
      amount: number;
      discountPercent: number;
      surchargePercent: number;
    }
  | { kind: 'adjustments-need-review'; ratePercent: number };

export type HugGuaranteeResult =
  | { kind: 'unsupported' | 'incomplete'; message: string }
  | {
      kind: 'evaluated';
      checks: HugCheck[];
      convertedDeposit: number;
      maxDeposit: number | null;
      depositReduction: number | null;
      applicationDeadline: string | null;
      preScreenDeadline: string | null;
      fee: HugFee | null;
    };

const policy = HUG_POLICY;
const won = new Intl.NumberFormat('ko-KR');

function date(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

function isWon(value: number | null): value is number {
  return (
    value !== null &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 999_999_999_999
  );
}

function monetaryCheck(
  id: string,
  label: string,
  amount: number | null,
  ceiling: number,
  description: string
): HugCheck {
  const status =
    amount === null ? 'needs-review' : amount <= ceiling ? 'met' : 'unmet';
  return {
    id,
    label,
    status,
    reason: `${description} ${won.format(Math.floor(ceiling))}원 이하여야 해요.`,
  };
}

function estimateFee(
  input: HugGuaranteeInput,
  collateral: number,
  days: number
): HugFee | null {
  const row = HUG_FEE_RATES.find(tier => input.deposit <= tier.maxDeposit);
  if (!row) return null;
  const debt = input.seniorLien + input.deposit;
  const tier =
    input.housingType === 'multi-house' && !input.otherContractsVerified
      ? 2
      : debt <= collateral * 0.7
        ? 0
        : debt <= collateral * 0.8
          ? 1
          : 2;
  const rate = (input.housingType === 'apartment' ? row.apartment : row.other)[
    tier
  ];
  const ratePercent = rate / 1_000;
  const discountPercent =
    HUG_SOCIAL_DISCOUNTS.find(discount => discount.id === input.socialDiscount)
      ?.percent ?? 0;
  const surchargePercent =
    input.seniorLien > (collateral * policy.surchargeThresholdPercent) / 100
      ? policy.surchargePercent
      : 0;
  if (discountPercent > 0 && surchargePercent > 0)
    return { kind: 'adjustments-need-review', ratePercent };

  const base = (input.deposit * rate * days) / 36_500_000;
  return {
    kind: 'estimated',
    ratePercent,
    discountPercent,
    surchargePercent,
    amount: Math.round(
      (base * (100 - discountPercent + surchargePercent)) / 100
    ),
  };
}

export function evaluateHugGuarantee(
  input: HugGuaranteeInput
): HugGuaranteeResult {
  const { contract, deposit, monthlyRent, seniorLien, valuation, housingType } =
    input;
  const start = date(input.startDate);
  const end = date(input.endDate);
  const application = date(input.applicationDate);
  if (
    !start ||
    !end ||
    !application ||
    end < start ||
    !isWon(deposit) ||
    deposit === 0 ||
    !isWon(monthlyRent) ||
    !isWon(seniorLien) ||
    !isWon(valuation.amount) ||
    valuation.amount === 0
  ) {
    return {
      kind: 'incomplete',
      message:
        '계약일과 시작·종료일, 보증금, 주택가격, 선순위채권을 확인해 주세요.',
    };
  }
  if (input.applicationDate < policy.effectiveFrom) {
    return {
      kind: 'unsupported',
      message:
        '아직 지원하지 않는 기간입니다. 2026년 7월 1일 이후 신청 기준으로 계산해요.',
    };
  }
  if (contract.kind === 'renewal-unchanged') {
    return {
      kind: 'unsupported',
      message:
        '보증금이 늘지 않는 기존 보증 갱신은 종전 기준을 확인해야 해요. 기존 보증서를 준비해 HUG에 확인해 주세요.',
    };
  }

  const regionLimit = input.isCapitalArea
    ? policy.depositCap.capital
    : policy.depositCap.local;
  const collateral =
    (valuation.amount *
      policy.collateralPercent *
      (valuation.kind === 'assessed' ? policy.assessedValuePercent : 100)) /
    10_000;
  const rentEquivalent = (monthlyRent * 1_200) / policy.rentConversionPercent;
  const convertedDeposit = Math.ceil(deposit + rentEquivalent);
  const seniorLimit = (collateral * policy.seniorLienPercent) / 100;
  const multiHouse = housingType === 'multi-house';
  const priority = multiHouse ? input.priorityTenantDeposits : 0;
  const additional = multiHouse ? input.additionalTenantDeposits : 0;
  const collateralDebt = isWon(priority) ? seniorLien + priority : null;
  const multiHouseDebt =
    collateralDebt !== null && isWon(additional)
      ? collateralDebt + additional
      : null;
  const multiHouseLimit = (collateral * policy.multiHouseLienPercent) / 100;

  const endExclusive = addDays(end, 1);
  const days = differenceInCalendarDays(endExclusive, start);
  const longEnough = endExclusive >= addYears(start, 1);
  const balance = contract.kind === 'new' ? date(contract.balanceDate) : start;
  const moveIn = contract.kind === 'new' ? date(contract.moveInDate) : start;
  const earliest =
    balance && moveIn ? (balance > moveIn ? balance : moveIn) : null;
  const validStart = earliest !== null && earliest <= end;
  // 절반이 지나기 전에 온전히 포함되는 마지막 날짜로 안내한다.
  const deadline =
    validStart && longEnough
      ? addDays(earliest, Math.floor(days / 2) - 1)
      : null;
  const applicationDeadline = deadline ? format(deadline, 'yyyy-MM-dd') : null;
  const signed = contract.kind === 'new' ? date(contract.signedDate) : null;
  const preScreenEnd = addDays(start, -policy.preScreenDaysBeforeStart);
  const preScreenDeadline =
    signed &&
    signed <= preScreenEnd &&
    ['apartment', 'multi-unit', 'officetel'].includes(housingType)
      ? format(preScreenEnd, 'yyyy-MM-dd')
      : null;
  const timing: EligibilityStatus =
    !deadline || !earliest || application < earliest
      ? 'needs-review'
      : application > deadline
        ? 'unmet'
        : 'met';

  const checks: HugCheck[] = [
    {
      id: 'housing',
      label: '보증 대상 주택',
      status: housingType === 'ineligible' ? 'unmet' : 'met',
      reason:
        'HUG가 정한 주택 유형이어야 해요. 오피스텔은 주거용 표기를 확인해 주세요.',
    },
    monetaryCheck(
      'regional',
      '지역별 보증금 상한',
      convertedDeposit,
      regionLimit,
      monthlyRent > 0 ? '월세를 연 6.5%로 환산한 보증금이' : '보증금이'
    ),
    monetaryCheck(
      'total',
      '보증금과 선순위 부담 합계',
      collateralDebt === null ? null : deposit + collateralDebt,
      collateral,
      '보증금과 선순위 부담 합계가 주택가격의 90%인'
    ),
    monetaryCheck(
      'senior',
      '선순위채권',
      seniorLien,
      seniorLimit,
      '선순위채권이 담보인정가액의 60%인'
    ),
    {
      id: 'length',
      label: '계약 기간',
      status: longEnough ? 'met' : 'unmet',
      reason: '계약 기간은 1년 이상이어야 해요.',
    },
    {
      id: 'timing',
      label: '신청 기한',
      status: timing,
      reason:
        !deadline || !earliest
          ? '계약 기간, 잔금일과 전입신고일을 확인해 주세요.'
          : application < earliest
            ? '신규 보증 본신청은 잔금과 전입을 모두 마친 뒤에 진행해 주세요.'
            : `계약 기간의 절반이 지나기 전인 ${applicationDeadline}까지 신청하는 것으로 추정해요.`,
    },
  ];
  if (multiHouse)
    checks.push(
      monetaryCheck(
        'tenants',
        '단독·다중·다가구 선순위 부담',
        multiHouseDebt,
        multiHouseLimit,
        '다른 임차인의 보증금을 포함한 부담이 담보인정가액의 80%인'
      )
    );

  const collateralKnown =
    housingType !== 'ineligible' &&
    seniorLien <= seniorLimit &&
    (!multiHouse ||
      (multiHouseDebt !== null && multiHouseDebt <= multiHouseLimit));
  const maxDeposit =
    collateralKnown && collateralDebt !== null
      ? Math.floor(
          Math.max(
            0,
            Math.min(regionLimit - rentEquivalent, collateral - collateralDebt)
          )
        )
      : null;
  const depositReduction =
    maxDeposit !== null && maxDeposit > 0 && deposit > maxDeposit
      ? deposit - maxDeposit
      : null;
  const canEstimateFee =
    !checks.some(check => check.status === 'unmet') &&
    collateralKnown &&
    validStart;

  return {
    kind: 'evaluated',
    checks,
    convertedDeposit,
    maxDeposit,
    depositReduction,
    applicationDeadline,
    preScreenDeadline,
    fee: canEstimateFee ? estimateFee(input, collateral, days) : null,
  };
}
