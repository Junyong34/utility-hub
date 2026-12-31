const MAX_AGE_MS = 30 * 60 * 1000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const LOAN_TYPES = ['mortgage', 'credit'] as const;
const REPAYMENT_METHODS = [
  'equal-payment',
  'equal-principal',
  'lump-sum',
] as const;
const RATE_TYPES = ['fixed', 'variable', 'mixed', 'periodic'] as const;
const REGION_TYPES = ['capital', 'local', 'none'] as const;
const MANAGEMENT_FEE_STATUSES = [
  'fresh',
  'partial',
  'missing',
  'empty',
  'delayed',
] as const;
const ACQUISITION_TAX_RELIEF_TYPES = ['none', 'first-time', 'newborn'] as const;

/** DSR 계산기의 `DsrLoanInput`과 구조가 같다. shared는 modules를 import할 수 없다. */
export interface HandoffLoan {
  id: string;
  name: string;
  loanType: (typeof LOAN_TYPES)[number];
  balance: number;
  annualRate: number;
  termMonths: number;
  repaymentMethod: (typeof REPAYMENT_METHODS)[number];
  rateType: (typeof RATE_TYPES)[number];
  regionType: (typeof REGION_TYPES)[number];
  introductoryPeriodMonths?: number;
}

/** 금액 단위는 원이다. */
export interface LoanHandoff {
  annualIncome: number;
  existingLoans: HandoffLoan[];
  /** 대출 약정액. 한도를 계산하지 않은 도구는 생략한다. */
  loanCommitment?: number;
  /** 방공제액. 0은 공제 없음, 생략은 모름을 뜻한다. */
  defenseFund?: number;
}

export interface PlannerHandoffCostItem {
  label: string;
  amount: number;
  memo?: string;
}

export interface PlannerHandoffScheduleItem {
  title: string;
  dueDate: string;
  memo: string;
}

export interface PlannerHandoffPayload {
  acquisitionDate?: string;
  registrationDate?: string;
  acquisitionTaxSchedule?: PlannerHandoffScheduleItem;
  schedule?: PlannerHandoffScheduleItem;
  costs: PlannerHandoffCostItem[];
}

export interface FundsHandoffPayload {
  paidBeforeLandPermit?: boolean;
  acquisitionDate?: string;
  registrationDate?: string;
  salePrice?: number;
  regionCode?: string;
  isOver85m2?: boolean;
  loanCommitment?: number;
  defenseFund?: number;
  hasDefenseFund?: boolean;
  ownedHouseCount?: number;
  isFirstTime?: boolean;
}

/** 홈 대출 미리보기에서 상세 상환표로 넘기는 조건 */
export interface LoanScheduleHandoffPayload {
  principal: number;
  annualRate: number;
  termMonths: number;
  repaymentMethod: (typeof REPAYMENT_METHODS)[number];
}

export interface RentalYieldHandoffPayload {
  regionCode?: string;
  purchasePrice: number;
  acquisitionCosts: number;
}

export interface ApartmentReportHandoffPayload {
  complexName?: string;
  address?: string;
  regionCode: string;
  exclusiveAreaM2?: number;
  purchasePriceWon: number;
  priceSourceLabel: string;
  priceModified: boolean;
  isSampleData: boolean;
  estimatedMonthlyManagementFeeWon?: number;
  managementFeeReferenceMonth?: string;
  managementFeeStatus?: (typeof MANAGEMENT_FEE_STATUSES)[number];
  ownedHouseCount?: number;
  isFirstTime?: boolean;
  acquisitionTaxReliefType?: (typeof ACQUISITION_TAX_RELIEF_TYPES)[number];
  heldCashWon?: number;
  annualIncomeWon?: number;
  desiredLoanWon?: number;
  annualRate?: number;
  termMonths?: number;
  repaymentMethod?: (typeof REPAYMENT_METHODS)[number];
}

/** 계산기에서 고른 지역과 가격 상한으로 단지를 찾을 때 넘긴다. */
export interface ApartmentPriceHandoffPayload {
  regionCode: string;
  maxPriceWon: number;
}

export interface AffordableBudgetHandoff {
  regionCode: string;
  buyer: 'no-house' | 'first-time' | 'owner';
  heldCashWon?: number;
  annualIncomeWon?: number;
}
export interface HandoffValues {
  'zento:affordable-budget-handoff:v1': AffordableBudgetHandoff;
  'zento:loan-handoff:v1': LoanHandoff;
  'zento:loan-schedule-handoff:v1': LoanScheduleHandoffPayload;
  'zento:planner-handoff:v1': PlannerHandoffPayload;
  'zento:funds-handoff:v1': FundsHandoffPayload;
  'zento:rental-yield-handoff:v1': RentalYieldHandoffPayload;
  'zento:apartment-report-handoff:v1': ApartmentReportHandoffPayload;
  'zento:apartment-price-handoff:v1': ApartmentPriceHandoffPayload;
}

