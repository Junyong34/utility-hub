export { AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export { calculateAffordableHomePrice } from './domain/calculation.ts';
export {
  formatAffordableDefaultRateHint,
  resolveAffordableDefaultRateInfo,
} from './domain/default-rate-info.ts';
export type {
  AffordableDefaultRateInfo,
  DefaultRateSourceKind,
} from './domain/default-rate-info.ts';
export type {
  AffordableHomePriceInput,
  AffordableHomePriceResult,
  AffordablePriceTier,
  BuyerType,
  ExistingDebt,
  LoanLimitReason,
} from './domain/calculation.ts';
