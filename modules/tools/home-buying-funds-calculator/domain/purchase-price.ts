/**
 * 매매 아파트 vs 분양 아파트(주택가격 + 발코니 확장비 + 옵션비용) 취득가액 정규화
 */

import type { PurchaseType } from './types.ts';

export interface PurchasePriceInput {
  purchaseType?: PurchaseType;
  salePrice: number;
  balconyExtensionFee?: number;
  optionFee?: number;
}

export interface PurchasePriceSummary {
  purchaseType: PurchaseType;
  isPresale: boolean;
  basePrice: number;
  balconyExtensionFee: number;
  optionFee: number;
  totalPrice: number;
}

function normalizeNonNegativeWon(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.floor(value);
}

/**
 * 매매/분양 유형에 따른 총 취득가액을 계산한다.
 * 분양 아파트는 주택가격(분양가) + 발코니 확장비 + 옵션비용을 합산해 취득가액으로 사용한다.
 */
export function resolvePurchasePrice(
  input: PurchasePriceInput
): PurchasePriceSummary {
  const purchaseType: PurchaseType =
    input.purchaseType === 'presale' ? 'presale' : 'resale';
  const isPresale = purchaseType === 'presale';
  const basePrice = normalizeNonNegativeWon(input.salePrice);
  const balconyExtensionFee = isPresale
    ? normalizeNonNegativeWon(input.balconyExtensionFee)
    : 0;
  const optionFee = isPresale ? normalizeNonNegativeWon(input.optionFee) : 0;

  return {
    purchaseType,
    isPresale,
    basePrice,
    balconyExtensionFee,
    optionFee,
    totalPrice: basePrice + balconyExtensionFee + optionFee,
  };
}
