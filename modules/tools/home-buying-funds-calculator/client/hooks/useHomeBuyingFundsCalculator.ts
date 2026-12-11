/**
 * 주택 매수 필요자금 계산기 상태 관리 훅
 */

'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveHousingRegion } from '@/modules/housing-region/public';
import {
  stripSensitiveParamsFromCurrentUrl,
  trackGaEvent,
} from '@/shared/client/analytics';
import { consumeHandoff, readHandoff } from '@/shared/client/session-handoff';
import {
  calculateHomeBuyingFunds,
  type HomeBuyingInput,
  type HomeBuyingResult,
} from '../../public';
import {
  DEFAULT_PERSONAL_AMOUNTS_STATE,
  NON_SENSITIVE_FUNDS_QUERY_PARSERS,
  SENSITIVE_FUNDS_QUERY_KEYS,
  buildHomeBuyingShareUrl,
  parsePersonalAmountsDraft,
  parseSensitiveFundsFromSearchParams,
  resolveOwnedHouseCount,
  type HomeBuyingCalculatorState,
  type HomeBuyingPersonalAmountsState,
} from './parsers';

const FUNDS_DRAFT_STORAGE_KEY = 'zento:funds-draft:v1';
const SENSITIVE_KEY_SET = new Set<string>(SENSITIVE_FUNDS_QUERY_KEYS);

const CLEARABLE_NULLABLE_KEYS = [
  'acquisitionDate',
  'registrationDate',
  'manualAcquisitionTax',
  'manualLocalEducationTax',
  'manualRuralSpecialTax',
  'manualRegistrationTax',
  'manualNationalHousingBond',
  'manualBrokerageFee',
  'manualLawyerFee',
  'manualManagementDeposit',
  'manualCleaningFee',
  'manualMovingFee',
  'manualInteriorFee',
  'manualDefenseFundAmount',
] as const;

function readFundsDraft(): HomeBuyingPersonalAmountsState | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(FUNDS_DRAFT_STORAGE_KEY);
    if (raw === null) return null;

    const parsed = parsePersonalAmountsDraft(raw);
    if (!parsed) {
      window.sessionStorage.removeItem(FUNDS_DRAFT_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveFundsDraft(next: HomeBuyingPersonalAmountsState): void {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.setItem(
      FUNDS_DRAFT_STORAGE_KEY,
      JSON.stringify({ version: 1, value: next })
    );
  } catch {
    // 저장소 용량 초과나 차단 시 조용히 무시한다.
  }
}

function clearFundsDraft(): void {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.removeItem(FUNDS_DRAFT_STORAGE_KEY);
  } catch {
    // 저장소 접근 실패 시 조용히 무시한다.
  }
}

