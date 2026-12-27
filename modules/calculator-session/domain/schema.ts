export const CALCULATOR_SESSION_STORAGE_KEY = 'zento:calculator-session:v1';
export const CALCULATOR_SESSION_VERSION = 1;

export const LEGACY_DRAFT_STORAGE_KEYS = [
  'zento:dsr-draft:v1',
  'zento:funds-draft:v1',
] as const;

export const CALCULATOR_TOOL_IDS = [
  'home-hero',
  'affordable-home-price-calculator',
  'home-buying-funds-calculator',
  'acquisition-tax-calculator',
  'brokerage-fee-calculator',
  'pyeong-calculator',
  'rental-yield-calculator',
  'mortgage-limit-calculator',
  'dsr-calculator',
  'loan-calculator',
  'purchase-policy-loan-eligibility',
  'jeonse-policy-loan-eligibility',
  'rent-conversion-calculator',
  'jeonse-guarantee-calculator',
  'rent-tax-credit-calculator',
  'subscription-priority-checker',
  'subscription-score-calculator',
  'gift-tax-calculator',
  'inheritance-tax-calculator',
  'capital-gains-tax-calculator',
  'holding-tax-calculator',
  'savings-calculator',
  'moving-truck-calculator',
  'jeonse-vs-purchase-calculator',
  'mortgage-refinance-calculator',
] as const;

export type CalculatorToolId = (typeof CALCULATOR_TOOL_IDS)[number];

export const CALCULATOR_TOOL_LABELS: Record<CalculatorToolId, string> = {
  'home-hero': '홈 간편 계산',
  'affordable-home-price-calculator': '살 수 있는 집값 계산기',
  'home-buying-funds-calculator': '주택 구입 비용 계산기',
  'acquisition-tax-calculator': '취득세 계산기',
  'brokerage-fee-calculator': '중개보수 계산기',
  'pyeong-calculator': '평수·평당가 계산기',
  'rental-yield-calculator': '임대수익률 계산기',
  'mortgage-limit-calculator': '주담대 한도 계산기',
  'dsr-calculator': 'DSR 계산기',
  'loan-calculator': '대출 이자 계산기',
  'purchase-policy-loan-eligibility': '구입 정책대출 자격',
  'jeonse-policy-loan-eligibility': '전세 정책대출 자격',
  'rent-conversion-calculator': '전월세 전환율 계산기',
  'jeonse-guarantee-calculator': '전세보증보험 계산기',
  'rent-tax-credit-calculator': '월세 세액공제 계산기',
  'subscription-priority-checker': '청약 1순위 확인',
  'subscription-score-calculator': '청약 가점 계산기',
  'gift-tax-calculator': '증여세 계산기',
  'inheritance-tax-calculator': '상속세 계산기',
  'capital-gains-tax-calculator': '양도소득세 계산기',
  'holding-tax-calculator': '보유세 계산기',
  'savings-calculator': '예적금 이자 계산기',
  'moving-truck-calculator': '3D 이삿짐 톤수 계산기',
  'jeonse-vs-purchase-calculator': '전세와 매매 비용 비교',
  'mortgage-refinance-calculator': '주담대 갈아타기 계산기',
};

export interface SharedFieldValueMap {
  'purchase.priceWon': number;
  'purchase.regionCode': string;
  'purchase.isOver85m2': boolean;
  'purchase.acquisitionDate': string;
  'purchase.registrationDate': string;
  'purchase.exclusiveAreaM2': number;
  'loan.newMortgage.annualRate': number;
  'loan.newMortgage.termMonths': number;
  'loan.newMortgage.repaymentMethod':
    | 'equal-payment'
    | 'equal-principal'
    | 'lump-sum';
  'loan.desiredAmountWon': number;
  'loan.dsr.annualIncomeWon': number;
  'lease.jeonseDepositWon': number;
  'lease.monthlyDepositWon': number;
  'lease.monthlyRentWon': number;
  'lease.regionCode': string;
  'lease.balanceDate': string;
  'policyLoan.householdIncomeWon': number;
  'policyLoan.applicantIncomeWon': number;
  'policyLoan.netAssetsWon': number;
  'policyLoan.applicantAge': number;
  'policyLoan.maritalStatus': string;
  'policyLoan.childrenCount': number;
  'subscription.noticeDate': string;
  'subscription.isHouseholder': boolean;
  'tax.contractDate': string;
  'savings.periodMonths': number;
  'savings.annualRate': number;
  'savings.interestType': string;
  'savings.taxType': string;
  'savings.customTaxRate': number;
}

export type SharedFieldKey = keyof SharedFieldValueMap;

export type FieldProvenance =
  | 'user-input'
  | 'user-applied'
  | 'auto-filled'
  | 'user-cleared'
  | 'default';

export interface SharedFieldEntry<K extends SharedFieldKey = SharedFieldKey> {
  value: SharedFieldValueMap[K];
  sourceTool: CalculatorToolId;
  sourceMode?: string;
  seq: number;
  updatedAt: number;
}

export interface ToolFieldMeta {
  provenance: FieldProvenance;
  sourceTool?: CalculatorToolId;
  appliedSeq?: number;
  dismissedSeq?: number;
}

export type DraftFieldValue = string | number | boolean | null | number[];

export interface ToolDraftEntry {
  toolId: CalculatorToolId;
  mode: string;
  values: Record<string, DraftFieldValue>;
  fields: Record<string, ToolFieldMeta>;
  resetAtSeq?: number;
  updatedAt: number;
}

export type SharedFieldRegistry = {
  [K in SharedFieldKey]?: SharedFieldEntry<K>;
};

export interface CalculatorSessionState {
  version: typeof CALCULATOR_SESSION_VERSION;
  generation: number;
  seq: number;
  shared: SharedFieldRegistry;
  drafts: Record<string, ToolDraftEntry>;
}
