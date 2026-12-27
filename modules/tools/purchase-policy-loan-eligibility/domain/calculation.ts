import { isValid, parseISO } from 'date-fns';
import type { EligibilityCheck } from '../../../../shared/contracts/eligibility.ts';
import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import { PURCHASE_POLICY } from './policies.ts';

export interface PurchasePolicyInput {
  applicationDate: string;
  age: number | null;
  maritalStatus:
    | 'unmarried'
    | 'married'
    | 'newlywed'
    | 'marriage-planned'
    | null;
  headType: 'head' | 'single-head' | 'not-head' | null;
  childCount: number | null;
  firstHome: boolean | null;
  newborn: boolean | 'special-supply' | null;
  annualIncome: number | null;
  applicantIncome: number | null;
  netAssets: number | null;
  householdHomes: number | null;
  coupleHomes: number | null;
  existingLoans: 'none' | 'repayment-or-release' | 'overlapping' | null;
  location: 'capital' | 'noncapital-other' | 'noncapital-rural' | null;
  floorArea: number | null;
  assessedPrice: number | null;
  hfHighestPrice: number | null;
}

export interface PurchaseCondition extends EligibilityCheck {
  id: string;
  label: string;
}

interface ProductInfo {
  id: 'didimdol' | 'newborn-didimdol' | 'bogeumjari';
  name: string;
  href: string;
}

export type PurchaseProduct = ProductInfo &
  (
    | {
        kind: 'supported';
        checks: PurchaseCondition[];
        limits: readonly { label: string; amount: number }[];
      }
    | { kind: 'unsupported'; reason: string }
  );

export type PurchaseEligibilityReport =
  | { kind: 'evaluated'; products: PurchaseProduct[] }
  | { kind: 'unsupported'; reason: string };

type Verdict = boolean | null;

const { didimdol, newborn, bogeumjari } = PURCHASE_POLICY;
const money = formatCurrencyToKoreanUnits;

function check(
  id: string,
  label: string,
  result: Verdict,
  reason: string
): PurchaseCondition {
  return {
    id,
    label,
    status: result === null ? 'needs-review' : result ? 'met' : 'unmet',
    reason,
  };
}

function knownNumber(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value >= 0;
}

function ceilingCheck(
  id: string,
  label: string,
  value: number | null,
  base: number,
  higherLimits: readonly { qualifies: Verdict; amount: number }[] = [],
  display: (amount: number) => string = money
): PurchaseCondition {
  const knownLimit = Math.max(
    base,
    ...higherLimits
      .filter(tier => tier.qualifies === true)
      .map(tier => tier.amount)
  );
  const possibleLimit = Math.max(
    knownLimit,
    ...higherLimits
      .filter(tier => tier.qualifies === null)
      .map(tier => tier.amount)
  );
  if (!knownNumber(value))
    return check(id, label, null, `${label}을 입력해 주세요.`);
  if (value <= knownLimit)
    return check(id, label, true, `${display(knownLimit)} 이하 기준에 맞아요.`);
  if (value <= possibleLimit)
    return check(
      id,
      label,
      null,
      `${display(knownLimit)}보다 높아요. 추가 입력으로 최대 ${display(possibleLimit)}까지 적용되는지 확인해 주세요.`
    );
  return check(
    id,
    label,
    false,
    `${display(possibleLimit)} 이하 기준을 초과해요.`
  );
}

function qualifiesAsNewlywed(input: PurchasePolicyInput): Verdict {
  const { maritalStatus } = input;
  if (maritalStatus === null) return null;
  return maritalStatus === 'newlywed' || maritalStatus === 'marriage-planned';
}

function hasChildren(input: PurchasePolicyInput, count: number): Verdict {
  return knownNumber(input.childCount) ? input.childCount >= count : null;
}

function isRestrictedSingleHead(input: PurchasePolicyInput): Verdict {
  if (input.headType !== null && input.headType !== 'single-head') return false;
  if (input.maritalStatus !== null && input.maritalStatus !== 'unmarried')
    return false;
  if (input.headType === null || input.maritalStatus === null) return null;
  if (input.age === null) return null;
  return input.age >= didimdol.singleHeadAge ? true : null;
}

