export { ACQUISITION_TAX_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export { ACQUISITION_TAX_POLICY } from './domain/policies.ts';
export {
  HOUSES_AFTER_OPTIONS,
  buildHomeBuyingFundsHandoffPath,
  calculateAcquisitionTaxBreakdown,
  isValidIsoDateString,
  mapHousesAfterToOwnedHouseCount,
  toHomeBuyingTaxInput,
  type AcquisitionTaxInput,
  type AcquisitionTaxResult,
  type HousesAfterPurchase,
} from './domain/calculation.ts';