export function useHomeBuyingFundsCalculator() {
  const [urlState, setUrlState] = useQueryStates(
    NON_SENSITIVE_FUNDS_QUERY_PARSERS,
    {
      history: 'replace',
      shallow: true,
    }
  );

  const [personalAmounts, setPersonalAmounts] =
    useState<HomeBuyingPersonalAmountsState>(DEFAULT_PERSONAL_AMOUNTS_STATE);

  const didHydrateRef = useRef(false);
  const entrySourceRef = useRef<'home-hero' | 'handoff' | 'direct'>('direct');
  const hasTrackedCalculationRef = useRef(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || didHydrateRef.current || typeof window === 'undefined') {
        return;
      }
      didHydrateRef.current = true;

      const searchParams = new URLSearchParams(window.location.search);
      const { patch: urlSensitivePatch, hasSensitiveParams } =
        parseSensitiveFundsFromSearchParams(searchParams);

      const hasExplicitSalePrice = searchParams.has('salePrice');
      const hasExplicitLoanAmount = searchParams.has('loanAmount');
      const hasExplicitRegionCode = searchParams.has('regionCode');
      const hasExplicitOwnedHouseCount =
        searchParams.has('ownedHouseCount') || searchParams.has('houseCount');
      const hasExplicitIsFirstTime = searchParams.has('isFirstTime');
      const hasExplicitDefenseFund =
        searchParams.has('hasDefenseFund') ||
        searchParams.has('manualDefenseFundAmount');

      const fundsHandoff = consumeHandoff('zento:funds-handoff:v1');
      const hasFundsHandoffValues =
        fundsHandoff !== null && Object.keys(fundsHandoff).length > 0;
      const loanHandoff = hasFundsHandoffValues
        ? null
        : readHandoff('zento:loan-handoff:v1');

      const urlPatch: Record<string, unknown> = {};
      let nextPersonal: HomeBuyingPersonalAmountsState | null = null;

      if (hasSensitiveParams) {
        nextPersonal = {
          ...DEFAULT_PERSONAL_AMOUNTS_STATE,
          ...urlSensitivePatch,
        };
      }

      if (hasFundsHandoffValues && fundsHandoff) {
        entrySourceRef.current =
          fundsHandoff.loanCommitment === undefined &&
          fundsHandoff.ownedHouseCount === undefined &&
          fundsHandoff.hasDefenseFund === undefined &&
          fundsHandoff.isFirstTime === undefined
            ? 'home-hero'
            : 'handoff';
        if (!nextPersonal) {
          nextPersonal = { ...DEFAULT_PERSONAL_AMOUNTS_STATE };
        }
        if (!hasExplicitSalePrice && fundsHandoff.salePrice !== undefined) {
          nextPersonal.salePrice = fundsHandoff.salePrice;
        }
        if (
          !hasExplicitLoanAmount &&
          fundsHandoff.loanCommitment !== undefined
        ) {
          nextPersonal.loanAmount = fundsHandoff.loanCommitment;
        }
        if (!hasExplicitRegionCode && fundsHandoff.regionCode !== undefined) {
          const resolved = resolveHousingRegion(fundsHandoff.regionCode);
          if (resolved) {
            urlPatch.regionCode = fundsHandoff.regionCode;
            urlPatch.isAdjustedArea = resolved.isTaxAdjusted;
            urlPatch.regionalType = resolved.defenseFundZone;
          }
        }
        if (
          !hasExplicitOwnedHouseCount &&
          fundsHandoff.ownedHouseCount !== undefined
        ) {
          urlPatch.ownedHouseCount = fundsHandoff.ownedHouseCount;
          urlPatch.houseCount = null;
        }
        if (!hasExplicitIsFirstTime && fundsHandoff.isFirstTime !== undefined) {
          urlPatch.isFirstTime = fundsHandoff.isFirstTime;
        }
        if (!hasExplicitDefenseFund) {
          if (fundsHandoff.hasDefenseFund !== undefined) {
            urlPatch.hasDefenseFund = fundsHandoff.hasDefenseFund;
            if (!fundsHandoff.hasDefenseFund) {
              nextPersonal.manualDefenseFundAmount = null;
            } else if (fundsHandoff.defenseFund !== undefined) {
              nextPersonal.manualDefenseFundAmount =
                fundsHandoff.defenseFund > 0 ? fundsHandoff.defenseFund : null;
            }
          } else if (fundsHandoff.defenseFund !== undefined) {
            if (fundsHandoff.defenseFund > 0) {
              urlPatch.hasDefenseFund = true;
              nextPersonal.manualDefenseFundAmount = fundsHandoff.defenseFund;
            } else {
              urlPatch.hasDefenseFund = false;
              nextPersonal.manualDefenseFundAmount = null;
            }
          }
        }
      } else if (
        !hasExplicitLoanAmount &&
        loanHandoff &&
        loanHandoff.loanCommitment !== undefined
      ) {
        entrySourceRef.current = 'handoff';
        if (!nextPersonal) {
          nextPersonal = readFundsDraft() ?? {
            ...DEFAULT_PERSONAL_AMOUNTS_STATE,
          };
        }
        nextPersonal.loanAmount = loanHandoff.loanCommitment;
        if (!hasExplicitDefenseFund && loanHandoff.defenseFund !== undefined) {
          if (loanHandoff.defenseFund > 0) {
            urlPatch.hasDefenseFund = true;
            nextPersonal.manualDefenseFundAmount = loanHandoff.defenseFund;
          } else {
            urlPatch.hasDefenseFund = false;
            nextPersonal.manualDefenseFundAmount = null;
          }
        }
      } else if (!hasSensitiveParams) {
        const draft = readFundsDraft();
        if (draft) {
          nextPersonal = draft;
        }
      }

      if (hasSensitiveParams) {
        stripSensitiveParamsFromCurrentUrl(SENSITIVE_FUNDS_QUERY_KEYS);
      }

      if (nextPersonal) {
        setPersonalAmounts(nextPersonal);
        saveFundsDraft(nextPersonal);
      }

      if (Object.keys(urlPatch).length > 0) {
        setUrlState(urlPatch);
      }
    });

    return () => {
      active = false;
    };
  }, [setUrlState]);

  const state: HomeBuyingCalculatorState = useMemo(
    () => ({
      ...urlState,
      ...personalAmounts,
    }),
    [urlState, personalAmounts]
  );

  const input: HomeBuyingInput = useMemo(() => {
    const resolvedRegion = state.regionCode
      ? resolveHousingRegion(state.regionCode)
      : null;

    return {
      purchaseType: state.purchaseType,
      salePrice: state.salePrice,
      balconyExtensionFee: state.balconyExtensionFee,
      optionFee: state.optionFee,
      loanAmount: state.loanAmount,
      currentCash: state.currentCash,
      downPaymentRatio: state.downPaymentRatio,
      hasDefenseFund: state.hasDefenseFund,
      hasDownPaymentPaid: state.hasDownPaymentPaid,
      paidDownPayment: state.paidDownPayment,
      paidOptionAmount: state.paidOptionAmount,
      paidInterimPayments: state.paidInterimPayments,
      isAdjustedArea: resolvedRegion
        ? resolvedRegion.isTaxAdjusted
        : state.isAdjustedArea,
      houseCount: resolveOwnedHouseCount(state),
      isHeavyTaxExcluded: state.isHeavyTaxExcluded,
      isOver85m2: state.isOver85m2,
      isFirstTime: state.isFirstTime,
      acquisitionTaxReliefType: state.acquisitionTaxReliefType ?? undefined,
      manualAcquisitionTaxRelief: state.manualAcquisitionTaxRelief,
      isTempTwoHouse: state.isTempTwoHouse,
      standardPrice: state.standardPrice,
      regionCode: state.regionCode ?? undefined,
      regionalType: resolvedRegion
        ? resolvedRegion.defenseFundZone
        : (state.regionalType as
            | 'seoul'
            | 'overconcentration'
            | 'metro'
            | 'other'),
      acquisitionDate: state.acquisitionDate ?? undefined,
      registrationDate: state.registrationDate ?? undefined,
      brokerageFeePreset: state.brokerageFeePreset as 'auto' | 'manual',
      lawyerFeePreset: state.lawyerFeePreset as 'auto' | 'manual',
      cleaningFeePreset: state.cleaningFeePreset as
        | 'none'
        | 'basic'
        | 'premium'
        | 'manual',
      movingFeePreset: state.movingFeePreset as
        | 'small'
        | 'medium'
        | 'large'
        | 'manual',
      interiorFeePreset: state.interiorFeePreset as
        | 'none'
        | 'basic'
        | 'standard'
        | 'premium'
        | 'manual',
      manualAcquisitionTax: state.manualAcquisitionTax ?? undefined,
      manualLocalEducationTax: state.manualLocalEducationTax ?? undefined,
      manualRuralSpecialTax: state.manualRuralSpecialTax ?? undefined,
      manualRegistrationTax: state.manualRegistrationTax ?? undefined,
      manualNationalHousingBond: state.manualNationalHousingBond ?? undefined,
      manualBrokerageFee: state.manualBrokerageFee ?? undefined,
      manualLawyerFee: state.manualLawyerFee ?? undefined,
      manualManagementDeposit: state.manualManagementDeposit ?? undefined,
      manualCleaningFee: state.manualCleaningFee ?? undefined,
      manualMovingFee: state.manualMovingFee ?? undefined,
      manualInteriorFee: state.manualInteriorFee ?? undefined,
      manualDefenseFundAmount: state.manualDefenseFundAmount ?? undefined,
      contingencyRatio: state.contingencyRatio,
    };
  }, [state]);

  const result: HomeBuyingResult = useMemo(
    () => calculateHomeBuyingFunds(input),
    [input]
  );

  useEffect(() => {
    if (input.salePrice > 0 && !hasTrackedCalculationRef.current) {
      hasTrackedCalculationRef.current = true;
      trackGaEvent('tool_calculation_complete', {
        tool_id: 'home-buying-funds-calculator',
        entry_source: entrySourceRef.current,
      });
    }
  }, [input.salePrice]);

  const applyPatch = useCallback(
    (patch: Record<string, unknown>) => {
      const urlPatch: Record<string, unknown> = {};
      const personalPatch: Partial<HomeBuyingPersonalAmountsState> = {};

      for (const [key, value] of Object.entries(patch)) {
        if (SENSITIVE_KEY_SET.has(key)) {
          (personalPatch as Record<string, unknown>)[key] = value;
        } else {
          urlPatch[key] = value;
        }
      }

      if (Object.keys(personalPatch).length > 0) {
        setPersonalAmounts(prev => {
          const next: HomeBuyingPersonalAmountsState = {
            ...prev,
            ...personalPatch,
          };
          saveFundsDraft(next);
          return next;
        });
      }

      if (Object.keys(urlPatch).length > 0) {
        setUrlState(urlPatch);
      }
    },
    [setUrlState]
  );

  const setState = useCallback(
    (patch: Partial<HomeBuyingCalculatorState>) => {
      applyPatch(patch as Record<string, unknown>);
    },
    [applyPatch]
  );

  const reset = useCallback(() => {
    clearFundsDraft();
    setPersonalAmounts(DEFAULT_PERSONAL_AMOUNTS_STATE);
    setUrlState({
      purchaseType: 'resale',
      downPaymentRatio: 10,
      hasDefenseFund: false,
      hasDownPaymentPaid: false,
      isAdjustedArea: false,
      houseCount: null,
      ownedHouseCount: null,
      isHeavyTaxExcluded: false,
      isOver85m2: false,
      isFirstTime: false,
      acquisitionTaxReliefType: null,
      isTempTwoHouse: false,
      regionCode: null,
      regionalType: 'seoul',
      acquisitionDate: null,
      registrationDate: null,
      brokerageFeePreset: 'auto',
      lawyerFeePreset: 'auto',
      cleaningFeePreset: 'none',
      movingFeePreset: 'small',
      interiorFeePreset: 'none',
      contingencyRatio: 5,
    });
  }, [setUrlState]);

  // 화면의 houseCount는 '현재 보유 주택 수'라서 새 query(ownedHouseCount)에 쓰고 예전 query는 지운다.
  const updateInput = useCallback(
    (updates: Partial<HomeBuyingInput>) => {
      const { houseCount, ...rest } = updates;
      const nextPatch: Record<string, unknown> = { ...rest };

      if (houseCount !== undefined) {
        nextPatch.ownedHouseCount = houseCount;
        nextPatch.houseCount = null;
      }

      if ('regionCode' in rest) {
        if (!rest.regionCode) {
          nextPatch.regionCode = null;
        } else {
          const resolved = resolveHousingRegion(rest.regionCode);
          if (resolved) {
            nextPatch.isAdjustedArea = resolved.isTaxAdjusted;
            nextPatch.regionalType = resolved.defenseFundZone;
          }
        }
      }

      for (const clearableKey of CLEARABLE_NULLABLE_KEYS) {
        if (clearableKey in rest && rest[clearableKey] === undefined) {
          nextPatch[clearableKey] = null;
        }
      }

      applyPatch(nextPatch);
    },
    [applyPatch]
  );

  const buildShareUrl = useCallback(() => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '/tools/home-buying-funds-calculator';
    return buildHomeBuyingShareUrl(state, baseUrl);
  }, [state]);

  const shareUrl = useMemo(() => buildHomeBuyingShareUrl(state), [state]);

  return {
    input,
    result,
    state,
    setState,
    updateInput,
    reset,
    shareUrl,
    buildShareUrl,
  };
}
