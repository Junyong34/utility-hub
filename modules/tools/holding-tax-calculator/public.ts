export { HOLDING_TAX_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  HOLDING_TAX_POLICY,
  HOLDING_TAX_SCHEDULE_2027,
} from './domain/policies.ts';
export {
  calculateHoldingTax,
  type HoldingTaxInput,
  type HoldingTaxProperty,
  type HoldingTaxUnit,
  type HoldingTaxResult,
} from './domain/calculation.ts';