export type HandoffKey = keyof HandoffValues;

type HandoffSchemas = {
  [K in HandoffKey]: {
    version: number;
    parse: (value: unknown) => HandoffValues[K] | null;
  };
};

const SCHEMAS: HandoffSchemas = {
  'zento:affordable-budget-handoff:v1': {
    version: 1,
    parse: parseAffordableBudget,
  },
  'zento:loan-handoff:v1': { version: 1, parse: parseLoanHandoff },
  'zento:loan-schedule-handoff:v1': {
    version: 1,
    parse: parseLoanScheduleHandoff,
  },
  'zento:planner-handoff:v1': { version: 1, parse: parsePlannerHandoff },
  'zento:funds-handoff:v1': { version: 1, parse: parseFundsHandoff },
  'zento:rental-yield-handoff:v1': {
    version: 1,
    parse: parseRentalYieldHandoff,
  },
  'zento:apartment-report-handoff:v1': {
    version: 1,
    parse: parseApartmentReportHandoff,
  },
  'zento:apartment-price-handoff:v1': {
    version: 1,
    parse: parseApartmentPriceHandoff,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isOptionalAmount(value: unknown): value is number | undefined {
  return value === undefined || isAmount(value);
}

function isOptionalNonEmptyString(value: unknown): value is string | undefined {
  return (
    value === undefined || (typeof value === 'string' && value.trim() !== '')
  );
}

function isOptionalBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === 'boolean';
}

function isOptionalNonNegativeInteger(
  value: unknown
): value is number | undefined {
  return (
    value === undefined ||
    (typeof value === 'number' && Number.isInteger(value) && value >= 0)
  );
}

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[]
): value is T {
  return allowed.some(item => item === value);
}

function parseLoan(value: unknown): HandoffLoan | null {
  if (!isRecord(value)) return null;

  const {
    id,
    name,
    loanType,
    balance,
    annualRate,
    termMonths,
    repaymentMethod,
    rateType,
    regionType,
    introductoryPeriodMonths,
  } = value;

  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    !isOneOf(loanType, LOAN_TYPES) ||
    !isAmount(balance) ||
    !isAmount(annualRate) ||
    !isAmount(termMonths) ||
    !isOneOf(repaymentMethod, REPAYMENT_METHODS) ||
    !isOneOf(rateType, RATE_TYPES) ||
    !isOneOf(regionType, REGION_TYPES) ||
    !isOptionalAmount(introductoryPeriodMonths)
  ) {
    return null;
  }

  return {
    id,
    name,
    loanType,
    balance,
    annualRate,
    termMonths,
    repaymentMethod,
    rateType,
    regionType,
    ...(introductoryPeriodMonths !== undefined && { introductoryPeriodMonths }),
  };
}

