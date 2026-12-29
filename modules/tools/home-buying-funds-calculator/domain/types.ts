/**
 * 주택 매수 필요자금 계산기 타입 정의
 */

export type CalculationStage =
  | 'contract'
  | 'loan'
  | 'balance'
  | 'registration'
  | 'move';

export type CostCategory =
  | 'public'
  | 'loan-registration'
  | 'practical'
  | 'other';

export type CalculationMode = 'auto' | 'auto-adjusted' | 'manual';

/** `review`는 입력 조건이 서로 맞지 않아 금액을 그대로 쓰면 안 되는 상태다. */
export type Confidence = 'high' | 'medium' | 'low' | 'review';

export interface CostBreakdownItem {
  id: string;
  stage: CalculationStage;
  category: CostCategory;
  label: string;
  amount: number;
  calculationMode: CalculationMode;
  confidence: Confidence;
  note?: string;
  formula?: string;
}

export type PurchaseType = 'resale' | 'presale';

export type ContractStampTaxShareMode = 'full' | 'half';

export type AcquisitionTaxReliefType =
  | 'none'
  | 'first-time'
  | 'newborn'
  | 'manual';

export interface HomeBuyingInput {
  // 기본 정보
  purchaseType?: PurchaseType; // 'resale': 매매 아파트, 'presale': 분양 아파트
  salePrice: number; // 매매가 (분양 시 주택가격)
  balconyExtensionFee?: number; // 분양 아파트: 발코니 확장비
  optionFee?: number; // 분양 아파트: 옵션비용
  loanAmount: number;
  currentCash: number;
  isCurrentCashEntered?: boolean; // 보유 현금을 직접 입력했는지 (0원과 미입력 구분)
  downPaymentRatio: number;
  hasDefenseFund: boolean; // 방공제 적용 여부
  hasDownPaymentPaid: boolean; // (레거시 URL 호환) 계약금 지불 여부
  paidDownPayment?: number; // 이미 납부한 계약금
  paidOptionAmount?: number; // 이미 납부한 옵션 금액
  paidInterimPayments?: number[]; // 이미 납부한 중도금 (1차 ~ n차)

  // 세금/규제 정보
  isAdjustedArea: boolean;
  houseCount: number;
  isOver85m2: boolean;
  isFirstTime: boolean; // (하위 호환) 생애최초 여부
  acquisitionTaxReliefType?: AcquisitionTaxReliefType; // 취득세 감면 유형
  manualAcquisitionTaxRelief?: number; // 직접 입력 취득세 감면액 (원)
  isTempTwoHouse: boolean;
  isHeavyTaxExcluded?: boolean; // 지방세법 시행령 제28조의2 중과 제외 주택(저가주택 등)
  standardPrice: number;
  regionCode?: string; // 법정동코드 앞 5자리 (시·군·구). 지정 시 조정대상지역·방공제·국민주택채권 지역을 자동 도출
  regionalType: 'seoul' | 'overconcentration' | 'metro' | 'other'; // 지역 구분 (방공제 및 국민주택채권 계산용, regionCode 미지정 시 fallback)
  paidBeforeLandPermit?: boolean;
  acquisitionDate?: string; // 잔금일(취득일, YYYY-MM-DD)
  registrationDate?: string; // 소유권 이전등기 예정일(선택, YYYY-MM-DD)

  // 실무 비용 프리셋
  brokerageFeePreset: 'auto' | 'manual';
  includeBrokerageVat?: boolean; // 자동 계산 시 중개보수 부가세 10% 포함 여부 (기본 true)
  lawyerFeePreset: 'auto' | 'manual';
  contractStampTaxShare?: ContractStampTaxShareMode; // 매매계약서 인지세 부담 방식 (기본 'full': 실무 관행 매수인 전액)
  nationalHousingBondDiscountRatePercent?: number; // 국민주택채권 즉시매도 할인율(%, 기본 14)
  cleaningFeePreset: 'none' | 'basic' | 'premium' | 'manual';
  movingFeePreset: 'small' | 'medium' | 'large' | 'manual';
  interiorFeePreset: 'none' | 'basic' | 'standard' | 'premium' | 'manual';

  // 직접 입력값
  manualAcquisitionTax?: number;
  manualLocalEducationTax?: number;
  manualRuralSpecialTax?: number;
  manualRegistrationTax?: number;
  manualNationalHousingBond?: number;
  manualBrokerageFee?: number;
  manualLawyerFee?: number;
  manualManagementDeposit?: number;
  manualCleaningFee?: number;
  manualMovingFee?: number;
  manualInteriorFee?: number;
  manualDefenseFundAmount?: number; // 방공제 금액 (소액임차보증금 우선변제 기준)

  // 고급 옵션
  contingencyRatio: number;
}

export interface HomeBuyingResult {
  totalRequiredEquity: number;
  minRequiredCash: number;
  recommendedCash: number;
  cashWithoutLoan: number;
  cashGap: number;
  /** 실제 받는 대출금이 취득가액을 넘는 금액 (정상 조건이면 0) */
  loanExcessAmount: number;
  /** 계약금과 대출금의 합이 취득가액을 넘는 금액 (정상 조건이면 0) */
  balanceExcessAmount: number;
  breakdown: CostBreakdownItem[];
}

export interface FlowChartNode {
  stage: CalculationStage;
  label: string;
  amount: number;
  isOptional: boolean;
}