function headCheck(
  input: PurchasePolicyInput,
  appliesYoungException: boolean
): PurchaseCondition {
  const label = '성년 세대주';
  if (input.headType === 'not-head')
    return check(
      'head',
      label,
      false,
      '기금 구입자금은 신청인 세대주 요건이 있어요.'
    );
  if (!knownNumber(input.age))
    return check('head', label, null, '접수일 기준 만 나이를 입력해 주세요.');
  if (input.age < PURCHASE_POLICY.adultAge)
    return check('head', label, false, '민법상 성년이어야 해요.');
  if (input.headType === null)
    return check('head', label, null, '신청인의 세대주 유형을 선택해 주세요.');
  if (appliesYoungException && input.age < didimdol.singleHeadAge) {
    if (
      input.headType === 'single-head' ||
      input.maritalStatus === 'unmarried'
    ) {
      return check(
        'head',
        label,
        null,
        '만 30세 미만 단독·미혼 세대주는 원칙적으로 제외돼요. 합가 및 부양 예외는 기금에 확인해 주세요.'
      );
    }
    if (
      input.maritalStatus === null ||
      input.maritalStatus === 'marriage-planned'
    ) {
      return check(
        'head',
        label,
        null,
        '만 30세 미만 신청인은 혼인과 세대 구성 요건을 확인해 주세요.'
      );
    }
  }
  return check(
    'head',
    label,
    true,
    '입력한 나이와 세대주 요건은 기준에 맞아요.'
  );
}

function fundHomesCheck(input: PurchasePolicyInput): PurchaseCondition {
  const count = input.householdHomes;
  if (!knownNumber(count))
    return check(
      'homes',
      '세대 주택 수',
      null,
      '세대 전체의 보유 주택 수를 입력해 주세요.'
    );
  return count === 0
    ? check(
        'homes',
        '세대 주택 수',
        true,
        '입력한 세대 주택 수는 무주택 기준에 맞아요.'
      )
    : check(
        'homes',
        '세대 주택 수',
        false,
        '신규 구입용도는 세대주와 세대원 모두 무주택이어야 해요.'
      );
}

function existingLoanCheck(input: PurchasePolicyInput): PurchaseCondition {
  const { existingLoans } = input;
  const label = '기존 대출';
  if (existingLoans === 'none')
    return check(
      'loans',
      label,
      true,
      '입력한 기존 대출은 중복 이용 조건에 걸리지 않아요.'
    );
  if (existingLoans === 'overlapping')
    return check(
      'loans',
      label,
      false,
      '기금 대출이나 다른 주택의 은행 주택담보대출을 중복 이용할 수 없어요.'
    );
  if (existingLoans === 'repayment-or-release')
    return check(
      'loans',
      label,
      null,
      '기금 전세대출은 실행일 상환, 동일 주택의 HF 전·월세 보증은 해당 심사 방식에서 실행일까지 해지할 수 있는지 확인해 주세요.'
    );
  return check(
    'loans',
    label,
    null,
    '세대원 기금 대출과 신청인·배우자의 주택담보대출 이용 여부를 확인해 주세요.'
  );
}

