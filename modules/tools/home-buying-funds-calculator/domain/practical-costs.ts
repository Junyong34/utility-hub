/**
 * 주택 매수 관련 실무 비용 계산 함수
 */

import type { HomeBuyingInput } from './types.ts';
import {
  LAWYER_FEE_BRACKETS,
  LAWYER_AGENCY_AND_EXPENSE_FEE,
  LAWYER_VAT_RATE,
  COURT_REGISTRATION_STAMP_FEE,
  CLEANING_FEE_PRESETS,
  MOVING_FEE_PRESETS,
  INTERIOR_FEE_PRESETS,
  MANAGEMENT_DEPOSIT_DEFAULT,
} from './presets.ts';

export interface LawyerFeeBreakdown {
  baseFee: number;
  agencyFee: number;
  vat: number;
  courtStampFee: number;
  totalFee: number;
}

/**
 * 대한법무사협회 보수기준 기반 법무사 비용 상세 산출
 */
export function calculateLawyerFeeBreakdown(
  salePrice: number
): LawyerFeeBreakdown {
  if (!Number.isFinite(salePrice) || salePrice <= 0) {
    return {
      baseFee: 0,
      agencyFee: 0,
      vat: 0,
      courtStampFee: 0,
      totalFee: 0,
    };
  }

  const normalizedPrice = Math.floor(salePrice);
  const bracket =
    LAWYER_FEE_BRACKETS.find(item => normalizedPrice <= item.max) ??
    LAWYER_FEE_BRACKETS[LAWYER_FEE_BRACKETS.length - 1];

  const baseFee =
    bracket.base +
    Math.floor(
      ((normalizedPrice - bracket.threshold) * bracket.per10000) / 10_000
    );
  const agencyFee = LAWYER_AGENCY_AND_EXPENSE_FEE;
  const vat = Math.floor((baseFee + agencyFee) * LAWYER_VAT_RATE);
  const courtStampFee = COURT_REGISTRATION_STAMP_FEE;

  return {
    baseFee,
    agencyFee,
    vat,
    courtStampFee,
    totalFee: baseFee + agencyFee + vat + courtStampFee,
  };
}

/**
 * 법무사 비용 계산
 * 대한법무사협회 보수기준(기본보수 + 대행·실비 + 부가세 10% + 등기증지) 적용
 */
export function calculateLawyerFee(salePrice: number): number {
  return calculateLawyerFeeBreakdown(salePrice).totalFee;
}

/**
 * 청소 비용 계산
 */
export function calculateCleaningFee(
  preset: HomeBuyingInput['cleaningFeePreset']
): number {
  if (preset === 'none' || preset === 'manual') return 0;
  return CLEANING_FEE_PRESETS[preset];
}

/**
 * 이사 비용 계산
 */
export function calculateMovingFee(
  preset: HomeBuyingInput['movingFeePreset']
): number {
  if (preset === 'manual') return 0;
  return MOVING_FEE_PRESETS[preset];
}

/**
 * 인테리어 비용 계산 (30평대/전용 84㎡ 시공 범위별 정액 추정치)
 */
export function calculateInteriorFee(
  _salePrice: number,
  preset: HomeBuyingInput['interiorFeePreset']
): number {
  if (preset === 'none' || preset === 'manual') return 0;
  return INTERIOR_FEE_PRESETS[preset];
}

/**
 * 관리비예치금 계산
 */
export function calculateManagementDeposit(): number {
  return MANAGEMENT_DEPOSIT_DEFAULT;
}
