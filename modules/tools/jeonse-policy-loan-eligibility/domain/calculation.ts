import { addMonths, format, isValid, parseISO } from 'date-fns';
import type { EligibilityCheck } from '../../../../shared/contracts/eligibility.ts';
import { formatCurrencyToKoreanUnits } from '../../../../shared/domain/money-formatting.ts';
import { JEONSE_POLICY } from './policies.ts';

type ProductPolicy = (typeof JEONSE_POLICY.products)[number];
type ProductId = ProductPolicy['id'];
type Region = 'capital' | 'noncapital';
type LeaseDates =
  | { kind: 'new'; balanceDate: string | null; moveInDate: string | null }
  | { kind: 'renewal'; renewalDate: string | null };

export interface JeonseEligibilityInput {
  applicationDate: string;
  age: number | null;
  headType: 'head' | 'single-head' | 'planned-head' | 'not-head' | null;
  maritalStatus:
    | 'unmarried'
    | 'married'
    | 'newlywed'
    | 'marriage-planned'
    | null;
  childCount: number | null;
  recentChild: boolean | null;
  relocationSupport: boolean | null;
  annualIncome: number | null;
  applicantIncome: number | null;
  applicantIsTenant: boolean | null;
  netAssets: number | null;
  householdHomes: number | null;
  existingLoans: 'none' | 'existing' | 'possible-exception' | null;
  region: Region | null;
  ruralHousing: boolean | null;
  floorArea: number | null;
  deposit: number | null;
  leasePaid: boolean | null;
  lease: LeaseDates | null;
}

interface JeonseCheck extends EligibilityCheck {
  id: string;
  label: string;
}

type Deadline =
  | { kind: 'confirmed' | 'provisional'; date: string }
  | { kind: 'unknown' };

export type JeonseEligibilityReport =
  | { kind: 'unsupported'; reason: string }
  | {
      kind: 'evaluated';
      deadline: Deadline;
      products: (ProductPolicy & { checks: readonly JeonseCheck[] })[];
    };

function verdict(
  matched: boolean | null,
  condition: string,
  missing: string
): EligibilityCheck {
  if (matched === null) return { status: 'needs-review', reason: missing };
  return { status: matched ? 'met' : 'unmet', reason: condition };
}

function maximum(
  value: number | null,
  limits: readonly [number, number],
  unit: (value: number) => string,
  missing: string,
  uncertain: string
): EligibilityCheck {
  const [low, high] = limits;
  const condition =
    low === high
      ? `${unit(low)} 이하가 기준이에요.`
      : `적용 상한은 ${unit(low)}에서 ${unit(high)}까지 달라져요.`;
  if (value === null) return verdict(null, condition, missing);
  if (value <= low) return verdict(true, condition, missing);
  if (value > high) return verdict(false, condition, missing);
  return verdict(null, condition, `${uncertain} ${condition}`);
}

function calendarDate(value: string | null): string | null {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value))
    ? value
    : null;
}

function addApplicationMonths(date: string): string {
  return format(
    addMonths(parseISO(date), JEONSE_POLICY.applicationMonths),
    'yyyy-MM-dd'
  );
}

function applicationDeadline(lease: LeaseDates | null): Deadline {
  if (lease === null) return { kind: 'unknown' };
  if (lease.kind === 'renewal') {
    const date = calendarDate(lease.renewalDate);
    return date
      ? { kind: 'confirmed', date: addApplicationMonths(date) }
      : { kind: 'unknown' };
  }
  const balance = calendarDate(lease.balanceDate);
  const moveIn = calendarDate(lease.moveInDate);
  if (balance && moveIn) {
    return {
      kind: 'confirmed',
      date: addApplicationMonths(balance < moveIn ? balance : moveIn),
    };
  }
  const known = balance ?? moveIn;
  return known
    ? { kind: 'provisional', date: addApplicationMonths(known) }
    : { kind: 'unknown' };
}

function isNewlywed(
  status: JeonseEligibilityInput['maritalStatus']
): boolean | null {
  return status === null
    ? null
    : status === 'newlywed' || status === 'marriage-planned';
}

function isTwoChildFamily(count: number | null): boolean | null {
  return count === null ? null : count >= 2;
}

