export { AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export { calculateAffordableHomePrice } from './domain/calculation.ts';
export type {
  AffordableHomePriceInput,
  AffordableHomePriceResult,
  AffordablePriceTier,
  BuyerType,
  ExistingDebt,
  LoanLimitReason,
} from './domain/calculation.ts';
