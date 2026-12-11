const MAX_AGE_MS = 30 * 60 * 1000;

const LOAN_TYPES = ['mortgage', 'credit'] as const;
const REPAYMENT_METHODS = [
  'equal-payment',
  'equal-principal',
  'lump-sum',
] as const;
const RATE_TYPES = ['fixed', 'variable', 'mixed', 'periodic'] as const;
const REGION_TYPES = ['capital', 'local', 'none'] as const;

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

export interface HandoffValues {
  'zento:loan-handoff:v1': LoanHandoff;
}

export type HandoffKey = keyof HandoffValues;

type HandoffSchemas = {
  [K in HandoffKey]: {
    version: number;
    parse: (value: unknown) => HandoffValues[K] | null;
  };
};

const SCHEMAS: HandoffSchemas = {
  'zento:loan-handoff:v1': { version: 1, parse: parseLoanHandoff },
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
