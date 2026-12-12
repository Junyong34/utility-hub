export { HOME_BUYING_FUNDS_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  BROKERAGE_FEE_RATES,
  BUYER_STAMP_TAX_SHARE,
  CLEANING_FEE_PRESETS,
  CONTRACT_STAMP_TAX_RATES,
  DEFAULT_CONTINGENCY_RATIO,
  DEFAULT_DOWN_PAYMENT_RATIO,
  DEFAULT_STANDARD_PRICE_RATIO,
  INTERIOR_FEE_PRESETS,
  LAWYER_FEE_PRESETS,
  MANAGEMENT_DEPOSIT_DEFAULT,
  MOVING_FEE_PRESETS,
  NATIONAL_HOUSING_BOND_DISCOUNT_RATE,
  NATIONAL_HOUSING_BOND_RATES,
  STAMP_TAX_RATES,
} from './domain/presets.ts';
export {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE,
  FIRST_TIME_RELIEF_LIMIT,
  NEWBORN_RELIEF_LIMIT,
  RELIEF_PRICE_CAP,
  calculateAcquisitionTax,
  calculateContractStampTax,
  calculateBaseAcquisitionTax,
  calculateDefenseFundAmount,
  calculateLocalEducationTax,
  calculateLocalEducationTaxBase,
  calculateNationalHousingBond,
  calculateNationalHousingBondBreakdown,
  calculateRegistrationTax,
  calculateRuralSpecialTax,
  calculateStampTax,
  calculateStandardHomeAcquisitionTax,
  getHeavyAcquisitionTaxRate,
  isNationalHousingBondMetro,
  resolveAcquisitionTaxRelief,
  resolveAcquisitionTaxReliefType,
  type AcquisitionTaxReliefSummary,
  type NationalHousingBondBreakdown,
} from './domain/taxes.ts';
export {
  getAcquisitionTaxDeadline,
  type AcquisitionTaxDeadline,
  type AcquisitionTaxDeadlineInput,
  type AcquisitionTaxDeadlineRule,
} from './domain/acquisition-tax-deadline.ts';
export {
  calculateBrokerageFee,
  type BrokerageFeeInput,
  type BrokerageFeeNotImplemented,
  type BrokerageFeeOk,
  type BrokerageFeeResult,
  type JeonseBrokerageFeeInput,
  type MonthlyBrokerageFeeInput,
  type SaleBrokerageFeeInput,
} from './domain/brokerage-fee.ts';
export {
  calculateCleaningFee,
  calculateInteriorFee,
  calculateLawyerFee,
  calculateManagementDeposit,
  calculateMovingFee,
} from './domain/practical-costs.ts';
export {
  calculateHomeBuyingFunds,
  generateFlowChartNodes,
  sumHomeAcquisitionCosts,
} from './domain/calculation.ts';
export {
  summarizePaidAmounts,
  type PaidAmountsInput,
  type PaidAmountsSummary,
} from './domain/paid-amounts.ts';
export {
  resolvePurchasePrice,
  type PurchasePriceInput,
  type PurchasePriceSummary,
} from './domain/purchase-price.ts';
export type {
  AcquisitionTaxReliefType,
  CalculationMode,
  CalculationStage,
  Confidence,
  CostBreakdownItem,
  CostCategory,
  FlowChartNode,
  HomeBuyingInput,
  HomeBuyingResult,
  PurchaseType,
} from './domain/types.ts';
