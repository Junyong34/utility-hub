export { RENT_TAX_CREDIT_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  isRentTaxCreditYear,
  RENT_TAX_CREDIT_POLICY,
  RENT_TAX_CREDIT_SOURCES,
} from './domain/policies.ts';
export { calculateRentTaxCredit } from './domain/calculation.ts';
export type {
  RentTaxCreditResult,
  RentTaxHousehold,
  RentTaxIncome,
} from './domain/calculation.ts';
