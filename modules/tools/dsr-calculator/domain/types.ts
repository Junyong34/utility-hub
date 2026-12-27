import type { RepaymentMethod } from '../../loan-calculator/public.ts';

export type DsrPolicyVersion =
  keyof typeof import('./policies.ts').DSR_POLICY_PRESETS;

export type DsrLenderGroup = 'bank';

export type DsrLoanType = 'mortgage' | 'credit';

export type DsrRateType = 'fixed' | 'variable' | 'mixed' | 'periodic';

export type DsrRegionType = 'capital' | 'local' | 'none';

export interface DsrLoanInput {
  id: string;
  name: string;
  loanType: DsrLoanType;
  balance: number;
  annualRate: number;
  termMonths: number;
  repaymentMethod: RepaymentMethod;
  rateType: DsrRateType;
  regionType: DsrRegionType;
  introductoryPeriodMonths?: number;
}

export interface DsrPolicyContext {
  policyVersion: DsrPolicyVersion;
  lenderGroup: DsrLenderGroup;
  existingLoans: DsrLoanInput[];
  newLoan: DsrLoanInput;
}

export interface DsrPolicyPreset {
  version: DsrPolicyVersion;
  label: string;
  /** 시행 첫날과 마지막 날(한국 날짜, YYYY-MM-DD, 양 끝 포함) */
  effectiveFrom: string;
  effectiveTo: string;
  checkedAt: string;
  sources: readonly { label: string; url: string }[];
  regulatoryLimit: number;
  generalStressRateFloor: number;
  capitalMortgageStressRateFloor: number;
  creditThreshold: number;
  defaultStageFactor: number;
  localMortgageStageFactor: number;
  localMortgageNote: string;
}

export interface DsrPolicySelection {
  preset: DsrPolicyPreset;
  /** 조회한 날짜를 시행 기간에 포함하는 프리셋이 없으면 true */
  isOutdated: boolean;
  effectiveFrom: string;
  effectiveTo: string;
}

export interface ResolvedDsrPolicy {
  version: DsrPolicyVersion;
  label: string;
  regulatoryLimit: number;
  baseStressRate: number;
  stageFactor: number;
  rateTypeFactor: number;
  appliedStressRate: number;
  stressRateReason: string;
  notes: string[];
}

export interface AnnualDebtService {
  annualPrincipal: number;
  annualInterest: number;
  totalAnnualDebtService: number;
  paymentMonths: number;
}

export interface DsrCalculationInput {
  annualIncome: number;
  policyContext: DsrPolicyContext;
  existingLoans: DsrLoanInput[];
  newLoan: DsrLoanInput;
}

export interface MaxLoanEstimate {
  maxLoanAmount: number;
  availableAnnualDebtService: number;
  stressedAnnualDebtService: number;
}

export interface MaxPrincipalByDsr {
  principal: number;
  appliedStressRate: number;
  policyVersion: DsrPolicyVersion;
}

export interface DsrCalculationResult {
  currentDsr: number;
  stressedDsr: number;
  regulatoryLimit: number;
  remainingCapacity: number;
  existingAnnualDebtService: number;
  currentAnnualDebtService: number;
  stressedAnnualDebtService: number;
  currentNewLoanDebtService: AnnualDebtService;
  stressedNewLoanDebtService: AnnualDebtService;
  existingLoanDebtServices: Array<
    AnnualDebtService & { loanId: string; name: string }
  >;
  policy: ResolvedDsrPolicy;
  maxLoanEstimate: MaxLoanEstimate;
}