function standardIncome(input: JeonseEligibilityInput): EligibilityCheck {
  const newlywed = isNewlywed(input.maritalStatus);
  const twoChildren = isTwoChildFamily(input.childCount);
  const {
    general,
    childrenOrRelocation,
    newlywed: newlywedLimit,
  } = JEONSE_POLICY.income;
  const hasExtension = twoChildren === true || input.relocationSupport === true;
  const mayHaveExtension =
    hasExtension || twoChildren === null || input.relocationSupport === null;
  const low =
    newlywed === true
      ? newlywedLimit
      : hasExtension
        ? childrenOrRelocation
        : general;
  const high =
    newlywed !== false
      ? newlywedLimit
      : mayHaveExtension
        ? childrenOrRelocation
        : general;
  return maximum(
    input.annualIncome,
    [low, high],
    formatCurrencyToKoreanUnits,
    '부부합산 연소득을 입력해 주세요.',
    '혼인 상태, 자녀 수 또는 이주지원 대상인지 확인해 주세요.'
  );
}

function newlywedIncome(input: JeonseEligibilityInput): EligibilityCheck {
  const { annualIncome, applicantIncome, applicantIsTenant } = input;
  const { incomeExceptionFrom, applicantIncome: applicantLimit } =
    JEONSE_POLICY.newlywed;
  const limit = JEONSE_POLICY.income.newlywed;
  const standard = maximum(
    annualIncome,
    [limit, limit],
    formatCurrencyToKoreanUnits,
    '부부합산 연소득을 입력해 주세요.',
    ''
  );
  if (
    standard.status !== 'unmet' ||
    input.applicationDate < incomeExceptionFrom
  )
    return standard;
  if (isNewlywed(input.maritalStatus) !== true) {
    return isNewlywed(input.maritalStatus) === false
      ? standard
      : verdict(
          null,
          '',
          '10월 19일 이후 소득 특례를 확인하려면 혼인 상태를 선택해 주세요.'
        );
  }
  if (
    applicantIncome !== null &&
    annualIncome !== null &&
    applicantIncome > annualIncome
  ) {
    return verdict(
      null,
      '',
      '신청인 연소득은 부부합산 연소득을 넘을 수 없어요.'
    );
  }
  const matched =
    applicantIsTenant === false ||
    (applicantIncome !== null && applicantIncome > applicantLimit)
      ? false
      : applicantIncome === null || applicantIsTenant === null
        ? null
        : true;
  return verdict(
    matched,
    `합산 소득이 기준을 넘으면 계약서상 임차인인 신청인의 연소득이 ${formatCurrencyToKoreanUnits(applicantLimit)} 이하여야 해요.`,
    '신청인 연소득과 임대차계약서상 임차인 여부를 확인해 주세요.'
  );
}

function needsParentReview(input: JeonseEligibilityInput): boolean {
  return (
    input.maritalStatus !== 'married' && input.maritalStatus !== 'newlywed'
  );
}

function newbornIncome(input: JeonseEligibilityInput): EligibilityCheck {
  if (needsParentReview(input)) {
    return verdict(
      null,
      '',
      '혼인신고 여부를 확인해 주세요. 혼인신고 전이면 신생아의 가족관계증명서에 기재된 부모 기준으로 수탁은행이 심사해요.'
    );
  }
  const { annualIncome, applicantIncome } = input;
  const { income, twoEarnersIncome } = JEONSE_POLICY.newborn;
  const standard = maximum(
    annualIncome,
    [income, income],
    formatCurrencyToKoreanUnits,
    '부부합산 연소득을 입력해 주세요.',
    ''
  );
  if (annualIncome === null || annualIncome <= income) return standard;
  const condition =
    '맞벌이는 부부 각 1억 3,000만원 이하, 합산 2억원 이하여야 해요.';
  if (annualIncome > twoEarnersIncome) return verdict(false, condition, '');
  if (applicantIncome === null || applicantIncome > annualIncome) {
    return verdict(
      null,
      '',
      '맞벌이 소득 요건을 확인하려면 합산 소득과 신청인 소득을 확인해 주세요.'
    );
  }
  return verdict(
    applicantIncome <= income && annualIncome - applicantIncome <= income,
    condition,
    ''
  );
}

