import type { SharedFieldKey, SharedFieldValueMap } from './schema.ts';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REGION_CODE_PATTERN = /^\d{5}$/;
const REPAYMENT_METHODS = new Set([
  'equal-payment',
  'equal-principal',
  'lump-sum',
]);

export interface NormalizeWonOptions {
  allowZero?: boolean;
}

export function normalizeWonAmount(
  value: unknown,
  options: NormalizeWonOptions = {}
): number | null {
  const { allowZero = false } = options;
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (!Number.isSafeInteger(value)) return null;
  if (allowZero ? value < 0 : value <= 0) return null;
  return value;
}

export function normalizeAnnualRate(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < 0 || value > 100) return null;
  return Math.round(value * 10000) / 10000;
}

export function normalizeMonths(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  if (value <= 0 || value > 1200) return null;
  return value;
}

export function yearsToMonths(years: unknown): number | null {
  if (typeof years !== 'number' || !Number.isInteger(years)) return null;
  if (years <= 0 || years > 100) return null;
  return years * 12;
}

export function monthsToExactYears(months: unknown): number | null {
  const normalized = normalizeMonths(months);
  if (normalized === null || normalized % 12 !== 0) return null;
  return normalized / 12;
}

export function normalizeAreaM2(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value <= 0 || value > 100_000) return null;
  return Math.round(value * 10000) / 10000;
}

export function normalizeIsoDate(value: unknown): string | null {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return value;
}

export function normalizeBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

export function normalizeRegionCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return REGION_CODE_PATTERN.test(trimmed) ? trimmed : null;
}

function normalizeNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeNonNegativeInteger(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null;
  }
  return value;
}

export function validateSharedFieldValue<K extends SharedFieldKey>(
  key: K,
  value: unknown
): SharedFieldValueMap[K] | null {
  switch (key) {
    case 'purchase.priceWon':
    case 'loan.desiredAmountWon':
    case 'lease.jeonseDepositWon':
    case 'lease.monthlyDepositWon':
      return normalizeWonAmount(value, { allowZero: false }) as
        | SharedFieldValueMap[K]
        | null;

    case 'lease.monthlyRentWon':
    case 'loan.dsr.annualIncomeWon':
    case 'policyLoan.householdIncomeWon':
    case 'policyLoan.applicantIncomeWon':
    case 'policyLoan.netAssetsWon':
      return normalizeWonAmount(value, { allowZero: true }) as
        | SharedFieldValueMap[K]
        | null;

    case 'purchase.regionCode':
    case 'lease.regionCode':
      return normalizeRegionCode(value) as SharedFieldValueMap[K] | null;

    case 'purchase.isOver85m2':
    case 'subscription.isHouseholder':
      return normalizeBoolean(value) as SharedFieldValueMap[K] | null;

    case 'purchase.acquisitionDate':
    case 'purchase.registrationDate':
    case 'lease.balanceDate':
    case 'subscription.noticeDate':
    case 'tax.contractDate':
      return normalizeIsoDate(value) as SharedFieldValueMap[K] | null;

    case 'purchase.exclusiveAreaM2':
      return normalizeAreaM2(value) as SharedFieldValueMap[K] | null;

    case 'loan.newMortgage.annualRate':
    case 'savings.annualRate':
    case 'savings.customTaxRate':
      return normalizeAnnualRate(value) as SharedFieldValueMap[K] | null;

    case 'loan.newMortgage.termMonths':
    case 'savings.periodMonths':
      return normalizeMonths(value) as SharedFieldValueMap[K] | null;

    case 'loan.newMortgage.repaymentMethod':
      return (
        typeof value === 'string' && REPAYMENT_METHODS.has(value) ? value : null
      ) as SharedFieldValueMap[K] | null;

    case 'policyLoan.applicantAge':
    case 'policyLoan.childrenCount':
      return normalizeNonNegativeInteger(value) as
        | SharedFieldValueMap[K]
        | null;

    case 'policyLoan.maritalStatus':
    case 'savings.interestType':
    case 'savings.taxType':
      return normalizeNonEmptyString(value) as SharedFieldValueMap[K] | null;

    default:
      return null;
  }
}