function incomeWithNewlywedException(
  input: PurchasePolicyInput,
  base: number,
  higherLimits: readonly { qualifies: Verdict; amount: number }[],
  personalLimit: number,
  applicantMustBeBuyer: boolean
): PurchaseCondition {
  const label = '연소득';
  const normal = ceilingCheck(
    'income',
    label,
    input.annualIncome,
    base,
    higherLimits
  );
  if (
    normal.status !== 'unmet' ||
    input.applicationDate < PURCHASE_POLICY.newlywedIncomeExceptionFrom
  )
    return normal;

  const newlywed = qualifiesAsNewlywed(input);
  if (newlywed === false) return normal;
  const applicant = input.applicantIncome;
  if (
    newlywed === null ||
    !knownNumber(applicant) ||
    applicant === 0 ||
    applicant > (input.annualIncome ?? 0)
  ) {
    return check(
      'income',
      label,
      null,
      `합산 기준을 넘었어요. 신혼가구는 신청인 연소득 ${money(personalLimit)} 이하인 경우의 특례를 확인해 주세요.`
    );
  }
  if (applicant > personalLimit) {
    return check(
      'income',
      label,
      false,
      `합산 기준과 신청인 연소득 ${money(personalLimit)} 이하 특례 기준을 모두 초과해요.`
    );
  }
  return check(
    'income',
    label,
    true,
    applicantMustBeBuyer
      ? `매매계약의 매수인인 신청인 연소득 ${money(personalLimit)} 이하 특례에 맞아요. 매수인 명의를 확인해 주세요.`
      : `채무자인 신청인 연소득 ${money(personalLimit)} 이하 특례에 맞아요.`
  );
}

function fundAssetsCheck(input: PurchasePolicyInput): PurchaseCondition {
  const { changedFrom, before, after } = PURCHASE_POLICY.fundAssets;
  return ceilingCheck(
    'assets',
    '순자산',
    input.netAssets,
    input.applicationDate < changedFrom ? before : after
  );
}

function didimdolIncome(input: PurchasePolicyInput): PurchaseCondition {
  if (input.annualIncome === 0) return fundIncomeReview();
  const { income } = didimdol;
  return incomeWithNewlywedException(
    input,
    income.general,
    [
      { qualifies: input.firstHome, amount: income.firstHomeOrTwoChildren },
      {
        qualifies: hasChildren(input, 2),
        amount: income.firstHomeOrTwoChildren,
      },
      { qualifies: qualifiesAsNewlywed(input), amount: income.newlywed },
    ],
    income.newlywedApplicant,
    true
  );
}

function fundIncomeReview(): PurchaseCondition {
  return check(
    'income',
    '연소득',
    null,
    '입력한 소득이 0원이에요. 증빙 소득과 소득 인정 방법을 기금에 확인해 주세요.'
  );
}

function didimdolPrice(input: PurchasePolicyInput): PurchaseCondition {
  const restricted = isRestrictedSingleHead(input);
  const { price } = didimdol;
  if (restricted === true)
    return ceilingCheck(
      'price',
      '주택 평가액',
      input.assessedPrice,
      price.singleHead
    );
  if (
    restricted === null &&
    knownNumber(input.assessedPrice) &&
    input.assessedPrice > price.singleHead &&
    input.assessedPrice <= price.newlywedOrTwoChildren
  ) {
    return check(
      'price',
      '주택 평가액',
      null,
      '세대주 유형과 혼인 상태 등을 확인해 적용할 주택 평가액 기준을 정해 주세요.'
    );
  }
  return ceilingCheck(
    'price',
    '주택 평가액',
    input.assessedPrice,
    price.general,
    [
      {
        qualifies: qualifiesAsNewlywed(input),
        amount: price.newlywedOrTwoChildren,
      },
      { qualifies: hasChildren(input, 2), amount: price.newlywedOrTwoChildren },
    ]
  );
}

function areaCheck(
  input: PurchasePolicyInput,
  general: number,
  rural: number
): PurchaseCondition {
  return ceilingCheck(
    'area',
    '전용면적',
    input.floorArea,
    general,
    [
      {
        qualifies:
          input.location === null
            ? null
            : input.location === 'noncapital-rural',
        amount: rural,
      },
    ],
    amount => `${amount}㎡`
  );
}

function didimdolArea(input: PurchasePolicyInput): PurchaseCondition {
  const { area } = didimdol;
  const restricted = isRestrictedSingleHead(input);
  if (restricted === true)
    return areaCheck(input, area.singleHead, area.ruralSingleHead);
  if (
    restricted === null &&
    knownNumber(input.floorArea) &&
    input.floorArea > area.singleHead &&
    input.floorArea <= area.rural
  ) {
    return check(
      'area',
      '전용면적',
      null,
      '세대주 유형과 혼인 상태 등을 확인해 적용할 면적 기준을 정해 주세요.'
    );
  }
  return areaCheck(input, area.general, area.rural);
}