function ageCheck(age: number | null, id: ProductId): EligibilityCheck {
  const adult = JEONSE_POLICY.adultAge;
  if (id !== 'youth') {
    return verdict(
      age === null ? null : age >= adult,
      `만 ${adult}세 이상이어야 해요.`,
      '신청인의 만 나이를 입력해 주세요.'
    );
  }
  const { maxAge, militaryMaxAge } = JEONSE_POLICY.youth;
  if (age !== null && age > maxAge && age <= militaryMaxAge) {
    return verdict(
      null,
      '',
      `일부 중소·중견기업 재직자와 창업 지원 대상자는 병역 이행 기간을 반영해 최대 만 ${militaryMaxAge}세까지 연장될 수 있어요. 수탁은행에 확인해 주세요.`
    );
  }
  return verdict(
    age === null ? null : age >= adult && age <= maxAge,
    `일반 연령 기준은 만 ${adult}세 이상 ${maxAge}세 이하예요.`,
    '신청인의 만 나이를 입력해 주세요.'
  );
}

function headCheck(
  headType: JeonseEligibilityInput['headType']
): EligibilityCheck {
  return verdict(
    headType === null ? null : headType !== 'not-head',
    '세대주이거나 공식 세대주 인정 대상이어야 해요.',
    '세대주 유형을 확인해 주세요.'
  );
}

function areaCheck(
  input: JeonseEligibilityInput,
  id: ProductId
): EligibilityCheck {
  const { general, rural } = JEONSE_POLICY.area;
  let low: number = general;
  let high: number = general;
  if (id === 'youth') {
    const { singleHeadAge, singleHeadArea } = JEONSE_POLICY.youth;
    if (
      input.headType === 'single-head' &&
      input.age !== null &&
      input.age < singleHeadAge
    ) {
      low = high = singleHeadArea;
    } else if (
      (input.age === null || input.age < singleHeadAge) &&
      (input.headType === null ||
        input.headType === 'single-head' ||
        input.headType === 'planned-head')
    ) {
      low = singleHeadArea;
    }
  } else if (input.region !== 'capital' && input.ruralHousing !== false) {
    high = rural;
    if (input.region === 'noncapital' && input.ruralHousing === true)
      low = rural;
  }
  return maximum(
    input.floorArea,
    [low, high],
    amount => `${amount}㎡`,
    '임차 전용면적을 입력해 주세요.',
    id === 'youth'
      ? '만 나이와 단독세대주 여부를 확인해 주세요.'
      : '주택 소재지와 비도시 읍·면 여부를 확인해 주세요.'
  );
}

function depositCheck(
  input: JeonseEligibilityInput,
  id: ProductId
): EligibilityCheck {
  if (id === 'youth') {
    const { deposit } = JEONSE_POLICY.youth;
    return maximum(
      input.deposit,
      [deposit, deposit],
      formatCurrencyToKoreanUnits,
      '임차보증금을 입력해 주세요.',
      ''
    );
  }
  if (input.region === null)
    return verdict(null, '', '임차할 주택의 소재지를 선택해 주세요.');
  const { region } = input;
  const { deposits } = JEONSE_POLICY;
  const twoChildren = isTwoChildFamily(input.childCount);
  const newlywed = isNewlywed(input.maritalStatus);
  const general = deposits.general[region];
  const expanded = deposits.newlywedOrChildren[region];
  const low =
    id === 'newborn'
      ? JEONSE_POLICY.newborn.deposits[region]
      : id === 'newlywed' || newlywed === true || twoChildren === true
        ? expanded
        : general;
  const high =
    id === 'standard' && (newlywed === null || twoChildren === null)
      ? expanded
      : low;
  return maximum(
    input.deposit,
    [low, high],
    formatCurrencyToKoreanUnits,
    '임차보증금을 입력해 주세요.',
    '혼인 상태와 자녀 수를 확인해 주세요.'
  );
}

function existingLoansCheck(
  value: JeonseEligibilityInput['existingLoans']
): EligibilityCheck {
  if (value === 'possible-exception') {
    return verdict(
      null,
      '',
      '임차중도금, 신혼 전환에 따른 기존 대출 상환 등 공식 중복 예외는 수탁은행에 확인해 주세요.'
    );
  }
  return verdict(
    value === null ? null : value === 'none',
    '해당 세대원의 기금대출과 신청인·배우자의 전세대출 및 주택담보대출 이용 여부를 봐요.',
    '중복 심사 대상 대출 이용 여부를 확인해 주세요.'
  );
}

