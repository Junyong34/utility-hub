export { GIFT_TAX_BRACKETS, GIFT_TAX_POLICY } from './domain/policies.ts';
export { GIFT_TAX_CALCULATOR_MANIFEST } from './domain/manifest.ts';
export {
  calculateGiftTax,
  isAncestor,
  type PriorGift,
  type GiftRelationship,
  type GiftTaxResult,
} from './domain/calculation.ts';