function fundReview(): PurchaseCondition {
  return check(
    'documents',
    '서류와 신용도',
    null,
    '매매계약·등기 후 신청기한, 세대원 범위와 주택 소유 판단, 신용도는 수탁은행 또는 기금이 확인해요.'
  );
}

function isMarried(input: PurchasePolicyInput): boolean {
  return (
    input.maritalStatus === 'married' || input.maritalStatus === 'newlywed'
  );
}

function newbornIncome(input: PurchasePolicyInput): PurchaseCondition {
  const label = '연소득';
  const { income } = newborn;
  if (!isMarried(input)) {
    return check(
      'income',
      label,
      null,
      '혼인신고 전에는 신생아 가족관계증명서상 부모의 합산 소득을 별도로 확인해 주세요.'
    );
  }
  const annual = input.annualIncome;
  if (annual === 0) return fundIncomeReview();
  const general = ceilingCheck('income', label, annual, income.general);
  if (general.status !== 'unmet' || !knownNumber(annual)) return general;
  if (annual > income.twoEarners)
    return check(
      'income',
      label,
      false,
      `맞벌이 합산 기준 ${money(income.twoEarners)}을 초과해요.`
    );
  const applicant = input.applicantIncome;
  if (!knownNumber(applicant) || applicant > annual) {
    return check(
      'income',
      label,
      null,
      '합산 기준을 넘었어요. 신청인 연소득을 입력해 부부 각각의 소득을 확인해 주세요.'
    );
  }
  const spouse = annual - applicant;
  const meets =
    applicant > 0 &&
    spouse > 0 &&
    applicant <= income.perEarner &&
    spouse <= income.perEarner;
  return check(
    'income',
    label,
    meets,
    `맞벌이는 합산 ${money(income.twoEarners)} 이하이며 부부 각각 소득이 있고 ${money(income.perEarner)} 이하여야 해요.`
  );
}

function newbornChecks(input: PurchasePolicyInput): PurchaseCondition[] {
  const parentsScopeConfirmed = isMarried(input);
  return [
    headCheck(input, false),
    check(
      'newborn',
      '출산 또는 입양',
      input.newborn === 'special-supply' ? null : input.newborn,
      input.newborn === 'special-supply'
        ? '신생아 특별·우선공급 당첨자는 자녀 나이 예외와 증빙을 기금에서 확인해 주세요.'
        : input.newborn === null
          ? '접수일 기준 출산·입양 요건에 해당하는지 선택해 주세요.'
          : '접수일 기준 2년 내 출산·입양 요건을 적용해요. 입양아는 접수일에 만 2세 미만이어야 하며, 특별·우선공급 당첨 예외는 별도 확인이 필요해요.'
    ),
    parentsScopeConfirmed
      ? fundHomesCheck(input)
      : check(
          'homes',
          '세대 주택 수',
          null,
          '혼인신고 전에는 신생아 가족관계증명서상 부모까지 무주택인지 확인해야 해요.'
        ),
    parentsScopeConfirmed
      ? existingLoanCheck(input)
      : check(
          'loans',
          '기존 대출',
          null,
          '혼인신고 전에는 등록된 부모의 기금 대출과 동일 신생아 중복 신청 여부를 별도로 확인해 주세요.'
        ),
    newbornIncome(input),
    parentsScopeConfirmed
      ? fundAssetsCheck(input)
      : check(
          'assets',
          '순자산',
          null,
          '혼인신고 전에는 신생아 가족관계증명서상 부모의 합산 순자산을 별도로 확인해 주세요.'
        ),
    ceilingCheck('price', '주택 평가액', input.assessedPrice, newborn.price),
    areaCheck(input, newborn.area.general, newborn.area.rural),
    fundReview(),
  ];
}