function parseLoanHandoff(value: unknown): LoanHandoff | null {
  if (!isRecord(value)) return null;

  const { annualIncome, existingLoans, loanCommitment, defenseFund } = value;

  if (
    !isAmount(annualIncome) ||
    !Array.isArray(existingLoans) ||
    !isOptionalAmount(loanCommitment) ||
    !isOptionalAmount(defenseFund)
  ) {
    return null;
  }

  const loans: HandoffLoan[] = [];
  for (const item of existingLoans) {
    const loan = parseLoan(item);
    if (!loan) return null;
    loans.push(loan);
  }

  return {
    annualIncome,
    existingLoans: loans,
    ...(loanCommitment !== undefined && { loanCommitment }),
    ...(defenseFund !== undefined && { defenseFund }),
  };
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isOptionalIsoDate(value: unknown): value is string | undefined {
  return value === undefined || isIsoDate(value);
}

function parsePlannerCostItem(value: unknown): PlannerHandoffCostItem | null {
  if (!isRecord(value)) return null;

  const { label, amount, memo } = value;
  if (
    typeof label !== 'string' ||
    label.trim() === '' ||
    !isAmount(amount) ||
    (memo !== undefined && typeof memo !== 'string')
  ) {
    return null;
  }

  return {
    label,
    amount,
    ...(memo !== undefined && { memo }),
  };
}

function parsePlannerScheduleItem(
  value: unknown
): PlannerHandoffScheduleItem | null {
  if (!isRecord(value)) return null;

  const { title, dueDate, memo } = value;
  if (
    typeof title !== 'string' ||
    title.trim() === '' ||
    !isIsoDate(dueDate) ||
    typeof memo !== 'string'
  ) {
    return null;
  }

  return { title, dueDate, memo };
}

function parsePlannerHandoff(value: unknown): PlannerHandoffPayload | null {
  if (!isRecord(value)) return null;

  const {
    acquisitionDate,
    registrationDate,
    acquisitionTaxSchedule,
    schedule,
    costs,
  } = value;

  if (
    !isOptionalIsoDate(acquisitionDate) ||
    !isOptionalIsoDate(registrationDate) ||
    !Array.isArray(costs)
  ) {
    return null;
  }

  const parsedTaxSchedule =
    acquisitionTaxSchedule === undefined
      ? undefined
      : parsePlannerScheduleItem(acquisitionTaxSchedule);
  const parsedSchedule =
    schedule === undefined ? undefined : parsePlannerScheduleItem(schedule);
  if (parsedTaxSchedule === null || parsedSchedule === null) return null;

  const parsedCosts: PlannerHandoffCostItem[] = [];
  for (const item of costs) {
    const cost = parsePlannerCostItem(item);
    if (!cost) return null;
    parsedCosts.push(cost);
  }

  return {
    ...(acquisitionDate !== undefined && { acquisitionDate }),
    ...(registrationDate !== undefined && { registrationDate }),
    ...(parsedTaxSchedule !== undefined && {
      acquisitionTaxSchedule: parsedTaxSchedule,
    }),
    ...(parsedSchedule !== undefined && { schedule: parsedSchedule }),
    costs: parsedCosts,
  };
}

function parseFundsHandoff(value: unknown): FundsHandoffPayload | null {
  if (!isRecord(value)) return null;

  const {
    paidBeforeLandPermit,
    acquisitionDate,
    registrationDate,
    salePrice,
    regionCode,
    isOver85m2,
    loanCommitment,
    defenseFund,
    hasDefenseFund,
    ownedHouseCount,
    isFirstTime,
  } = value;

  if (
    !isOptionalBoolean(paidBeforeLandPermit) ||
    !isOptionalIsoDate(acquisitionDate) ||
    !isOptionalIsoDate(registrationDate) ||
    !isOptionalAmount(salePrice) ||
    !isOptionalNonEmptyString(regionCode) ||
    !isOptionalBoolean(isOver85m2) ||
    !isOptionalAmount(loanCommitment) ||
    !isOptionalAmount(defenseFund) ||
    !isOptionalBoolean(hasDefenseFund) ||
    !isOptionalNonNegativeInteger(ownedHouseCount) ||
    !isOptionalBoolean(isFirstTime)
  ) {
    return null;
  }

  return {
    ...(paidBeforeLandPermit !== undefined && { paidBeforeLandPermit }),
    ...(acquisitionDate !== undefined && { acquisitionDate }),
    ...(registrationDate !== undefined && { registrationDate }),
    ...(salePrice !== undefined && { salePrice }),
    ...(regionCode !== undefined && { regionCode }),
    ...(isOver85m2 !== undefined && { isOver85m2 }),
    ...(loanCommitment !== undefined && { loanCommitment }),
    ...(defenseFund !== undefined && { defenseFund }),
    ...(hasDefenseFund !== undefined && { hasDefenseFund }),
    ...(ownedHouseCount !== undefined && {
      ownedHouseCount: ownedHouseCount === 0 ? 0 : ownedHouseCount,
    }),
    ...(isFirstTime !== undefined && { isFirstTime }),
  };
}

function parseLoanScheduleHandoff(
  value: unknown
): LoanScheduleHandoffPayload | null {
  if (!isRecord(value)) return null;

  const { principal, annualRate, termMonths, repaymentMethod } = value;
  if (
    !isAmount(principal) ||
    principal === 0 ||
    !Number.isSafeInteger(principal) ||
    !isAmount(annualRate) ||
    annualRate > 100 ||
    !Number.isInteger(termMonths) ||
    typeof termMonths !== 'number' ||
    termMonths < 1 ||
    termMonths > 600 ||
    !isOneOf(repaymentMethod, REPAYMENT_METHODS)
  ) {
    return null;
  }

  return {
    principal,
    annualRate,
    termMonths,
    repaymentMethod,
  };
}

function parseRentalYieldHandoff(
  value: unknown
): RentalYieldHandoffPayload | null {
  if (!isRecord(value)) return null;
  const { purchasePrice, acquisitionCosts, regionCode } = value;
  if (
    !isAmount(purchasePrice) ||
    purchasePrice === 0 ||
    !Number.isSafeInteger(purchasePrice) ||
    !isAmount(acquisitionCosts) ||
    !Number.isSafeInteger(acquisitionCosts)
  )
    return null;
  return {
    purchasePrice,
    acquisitionCosts,
    ...(typeof regionCode === 'string' &&
      /^\d{5}$/.test(regionCode) && { regionCode }),
  };
}

function parseAffordableBudget(value: unknown): AffordableBudgetHandoff | null {
  if (!isRecord(value)) return null;
  const { regionCode, buyer, heldCashWon, annualIncomeWon } = value;
  if (
    typeof regionCode !== 'string' ||
    !/^\d{5}$/.test(regionCode) ||
    (buyer !== 'no-house' && buyer !== 'first-time' && buyer !== 'owner')
  )
    return null;
  for (const amount of [heldCashWon, annualIncomeWon]) {
    if (
      amount !== undefined &&
      (!isAmount(amount) ||
        !Number.isSafeInteger(amount) ||
        amount > 999_999_999_999)
    )
      return null;
  }
  return {
    regionCode,
    buyer,
    ...(isAmount(heldCashWon) ? { heldCashWon } : {}),
    ...(isAmount(annualIncomeWon) ? { annualIncomeWon } : {}),
  };
}

function parseApartmentPriceHandoff(
  value: unknown
): ApartmentPriceHandoffPayload | null {
  if (!isRecord(value)) return null;
  const { regionCode, maxPriceWon } = value;
  if (
    typeof regionCode !== 'string' ||
    !/^\d{5}$/.test(regionCode) ||
    !isAmount(maxPriceWon) ||
    maxPriceWon === 0 ||
    !Number.isSafeInteger(maxPriceWon)
  )
    return null;
  return { regionCode, maxPriceWon };
}

function parseApartmentReportHandoff(
  value: unknown
): ApartmentReportHandoffPayload | null {
  if (!isRecord(value)) return null;

  const {
    complexName,
    address,
    regionCode,
    exclusiveAreaM2,
    purchasePriceWon,
    priceSourceLabel,
    priceModified,
    isSampleData,
    estimatedMonthlyManagementFeeWon,
    managementFeeReferenceMonth,
    managementFeeStatus,
    ownedHouseCount,
    isFirstTime,
    acquisitionTaxReliefType,
    heldCashWon,
    annualIncomeWon,
    desiredLoanWon,
    annualRate,
    termMonths,
    repaymentMethod,
  } = value;

  if (
    typeof regionCode !== 'string' ||
    regionCode.trim() === '' ||
    !isAmount(purchasePriceWon) ||
    typeof priceSourceLabel !== 'string' ||
    priceSourceLabel.trim() === '' ||
    typeof priceModified !== 'boolean' ||
    typeof isSampleData !== 'boolean' ||
    !isOptionalNonEmptyString(complexName) ||
    !isOptionalNonEmptyString(address) ||
    !isOptionalAmount(exclusiveAreaM2) ||
    !isOptionalAmount(estimatedMonthlyManagementFeeWon) ||
    !isOptionalNonEmptyString(managementFeeReferenceMonth) ||
    (managementFeeStatus !== undefined &&
      !isOneOf(managementFeeStatus, MANAGEMENT_FEE_STATUSES)) ||
    !isOptionalNonNegativeInteger(ownedHouseCount) ||
    !isOptionalBoolean(isFirstTime) ||
    (acquisitionTaxReliefType !== undefined &&
      !isOneOf(acquisitionTaxReliefType, ACQUISITION_TAX_RELIEF_TYPES)) ||
    !isOptionalAmount(heldCashWon) ||
    !isOptionalAmount(annualIncomeWon) ||
    !isOptionalAmount(desiredLoanWon) ||
    !isOptionalAmount(annualRate) ||
    !isOptionalNonNegativeInteger(termMonths) ||
    (repaymentMethod !== undefined &&
      !isOneOf(repaymentMethod, REPAYMENT_METHODS))
  ) {
    return null;
  }

  return {
    ...(complexName !== undefined && { complexName: complexName.trim() }),
    ...(address !== undefined && { address: address.trim() }),
    regionCode: regionCode.trim(),
    ...(exclusiveAreaM2 !== undefined && { exclusiveAreaM2 }),
    purchasePriceWon,
    priceSourceLabel: priceSourceLabel.trim(),
    priceModified,
    isSampleData,
    ...(estimatedMonthlyManagementFeeWon !== undefined && {
      estimatedMonthlyManagementFeeWon,
    }),
    ...(managementFeeReferenceMonth !== undefined && {
      managementFeeReferenceMonth: managementFeeReferenceMonth.trim(),
    }),
    ...(managementFeeStatus !== undefined && { managementFeeStatus }),
    ...(ownedHouseCount !== undefined && { ownedHouseCount }),
    ...(isFirstTime !== undefined && { isFirstTime }),
    ...(acquisitionTaxReliefType !== undefined && { acquisitionTaxReliefType }),
    ...(heldCashWon !== undefined && { heldCashWon }),
    ...(annualIncomeWon !== undefined && { annualIncomeWon }),
    ...(desiredLoanWon !== undefined && { desiredLoanWon }),
    ...(annualRate !== undefined && { annualRate }),
    ...(termMonths !== undefined && { termMonths }),
    ...(repaymentMethod !== undefined && { repaymentMethod }),
  };
}

function getSessionStorage(): Storage | null {
  // Node.js 25+ 서버에도 전역 sessionStorage가 있고 요청끼리 공유되므로 window로 판별한다.
  if (typeof window === 'undefined') return null;

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function removeEntry(storage: Storage, key: HandoffKey): void {
  try {
    storage.removeItem(key);
  } catch {
    // 지우지 못해도 다음 읽기에서 다시 검증한다.
  }
}

function parseEntry<K extends HandoffKey>(
  key: K,
  raw: string
): HandoffValues[K] | null {
  const entry: unknown = JSON.parse(raw);
  const schema = SCHEMAS[key];

  if (
    !isRecord(entry) ||
    entry.version !== schema.version ||
    !isAmount(entry.savedAt)
  ) {
    return null;
  }

  const age = Date.now() - entry.savedAt;
  if (age < 0 || age >= MAX_AGE_MS) return null;

  return schema.parse(entry.value);
}

/**
 * 같은 탭의 다른 도구가 읽을 값을 저장하고 성공 여부를 반환한다.
 * 실패하면 이전 값도 지워서 다음 도구가 오래된 값을 읽지 않게 한다.
 */
export function writeHandoff<K extends HandoffKey>(
  key: K,
  value: HandoffValues[K]
): boolean {
  const storage = getSessionStorage();
  if (!storage) return false;

  const schema = SCHEMAS[key];
  const parsed = schema.parse(value);

  if (parsed) {
    try {
      storage.setItem(
        key,
        JSON.stringify({
          version: schema.version,
          savedAt: Date.now(),
          value: parsed,
        })
      );
      return true;
    } catch {
      // 용량 초과나 저장소 차단은 아래에서 실패로 처리한다.
    }
  }

  removeEntry(storage, key);
  return false;
}

/**
 * 저장한 지 30분이 안 된 올바른 값만 반환한다. 성공한 읽기는 값을 지우지 않고,
 * 만료됐거나 잘못된 항목은 지운 뒤 null을 반환한다.
 */
export function readHandoff<K extends HandoffKey>(
  key: K
): HandoffValues[K] | null {
  const storage = getSessionStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;

    const value = parseEntry(key, raw);
    if (value) return value;
  } catch {
    // 깨진 JSON과 저장소 오류는 값이 없는 것으로 처리한다.
  }

  removeEntry(storage, key);
  return null;
}

/**
 * 저장한 지 30분이 안 된 올바른 값을 읽고, 읽은 뒤에는 sessionStorage에서 즉시 삭제한다.
 * 만료됐거나 잘못된 항목도 삭제한 뒤 null을 반환한다.
 */
export function consumeHandoff<K extends HandoffKey>(
  key: K
): HandoffValues[K] | null {
  const storage = getSessionStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;

    const value = parseEntry(key, raw);
    removeEntry(storage, key);
    return value;
  } catch {
    // 깨진 JSON과 저장소 오류는 값이 없는 것으로 처리한다.
    removeEntry(storage, key);
    return null;
  }
}

/**
 * 지정한 전달 대기값 키만 sessionStorage에서 제거한다.
 */
export function clearHandoff(key: HandoffKey): boolean {
  const storage = getSessionStorage();
  if (!storage) return false;

  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * 등록된 모든 화면 간 전달 대기값을 sessionStorage에서 제거한다.
 * sessionStorage.clear()는 호출하지 않는다.
 */
export function clearAllHandoffs(): boolean {
  const storage = getSessionStorage();
  if (!storage) return false;

  let allCleared = true;
  for (const key of Object.keys(SCHEMAS) as HandoffKey[]) {
    try {
      storage.removeItem(key);
    } catch {
      allCleared = false;
    }
  }
  return allCleared;
}