function checksFor(
  input: JeonseEligibilityInput,
  id: ProductId,
  deadline: Deadline
): JeonseCheck[] {
  const reviewParents = id === 'newborn' && needsParentReview(input);
  const parentReview =
    '혼인신고 전에는 신생아 기준 가족관계증명서에 기재된 부모까지 포함해 수탁은행에 확인해 주세요.';
  const income =
    id === 'newlywed'
      ? newlywedIncome(input)
      : id === 'newborn'
        ? newbornIncome(input)
        : standardIncome(input);
  const family =
    id === 'newlywed'
      ? [
          {
            id: 'family',
            label: '신혼가구',
            ...verdict(
              isNewlywed(input.maritalStatus),
              '혼인 7년 이내이거나 3개월 이내 결혼 예정이어야 해요.',
              '혼인 상태를 확인해 주세요.'
            ),
          },
        ]
      : id === 'newborn'
        ? [
            {
              id: 'family',
              label: '출산·입양',
              ...verdict(
                input.recentChild,
                '접수일 기준 2년 이내 출산·입양 대상이어야 해요. 입양아는 접수일에 만 2세 미만이어야 해요.',
                '접수일 기준 출산·입양 조건을 확인해 주세요.'
              ),
            },
          ]
        : [];
  const { changedFrom, before, after } = JEONSE_POLICY.assets;
  const assetLimit = input.applicationDate < changedFrom ? before : after;
  const asset = maximum(
    input.netAssets,
    [assetLimit, assetLimit],
    formatCurrencyToKoreanUnits,
    '부부합산 순자산을 입력해 주세요.',
    ''
  );
  const timing =
    deadline.kind === 'confirmed'
      ? verdict(
          input.applicationDate <= deadline.date,
          `달력 기준 신청 마감일은 ${deadline.date}이에요.`,
          ''
        )
      : verdict(
          null,
          '',
          deadline.kind === 'provisional'
            ? '잔금일과 전입일을 모두 입력해야 기한을 확정할 수 있어요.'
            : '계약 유형과 기한 계산에 필요한 날짜를 입력해 주세요.'
        );

  return [
    { id: 'age', label: '신청인 나이', ...ageCheck(input.age, id) },
    { id: 'head', label: '세대주', ...headCheck(input.headType) },
    ...family,
    {
      id: 'homes',
      label: '세대 무주택',
      ...verdict(
        reviewParents || input.householdHomes === null
          ? null
          : input.householdHomes === 0,
        '심사 대상 세대원 모두 무주택이어야 해요.',
        reviewParents ? parentReview : '세대의 보유 주택 수를 입력해 주세요.'
      ),
    },
    {
      id: 'existing-loans',
      label: '기존 대출',
      ...(reviewParents && input.existingLoans === 'none'
        ? verdict(null, '', parentReview)
        : existingLoansCheck(input.existingLoans)),
    },
    { id: 'income', label: '연소득', ...income },
    {
      id: 'assets',
      label: '순자산',
      ...(reviewParents ? verdict(null, '', parentReview) : asset),
    },
    { id: 'deposit', label: '임차보증금', ...depositCheck(input, id) },
    { id: 'area', label: '임차 전용면적', ...areaCheck(input, id) },
    {
      id: 'lease',
      label: '임대차계약 및 계약금',
      ...verdict(
        input.leasePaid,
        `임대차계약을 체결하고 임차보증금의 ${JEONSE_POLICY.leasePaidPercent}% 이상을 지불해야 해요.`,
        '계약 체결과 계약금 납부 여부를 확인해 주세요.'
      ),
    },
    { id: 'deadline', label: '신청 기한', ...timing },
    {
      id: 'documents',
      label: '서류 심사',
      status: 'needs-review',
      reason:
        '세대주 인정 범위, 신용정보, 공공임대 거주 예외, 보증 요건·기한은 공식 안내와 수탁은행에서 확인해 주세요.',
    },
  ];
}

export function evaluateJeonsePolicyLoans(
  input: JeonseEligibilityInput
): JeonseEligibilityReport {
  const date = calendarDate(input.applicationDate);
  if (!date)
    return {
      kind: 'unsupported',
      reason: '유효한 신청 기준일을 입력해 주세요.',
    };
  if (
    date < JEONSE_POLICY.effectiveFrom ||
    date > JEONSE_POLICY.effectiveThrough
  ) {
    return {
      kind: 'unsupported',
      reason:
        '2026년과 2027년 신청 기준만 확인할 수 있어요. 다른 연도는 주택도시기금에서 확인해 주세요.',
    };
  }

  const deadline = applicationDeadline(input.lease);
  return {
    kind: 'evaluated',
    deadline,
    products: JEONSE_POLICY.products.map(policy => ({
      ...policy,
      checks: checksFor(input, policy.id, deadline),
    })),
  };
}