function bogeumjariChecks(input: PurchasePolicyInput): PurchaseCondition[] {
  const { income, price, disposeWithinYears } = bogeumjari;
  const homes = input.coupleHomes;
  return [
    check(
      'adult',
      '성년',
      knownNumber(input.age) ? input.age >= PURCHASE_POLICY.adultAge : null,
      '민법상 성년이 신청할 수 있어요. 신청일의 만 나이로 확인해요.'
    ),
    check(
      'homes',
      '본인·배우자 주택 수',
      !knownNumber(homes) || homes === 1 ? null : homes === 0,
      homes === 1
        ? `기존 주택이 1채라면 대체취득으로 대출 실행 후 ${disposeWithinYears}년 내 처분하는 조건을 확인해 주세요.`
        : '구입할 주택을 제외한 본인·배우자의 주택 수는 무주택 또는 처분 조건이 있는 1주택이어야 해요.'
    ),
    incomeWithNewlywedException(
      input,
      income.general,
      [
        { qualifies: qualifiesAsNewlywed(input), amount: income.newlywed },
        { qualifies: hasChildren(input, 1), amount: income.oneChild },
        { qualifies: hasChildren(input, 2), amount: income.twoChildren },
      ],
      income.newlywedApplicant,
      false
    ),
    ceilingCheck(
      'price',
      '시세·평가액·매매가 중 최고액',
      input.hfHighestPrice,
      price
    ),
    check(
      'documents',
      '서류와 신용도',
      null,
      '실거주용 공부상 주택인지, 국적·신용도·담보와 기존 대출의 상환능력 기준에 맞는지는 HF가 확인해요.'
    ),
  ];
}

const HF_INFO = {
  id: 'bogeumjari',
  name: '보금자리론',
  href: bogeumjari.href,
} as const;

export function evaluatePurchasePolicyLoans(
  input: PurchasePolicyInput
): PurchaseEligibilityReport {
  const { applicationDate } = input;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(applicationDate) ||
    !isValid(parseISO(applicationDate))
  ) {
    return {
      kind: 'unsupported',
      reason: '신청 기준일을 날짜로 입력해 주세요.',
    };
  }
  if (
    applicationDate < PURCHASE_POLICY.effectiveFrom ||
    applicationDate > PURCHASE_POLICY.effectiveThrough
  ) {
    return {
      kind: 'unsupported',
      reason: '2026년과 2027년 신규 신청 기준으로만 확인할 수 있어요.',
    };
  }
  return {
    kind: 'evaluated',
    products: [
      {
        id: 'didimdol',
        name: '내집마련 디딤돌대출',
        href: didimdol.href,
        kind: 'supported',
        limits: didimdol.limits,
        checks: [
          headCheck(input, true),
          fundHomesCheck(input),
          existingLoanCheck(input),
          didimdolIncome(input),
          fundAssetsCheck(input),
          didimdolPrice(input),
          didimdolArea(input),
          fundReview(),
        ],
      },
      {
        id: 'newborn-didimdol',
        name: '신생아 특례 디딤돌대출',
        href: newborn.href,
        kind: 'supported',
        limits: newborn.limits,
        checks: newbornChecks(input),
      },
      applicationDate < bogeumjari.effectiveFrom
        ? {
            ...HF_INFO,
            kind: 'unsupported',
            reason:
              '2026년 7월 20일 이전 신청의 보금자리론 기준은 확인 범위에서 제외했어요. HF에서 당시 요건을 확인해 주세요.',
          }
        : applicationDate > bogeumjari.effectiveThrough
          ? {
              ...HF_INFO,
              kind: 'unsupported',
              reason:
                '2027년 신청분의 보금자리론 요건은 아직 확인하지 못해 판정하지 않아요. HF에서 요건을 확인해 주세요.',
            }
          : {
              ...HF_INFO,
              kind: 'supported',
              limits: bogeumjari.limits,
              checks: bogeumjariChecks(input),
            },
    ],
  };
}
