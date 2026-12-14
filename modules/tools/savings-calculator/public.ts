export { SAVINGS_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  calculateDeposit,
  calculateInstallment,
  INTEREST_TYPE_LABELS,
  TAX_RATES,
  TAX_TYPE_LABELS,
} from './domain/savings-calculation.ts';
export type {
  DepositCalculationResult,
  InstallmentCalculationResult,
  InterestType,
  MonthlyInterestItem,
  TaxType,
} from './domain/savings-calculation.ts';
export {
  DEPOSIT_CALCULATOR_PARAM_KEYS,
  DEPOSIT_QUERY_PARSERS,
  INSTALLMENT_CALCULATOR_PARAM_KEYS,
  INSTALLMENT_QUERY_PARSERS,
  SAVINGS_SHARE_QUERY_KEYS,
  buildDepositShareUrl,
  buildInstallmentShareUrl,
} from './domain/query-parsers.ts';
export type {
  DepositQueryState,
  InstallmentQueryState,
} from './domain/query-parsers.ts';
