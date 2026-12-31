/**
 * 주택 매수 필요자금 계산기 상태 관리 훅
 */

'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
  type SuggestionGroupItem,
} from '@/modules/calculator-session/client';
import {
  CALCULATOR_TOOL_LABELS,
  applySuggestedField,
  clearToolField,
  commitToolField,
  detectSharePreviewEntry,
  dismissSuggestion,
  getDraftKey,
  recordAutoFilledField,
  resetSingleTool,
  resolveFieldHydration,
  resolvePurchasePairHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import {
  getHousingRegionLabel,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import { consumeHandoff, readHandoff } from '@/shared/client/session-handoff';
import {
  useCalculationCompleteEvent,
  type CalculatorEntrySource,
} from '@/shared/client/use-calculation-complete-event';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT,
  DEFAULT_STANDARD_PRICE_RATIO,
  calculateHomeBuyingFunds,
  resolvePurchasePrice,
  type HomeBuyingInput,
  type HomeBuyingResult,
} from '../../public';
import {
  ALL_FUNDS_QUERY_PARSERS,
  DEFAULT_NON_SENSITIVE_FUNDS_STATE,
  DEFAULT_PERSONAL_AMOUNTS_STATE,
  NON_SENSITIVE_FUNDS_QUERY_PARSERS,
  SENSITIVE_FUNDS_QUERY_KEYS,
  buildHomeBuyingShareUrl,
  parseNonSensitiveFundsFromSearchParams,
  parsePersonalAmountsDraft,
  parseSensitiveFundsFromSearchParams,
  resolveOwnedHouseCount,
  type HomeBuyingCalculatorState,
  type HomeBuyingPersonalAmountsState,
} from './parsers';

const TOOL_ID: CalculatorToolId = 'home-buying-funds-calculator';
const FUNDS_DRAFT_STORAGE_KEY = 'zento:funds-draft:v1';
const SENSITIVE_KEY_SET = new Set<string>(SENSITIVE_FUNDS_QUERY_KEYS);
const ALL_FUNDS_PARAM_KEYS = Object.keys(ALL_FUNDS_QUERY_PARSERS);

const SHARED_RESALE_FIELD_KEYS = {
  salePrice: 'purchase.priceWon',
  regionCode: 'purchase.regionCode',
  isOver85m2: 'purchase.isOver85m2',
  acquisitionDate: 'purchase.acquisitionDate',
  registrationDate: 'purchase.registrationDate',
} as const satisfies Record<string, SharedFieldKey>;

type SharedFundsFieldName = keyof typeof SHARED_RESALE_FIELD_KEYS;

export type FundsAutoFilledFields = Partial<
  Record<SharedFundsFieldName, CalculatorToolId>
>;

type FundsSuggestionsMap = {
  [K in SharedFundsFieldName]?: FieldSuggestion<
    (typeof SHARED_RESALE_FIELD_KEYS)[K]
  >;
};

/** 주소에 싣지 않고 개인 초안에만 저장하는 상태 */
const PERSONAL_FLAG_KEYS = new Set<string>([
  'paidBeforeLandPermit',
  'isCurrentCashEntered',
]);

const TAX_DATE_FIELDS = ['acquisitionDate', 'registrationDate'] as const;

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

const RESET_URL_PATCH = {
  purchaseType: 'resale' as const,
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
  regionalType: 'seoul' as const,
  acquisitionDate: null,
  registrationDate: null,
  brokerageFeePreset: 'auto' as const,
  includeBrokerageVat: true,
  lawyerFeePreset: 'auto' as const,
  contractStampTaxShare: 'full' as const,
  bondDiscountRate: DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT,
  cleaningFeePreset: 'none' as const,
  movingFeePreset: 'small' as const,
  interiorFeePreset: 'none' as const,
  contingencyRatio: 5,
};

function estimateStandardPrice(totalPrice: number): number {
  return totalPrice > 0
    ? Math.floor(totalPrice * DEFAULT_STANDARD_PRICE_RATIO)
    : 0;
}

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

function stripShareFlagFromCurrentUrl(): void {
  stripSensitiveParamsFromCurrentUrl(['share', ...SENSITIVE_FUNDS_QUERY_KEYS]);
}

function buildInputFromState(
  state: HomeBuyingCalculatorState
): HomeBuyingInput {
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
    isCurrentCashEntered: state.isCurrentCashEntered,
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
    paidBeforeLandPermit: state.paidBeforeLandPermit,
    acquisitionDate: state.acquisitionDate ?? undefined,
    registrationDate: state.registrationDate ?? undefined,
    brokerageFeePreset: state.brokerageFeePreset as 'auto' | 'manual',
    includeBrokerageVat: state.includeBrokerageVat,
    lawyerFeePreset: state.lawyerFeePreset as 'auto' | 'manual',
    contractStampTaxShare: state.contractStampTaxShare,
    nationalHousingBondDiscountRatePercent: state.bondDiscountRate,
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
}

// 같은 탭을 새로고침할 때 내부 계산 상태를 공유 링크로 해석하지 않는다.
function rememberFundsUrlSearch(search: string, generation: number): void {
  updateCalculatorSession(state => {
    const key = getDraftKey(TOOL_ID, 'default');
    const prevDraft = state.drafts[key];
    if (prevDraft?.values.__lastUrlSearch === search) return state;
    return {
      ...state,
      drafts: {
        ...state.drafts,
        [key]: {
          toolId: TOOL_ID,
          mode: 'default',
          values: {
            ...(prevDraft?.values ?? {}),
            __lastUrlSearch: search,
          },
          fields: prevDraft?.fields ?? {},
          ...(prevDraft?.resetAtSeq !== undefined
            ? { resetAtSeq: prevDraft.resetAtSeq }
            : {}),
          updatedAt: Date.now(),
        },
      },
    };
  }, generation);
}

export function useHomeBuyingFundsCalculator() {
  const [urlState, setQueryStates] = useQueryStates(
    NON_SENSITIVE_FUNDS_QUERY_PARSERS,
    {
      history: 'replace',
      shallow: true,
    }
  );

  const [personalAmounts, setPersonalAmounts] =
    useState<HomeBuyingPersonalAmountsState>(DEFAULT_PERSONAL_AMOUNTS_STATE);
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewState, setPreviewState] =
    useState<HomeBuyingCalculatorState | null>(null);
  const [autoFilledFields, setAutoFilledFields] =
    useState<FundsAutoFilledFields>({});
  const [suggestions, setSuggestions] = useState<FundsSuggestionsMap>({});
  const [sessionGeneration, setSessionGeneration] = useState<number>(0);
  const [isStandardPriceManual, setIsStandardPriceManual] = useState(false);

  const didHydrateRef = useRef(false);
  const entrySourceRef = useRef<CalculatorEntrySource>('direct');
  const [hasEdited, setHasEdited] = useState(false);
  const generationRef = useRef(0);
  const explicitPreviewKeysRef = useRef<Set<SharedFundsFieldName>>(new Set());
  const purchaseTypeRef = useRef<'resale' | 'presale'>('resale');

  const setUrlState = useCallback(
    (patch: Parameters<typeof setQueryStates>[0]) => {
      const { generation } = readCalculatorSession();
      // nuqs 상태는 주소를 쓰기 전에 갱신되므로, 배치가 끝난 쿼리를 기록한다.
      void setQueryStates(patch).then(searchParams => {
        const search = searchParams.toString();
        rememberFundsUrlSearch(search ? `?${search}` : '', generation);
      });
    },
    [setQueryStates]
  );

  const setStandardPriceManualMode = useCallback((manual: boolean) => {
    setIsStandardPriceManual(manual);
  }, []);

  const hydrateNormalSession = useCallback(
    (options?: {
      initialUrlPatch?: Record<string, unknown>;
      initialPersonal?: HomeBuyingPersonalAmountsState | null;
      skipAutoFill?: boolean;
      resetUrlDefaults?: boolean;
    }) => {
      const initialSession = readCalculatorSession();
      generationRef.current = initialSession.generation;
      setSessionGeneration(initialSession.generation);

      const nextUrlPatch: Record<string, unknown> = {
        ...(options?.initialUrlPatch ?? {}),
      };
      const legacyDraft = readFundsDraft();
      const nextPersonal: HomeBuyingPersonalAmountsState =
        options?.initialPersonal
          ? { ...options.initialPersonal }
          : legacyDraft
            ? { ...legacyDraft }
            : { ...DEFAULT_PERSONAL_AMOUNTS_STATE };

      const mode =
        (nextUrlPatch.purchaseType as 'resale' | 'presale' | undefined) ??
        (initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values
          .purchaseType as 'resale' | 'presale' | undefined) ??
        'resale';
      purchaseTypeRef.current = mode;
      if (nextUrlPatch.purchaseType === undefined && mode !== 'resale') {
        nextUrlPatch.purchaseType = mode;
      }

      // 비민감 필드 초안 복원 (공유 미리보기에서 복귀할 때도 복원되도록)
      const defaultDraftValues =
        initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};
      const resaleDraftValues =
        initialSession.drafts[getDraftKey(TOOL_ID, 'resale')]?.values ?? {};

      for (const [k, v] of Object.entries(defaultDraftValues)) {
        if (k.startsWith('__')) continue;
        if (nextUrlPatch[k] === undefined && v !== undefined) {
          nextUrlPatch[k] = v;
        }
      }

      const nextAutoFilled: FundsAutoFilledFields = {};
      const nextSuggestions: FundsSuggestionsMap = {};
      let nextSession: CalculatorSessionState = initialSession;
      let sessionChanged = false;

      if (mode === 'resale' && !options?.skipAutoFill) {
        // 1~2. salePrice + regionCode (같은 매매 흐름 쌍으로 충돌 검사)
        const hasLegacyPrice =
          legacyDraft !== null && legacyDraft.salePrice > 0;
        const { price: priceRes, region: regionRes } =
          resolvePurchasePairHydration(nextSession, {
            toolId: TOOL_ID,
            mode: 'resale',
            priceFieldName: 'salePrice',
            regionFieldName: 'regionCode',
            priceCurrentValue: nextPersonal.salePrice,
            regionCurrentValue:
              (resaleDraftValues.regionCode as string | undefined) ?? undefined,
          });

        if (
          priceRes.action === 'keep-draft' &&
          typeof priceRes.draftValue === 'number'
        ) {
          if (!options?.initialPersonal) {
            nextPersonal.salePrice = priceRes.draftValue;
          }
          if (
            priceRes.draftProvenance === 'auto-filled' &&
            priceRes.draftSourceTool
          ) {
            nextAutoFilled.salePrice = priceRes.draftSourceTool;
          }
          if (priceRes.suggestion) {
            nextSuggestions.salePrice = priceRes.suggestion;
          }
        } else if (
          priceRes.action === 'auto-fill' &&
          priceRes.sharedEntry &&
          !hasLegacyPrice &&
          !options?.initialPersonal
        ) {
          nextPersonal.salePrice = priceRes.sharedEntry.value;
          nextAutoFilled.salePrice = priceRes.sharedEntry.sourceTool;
          nextSession = recordAutoFilledField(nextSession, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'salePrice',
            value: priceRes.sharedEntry.value,
            sourceTool: priceRes.sharedEntry.sourceTool,
            appliedSeq: priceRes.sharedEntry.seq,
          });
          sessionChanged = true;
        } else if (priceRes.suggestion) {
          nextSuggestions.salePrice = priceRes.suggestion;
        }

        if (
          regionRes.action === 'keep-draft' &&
          typeof regionRes.draftValue === 'string'
        ) {
          if (nextUrlPatch.regionCode === undefined) {
            const resolved = resolveHousingRegion(regionRes.draftValue);
            if (resolved) {
              nextUrlPatch.regionCode = regionRes.draftValue;
              nextUrlPatch.isAdjustedArea = resolved.isTaxAdjusted;
              nextUrlPatch.regionalType = resolved.defenseFundZone;
            }
          }
          if (
            regionRes.draftProvenance === 'auto-filled' &&
            regionRes.draftSourceTool
          ) {
            nextAutoFilled.regionCode = regionRes.draftSourceTool;
          }
          if (regionRes.suggestion) {
            nextSuggestions.regionCode = regionRes.suggestion;
          }
        } else if (
          regionRes.action === 'auto-fill' &&
          regionRes.sharedEntry &&
          nextUrlPatch.regionCode === undefined
        ) {
          const resolved = resolveHousingRegion(regionRes.sharedEntry.value);
          if (resolved) {
            nextUrlPatch.regionCode = regionRes.sharedEntry.value;
            nextUrlPatch.isAdjustedArea = resolved.isTaxAdjusted;
            nextUrlPatch.regionalType = resolved.defenseFundZone;
            nextAutoFilled.regionCode = regionRes.sharedEntry.sourceTool;
            nextSession = recordAutoFilledField(nextSession, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'regionCode',
              value: regionRes.sharedEntry.value,
              sourceTool: regionRes.sharedEntry.sourceTool,
              appliedSeq: regionRes.sharedEntry.seq,
            });
            sessionChanged = true;
          }
        } else if (regionRes.suggestion) {
          nextSuggestions.regionCode = regionRes.suggestion;
        }

        // 3. isOver85m2
        const areaRes = resolveFieldHydration(nextSession, {
          toolId: TOOL_ID,
          mode: 'resale',
          fieldName: 'isOver85m2',
          sharedKey: 'purchase.isOver85m2',
          policy: 'auto',
        });
        if (
          areaRes.action === 'keep-draft' &&
          typeof areaRes.draftValue === 'boolean'
        ) {
          if (nextUrlPatch.isOver85m2 === undefined) {
            nextUrlPatch.isOver85m2 = areaRes.draftValue;
          }
          if (
            areaRes.draftProvenance === 'auto-filled' &&
            areaRes.draftSourceTool
          ) {
            nextAutoFilled.isOver85m2 = areaRes.draftSourceTool;
          }
          if (areaRes.suggestion)
            nextSuggestions.isOver85m2 = areaRes.suggestion;
        } else if (
          areaRes.action === 'auto-fill' &&
          areaRes.sharedEntry &&
          nextUrlPatch.isOver85m2 === undefined
        ) {
          nextUrlPatch.isOver85m2 = areaRes.sharedEntry.value;
          nextAutoFilled.isOver85m2 = areaRes.sharedEntry.sourceTool;
          nextSession = recordAutoFilledField(nextSession, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'isOver85m2',
            value: areaRes.sharedEntry.value,
            sourceTool: areaRes.sharedEntry.sourceTool,
            appliedSeq: areaRes.sharedEntry.seq,
          });
          sessionChanged = true;
        } else if (areaRes.suggestion) {
          nextSuggestions.isOver85m2 = areaRes.suggestion;
        }

        // 4. acquisitionDate & registrationDate
        for (const dateField of nextPersonal.paidBeforeLandPermit
          ? []
          : TAX_DATE_FIELDS) {
          const sharedKey = SHARED_RESALE_FIELD_KEYS[dateField];
          const dateRes = resolveFieldHydration(nextSession, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: dateField,
            sharedKey,
            policy: 'auto',
          });
          if (
            dateRes.action === 'keep-draft' &&
            (typeof dateRes.draftValue === 'string' ||
              dateRes.draftValue === null)
          ) {
            if (nextUrlPatch[dateField] === undefined) {
              nextUrlPatch[dateField] = dateRes.draftValue;
            }
            if (
              dateRes.draftProvenance === 'auto-filled' &&
              dateRes.draftSourceTool
            ) {
              nextAutoFilled[dateField] = dateRes.draftSourceTool;
            }
            if (dateRes.suggestion) {
              nextSuggestions[dateField] = dateRes.suggestion as never;
            }
          } else if (
            dateRes.action === 'auto-fill' &&
            dateRes.sharedEntry &&
            nextUrlPatch[dateField] === undefined
          ) {
            nextUrlPatch[dateField] = dateRes.sharedEntry.value;
            nextAutoFilled[dateField] = dateRes.sharedEntry.sourceTool;
            nextSession = recordAutoFilledField(nextSession, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: dateField,
              value: dateRes.sharedEntry.value,
              sourceTool: dateRes.sharedEntry.sourceTool,
              appliedSeq: dateRes.sharedEntry.seq,
            });
            sessionChanged = true;
          } else if (dateRes.suggestion) {
            nextSuggestions[dateField] = dateRes.suggestion as never;
          }
        }
      }

      if (nextPersonal.paidBeforeLandPermit) {
        if (!nextPersonal.permitDates) {
          // 기존 초안에는 예외 선택만 저장되어 날짜가 주소에 남아 있을 수 있다.
          const previousDates = parseNonSensitiveFundsFromSearchParams(
            new URLSearchParams(window.location.search)
          );
          nextPersonal.permitDates = {
            acquisitionDate: previousDates.acquisitionDate ?? null,
            registrationDate: previousDates.registrationDate ?? null,
          };
        }
        nextUrlPatch.acquisitionDate = null;
        nextUrlPatch.registrationDate = null;
      }

      if (sessionChanged) {
        updateCalculatorSession(() => nextSession, initialSession.generation);
      }

      const hydratedTotalPrice = resolvePurchasePrice({
        purchaseType: mode,
        salePrice: nextPersonal.salePrice,
        balconyExtensionFee: nextPersonal.balconyExtensionFee,
        optionFee: nextPersonal.optionFee,
      }).totalPrice;
      const estimatedStandard = estimateStandardPrice(hydratedTotalPrice);
      let nextStandardPriceManual = false;
      if (hydratedTotalPrice > 0) {
        if (nextPersonal.standardPrice <= 0) {
          nextPersonal.standardPrice = estimatedStandard;
        } else if (nextPersonal.standardPrice !== estimatedStandard) {
          nextStandardPriceManual = true;
        }
      }
      setStandardPriceManualMode(nextStandardPriceManual);

      setAutoFilledFields(nextAutoFilled);
      setSuggestions(nextSuggestions);
      setPersonalAmounts(nextPersonal);
      if (
        options?.initialPersonal ||
        Object.keys(nextAutoFilled).length > 0 ||
        legacyDraft ||
        (hydratedTotalPrice > 0 && nextPersonal.standardPrice > 0)
      ) {
        saveFundsDraft(nextPersonal);
      }

      const finalUrlPatch = options?.resetUrlDefaults
        ? { ...RESET_URL_PATCH, ...nextUrlPatch }
        : nextUrlPatch;

      if (Object.keys(finalUrlPatch).length > 0) {
        setUrlState(finalUrlPatch);
      }
    },
    [setStandardPriceManualMode, setUrlState]
  );

  // 전역 전체 초기화 또는 bfcache 뒤로 가기 감지
  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        setIsSharePreview(false);
        setPreviewState(null);
        setPersonalAmounts(DEFAULT_PERSONAL_AMOUNTS_STATE);
        setAutoFilledFields({});
        setSuggestions({});
        setStandardPriceManualMode(false);
        clearFundsDraft();
        stripShareFlagFromCurrentUrl();
        setUrlState(RESET_URL_PATCH);
      }
    };

    const unsubscribe = subscribeCalculatorSession(syncOnGenerationChange);
    const onPageShow = () => {
      syncOnGenerationChange(readCalculatorSession());
    };
    window.addEventListener('pageshow', onPageShow);

    return () => {
      unsubscribe();
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [setStandardPriceManualMode, setUrlState]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || didHydrateRef.current || typeof window === 'undefined') {
        return;
      }
      didHydrateRef.current = true;

      const initialSession = readCalculatorSession();
      generationRef.current = initialSession.generation;
      setSessionGeneration(initialSession.generation);

      const searchParams = new URLSearchParams(window.location.search);
      const { patch: urlSensitivePatch, hasSensitiveParams } =
        parseSensitiveFundsFromSearchParams(searchParams);
      const urlNonSensitivePatch =
        parseNonSensitiveFundsFromSearchParams(searchParams);
      const hasExplicitShareFlag = searchParams.get('share') === '1';

      const lastSyncedSearch = initialSession.drafts[
        getDraftKey(TOOL_ID, 'default')
      ]?.values.__lastUrlSearch as string | undefined;
      const isSameTabNuqsRefresh =
        !hasExplicitShareFlag &&
        !hasSensitiveParams &&
        searchParams.size > 0 &&
        searchParams.toString() ===
          new URLSearchParams(lastSyncedSearch).toString();

      const canReadHandoff = !hasExplicitShareFlag && !hasSensitiveParams;
      const fundsHandoff = canReadHandoff
        ? consumeHandoff('zento:funds-handoff:v1')
        : null;
      const hasFundsHandoffValues =
        fundsHandoff !== null && Object.keys(fundsHandoff).length > 0;
      const loanHandoff =
        canReadHandoff && !hasFundsHandoffValues
          ? readHandoff('zento:loan-handoff:v1')
          : null;

      const hasAnyCalculatorParam = ALL_FUNDS_PARAM_KEYS.some(key =>
        searchParams.has(key)
      );
      const hasValidInternalHandoff =
        hasFundsHandoffValues ||
        (!hasAnyCalculatorParam && loanHandoff !== null);

      const shouldOpenSharePreview =
        !isSameTabNuqsRefresh &&
        detectSharePreviewEntry(searchParams, {
          calculatorParamKeys: ALL_FUNDS_PARAM_KEYS,
          hasValidInternalHandoff,
        });

      if (shouldOpenSharePreview) {
        const basePreview: HomeBuyingCalculatorState = {
          ...DEFAULT_NON_SENSITIVE_FUNDS_STATE,
          ...urlNonSensitivePatch,
          ...DEFAULT_PERSONAL_AMOUNTS_STATE,
          ...urlSensitivePatch,
        };
        const previewTotalPrice = resolvePurchasePrice(basePreview).totalPrice;
        const hasManualStandard = searchParams.has('standardPrice');
        setStandardPriceManualMode(hasManualStandard);
        const preview: HomeBuyingCalculatorState = hasManualStandard
          ? basePreview
          : {
              ...basePreview,
              standardPrice: estimateStandardPrice(previewTotalPrice),
            };
        const explicitKeys = new Set<SharedFundsFieldName>();
        if (searchParams.has('salePrice')) explicitKeys.add('salePrice');
        if (searchParams.has('regionCode')) explicitKeys.add('regionCode');
        if (searchParams.has('isOver85m2')) explicitKeys.add('isOver85m2');
        if (searchParams.has('acquisitionDate')) {
          explicitKeys.add('acquisitionDate');
        }
        if (searchParams.has('registrationDate')) {
          explicitKeys.add('registrationDate');
        }
        explicitPreviewKeysRef.current = explicitKeys;

        if (hasSensitiveParams) {
          stripSensitiveParamsFromCurrentUrl(SENSITIVE_FUNDS_QUERY_KEYS);
        }

        setPreviewState(preview);
        setIsSharePreview(true);
        return;
      }

      // 주소 변경이 대기 중인 동안 새로고침해도 내부 진입을 복원한다.
      const acceptedSearch = searchParams.toString();
      rememberFundsUrlSearch(
        acceptedSearch ? `?${acceptedSearch}` : '',
        initialSession.generation
      );

      // 일반 진입 또는 내부 handoff 진입
      const hasExplicitSalePrice = searchParams.has('salePrice');
      const hasExplicitLoanAmount = searchParams.has('loanAmount');
      const hasExplicitRegionCode = searchParams.has('regionCode');
      const hasExplicitOwnedHouseCount =
        searchParams.has('ownedHouseCount') || searchParams.has('houseCount');
      const hasExplicitIsFirstTime = searchParams.has('isFirstTime');
      const hasExplicitDefenseFund =
        searchParams.has('hasDefenseFund') ||
        searchParams.has('manualDefenseFundAmount');

      const urlPatch: Record<string, unknown> = {};
      let handoffPersonal: HomeBuyingPersonalAmountsState | null = null;

      if (hasFundsHandoffValues && fundsHandoff) {
        entrySourceRef.current =
          fundsHandoff.loanCommitment === undefined &&
          fundsHandoff.ownedHouseCount === undefined &&
          fundsHandoff.hasDefenseFund === undefined &&
          fundsHandoff.isFirstTime === undefined
            ? 'home-hero'
            : 'handoff';
        const baseDraft = readFundsDraft();
        handoffPersonal = baseDraft
          ? { ...baseDraft }
          : { ...DEFAULT_PERSONAL_AMOUNTS_STATE };

        if (
          fundsHandoff.paidBeforeLandPermit !== undefined ||
          fundsHandoff.regionCode !== undefined ||
          fundsHandoff.salePrice !== undefined
        ) {
          handoffPersonal.paidBeforeLandPermit =
            fundsHandoff.paidBeforeLandPermit ?? false;
        }
        if (fundsHandoff.paidBeforeLandPermit) {
          handoffPersonal.permitDates = {
            acquisitionDate: fundsHandoff.acquisitionDate ?? null,
            registrationDate: fundsHandoff.registrationDate ?? null,
          };
        }

        if (!hasExplicitSalePrice && fundsHandoff.salePrice !== undefined) {
          handoffPersonal.salePrice = fundsHandoff.salePrice;
        }
        if (
          !hasExplicitLoanAmount &&
          fundsHandoff.loanCommitment !== undefined
        ) {
          handoffPersonal.loanAmount = fundsHandoff.loanCommitment;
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
        if (
          !searchParams.has('isOver85m2') &&
          fundsHandoff.isOver85m2 !== undefined
        ) {
          urlPatch.isOver85m2 = fundsHandoff.isOver85m2;
        }
        if (!hasExplicitDefenseFund) {
          if (fundsHandoff.hasDefenseFund !== undefined) {
            urlPatch.hasDefenseFund = fundsHandoff.hasDefenseFund;
            if (!fundsHandoff.hasDefenseFund) {
              handoffPersonal.manualDefenseFundAmount = null;
            } else if (fundsHandoff.defenseFund !== undefined) {
              handoffPersonal.manualDefenseFundAmount =
                fundsHandoff.defenseFund > 0 ? fundsHandoff.defenseFund : null;
            }
          } else if (fundsHandoff.defenseFund !== undefined) {
            if (fundsHandoff.defenseFund > 0) {
              urlPatch.hasDefenseFund = true;
              handoffPersonal.manualDefenseFundAmount =
                fundsHandoff.defenseFund;
            } else {
              urlPatch.hasDefenseFund = false;
              handoffPersonal.manualDefenseFundAmount = null;
            }
          }
        }

        // 명시적 내부 handoff로 들어온 매매가·소재지·면적·날짜는 계산기 세션 초안에 반영한다.
        updateCalculatorSession(state => {
          let next = state;
          if (fundsHandoff.salePrice && fundsHandoff.salePrice > 0) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'salePrice',
              value: fundsHandoff.salePrice,
              sharedKey: 'purchase.priceWon',
              sharedValue: fundsHandoff.salePrice,
            });
          }
          if (fundsHandoff.regionCode) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'regionCode',
              value: fundsHandoff.regionCode,
              sharedKey: 'purchase.regionCode',
              sharedValue: fundsHandoff.regionCode,
            });
          }
          const resolvedIsOver85m2 =
            urlPatch.isOver85m2 ?? urlNonSensitivePatch.isOver85m2;
          if (resolvedIsOver85m2 !== undefined) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'isOver85m2',
              value: resolvedIsOver85m2 as boolean,
              sharedKey: 'purchase.isOver85m2',
              sharedValue: resolvedIsOver85m2 as boolean,
            });
          }
          if (!fundsHandoff.paidBeforeLandPermit) {
            for (const fieldName of TAX_DATE_FIELDS) {
              const date = urlNonSensitivePatch[fieldName];
              if (date) {
                next = commitToolField(next, {
                  toolId: TOOL_ID,
                  mode: 'resale',
                  fieldName,
                  value: date,
                  sharedKey: SHARED_RESALE_FIELD_KEYS[fieldName],
                  sharedValue: date,
                });
              }
            }
          }
          return next;
        }, initialSession.generation);
      } else if (
        !hasExplicitLoanAmount &&
        loanHandoff &&
        loanHandoff.loanCommitment !== undefined
      ) {
        entrySourceRef.current = 'handoff';
        handoffPersonal = readFundsDraft() ?? {
          ...DEFAULT_PERSONAL_AMOUNTS_STATE,
        };
        handoffPersonal.loanAmount = loanHandoff.loanCommitment;
        if (!hasExplicitDefenseFund && loanHandoff.defenseFund !== undefined) {
          if (loanHandoff.defenseFund > 0) {
            urlPatch.hasDefenseFund = true;
            handoffPersonal.manualDefenseFundAmount = loanHandoff.defenseFund;
          } else {
            urlPatch.hasDefenseFund = false;
            handoffPersonal.manualDefenseFundAmount = null;
          }
        }
      }

      hydrateNormalSession({
        initialUrlPatch: urlPatch,
        initialPersonal: handoffPersonal,
        skipAutoFill: hasFundsHandoffValues,
      });
    });

    return () => {
      active = false;
    };
  }, [hydrateNormalSession, setStandardPriceManualMode, setUrlState]);

  const state: HomeBuyingCalculatorState = useMemo(() => {
    if (isSharePreview && previewState) {
      return previewState;
    }
    return {
      ...urlState,
      ...personalAmounts,
      ...(personalAmounts.paidBeforeLandPermit && personalAmounts.permitDates),
    };
  }, [isSharePreview, previewState, urlState, personalAmounts]);

  const input: HomeBuyingInput = useMemo(
    () => buildInputFromState(state),
    [state]
  );

  const result: HomeBuyingResult = useMemo(
    () => calculateHomeBuyingFunds(input),
    [input]
  );

  useCalculationCompleteEvent({
    toolId: TOOL_ID,
    hasEdited,
    hasResult: input.salePrice > 0,
    entrySourceRef,
  });

  const commitNormalSessionFields = useCallback(
    (patch: Record<string, unknown>, activeMode: 'resale' | 'presale') => {
      updateCalculatorSession(current => {
        let next = current;

        if (patch.purchaseType !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName: 'purchaseType',
            value: patch.purchaseType as string,
          });
        }

        if ('salePrice' in patch) {
          const val = patch.salePrice as number;
          if (activeMode === 'resale') {
            if (val > 0) {
              next = commitToolField(next, {
                toolId: TOOL_ID,
                mode: 'resale',
                fieldName: 'salePrice',
                value: val,
                sharedKey: 'purchase.priceWon',
                sharedValue: val,
              });
            } else {
              next = clearToolField(next, {
                toolId: TOOL_ID,
                mode: 'resale',
                fieldName: 'salePrice',
                emptyValue: 0,
                sharedKey: 'purchase.priceWon',
              });
            }
          } else {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'presale',
              fieldName: 'salePrice',
              value: val,
            });
          }
        }

        if ('regionCode' in patch) {
          const regionVal = patch.regionCode as string | null;
          if (activeMode === 'resale') {
            if (regionVal) {
              next = commitToolField(next, {
                toolId: TOOL_ID,
                mode: 'resale',
                fieldName: 'regionCode',
                value: regionVal,
                sharedKey: 'purchase.regionCode',
                sharedValue: regionVal,
              });
            } else {
              next = clearToolField(next, {
                toolId: TOOL_ID,
                mode: 'resale',
                fieldName: 'regionCode',
                emptyValue: '',
                sharedKey: 'purchase.regionCode',
              });
            }
          } else {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'presale',
              fieldName: 'regionCode',
              value: regionVal ?? '',
            });
          }
        }

        if ('isOver85m2' in patch && activeMode === 'resale') {
          const over85 = Boolean(patch.isOver85m2);
          next = commitToolField(next, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'isOver85m2',
            value: over85,
            sharedKey: 'purchase.isOver85m2',
            sharedValue: over85,
          });
        }

        if ('acquisitionDate' in patch && activeMode === 'resale') {
          const dateVal = patch.acquisitionDate as string | null;
          if (dateVal) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'acquisitionDate',
              value: dateVal,
              sharedKey: 'purchase.acquisitionDate',
              sharedValue: dateVal,
            });
          } else {
            next = clearToolField(next, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'acquisitionDate',
              emptyValue: null,
              sharedKey: 'purchase.acquisitionDate',
            });
          }
        }

        if ('registrationDate' in patch && activeMode === 'resale') {
          const dateVal = patch.registrationDate as string | null;
          if (dateVal) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'registrationDate',
              value: dateVal,
              sharedKey: 'purchase.registrationDate',
              sharedValue: dateVal,
            });
          } else {
            next = clearToolField(next, {
              toolId: TOOL_ID,
              mode: 'resale',
              fieldName: 'registrationDate',
              emptyValue: null,
              sharedKey: 'purchase.registrationDate',
            });
          }
        }

        // 기타 비민감 URL 설정도 내 조건으로 돌아가기 복원을 위해 default 초안에 기록한다.
        for (const [k, v] of Object.entries(patch)) {
          if (
            SENSITIVE_KEY_SET.has(k) ||
            PERSONAL_FLAG_KEYS.has(k) ||
            k === 'salePrice' ||
            k === 'regionCode' ||
            k === 'isOver85m2' ||
            k === 'acquisitionDate' ||
            k === 'registrationDate' ||
            k === 'purchaseType'
          ) {
            continue;
          }
          if (
            v === null ||
            typeof v === 'string' ||
            typeof v === 'number' ||
            typeof v === 'boolean'
          ) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: k,
              value: v,
            });
          }
        }

        return next;
      }, generationRef.current);
    },
    []
  );

  const applyPatch = useCallback(
    (patch: Record<string, unknown>) => {
      setHasEdited(true);
      if (isSharePreview) {
        if (patch.paidBeforeLandPermit === true) {
          stripSensitiveParamsFromCurrentUrl(TAX_DATE_FIELDS);
        }
        setPreviewState(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            ...patch,
          } as HomeBuyingCalculatorState;
        });
        for (const key of Object.keys(patch)) {
          if (key in SHARED_RESALE_FIELD_KEYS) {
            explicitPreviewKeysRef.current.add(key as SharedFundsFieldName);
          }
        }
        return;
      }

      const nextMode =
        (patch.purchaseType as 'resale' | 'presale' | undefined) ??
        purchaseTypeRef.current;
      purchaseTypeRef.current = nextMode;

      const urlPatch: Record<string, unknown> = {};
      const personalPatch: Partial<HomeBuyingPersonalAmountsState> = {};

      for (const [key, value] of Object.entries(patch)) {
        if (SENSITIVE_KEY_SET.has(key) || PERSONAL_FLAG_KEYS.has(key)) {
          (personalPatch as Record<string, unknown>)[key] = value;
        } else {
          urlPatch[key] = value;
        }
      }

      const nextPermitException =
        patch.paidBeforeLandPermit ?? state.paidBeforeLandPermit;
      const datesChanged = TAX_DATE_FIELDS.some(field => field in patch);
      if (
        (nextPermitException || state.paidBeforeLandPermit) &&
        ('paidBeforeLandPermit' in patch || datesChanged)
      ) {
        const dates = {
          acquisitionDate:
            'acquisitionDate' in patch
              ? (patch.acquisitionDate as string | null)
              : state.acquisitionDate,
          registrationDate:
            'registrationDate' in patch
              ? (patch.registrationDate as string | null)
              : state.registrationDate,
        };
        personalPatch.permitDates = nextPermitException ? dates : undefined;
        for (const field of TAX_DATE_FIELDS) {
          urlPatch[field] = nextPermitException ? null : dates[field];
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

      setAutoFilledFields(prev => {
        let changed = false;
        const next = { ...prev };
        for (const key of Object.keys(patch)) {
          if (key in next) {
            delete next[key as SharedFundsFieldName];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setSuggestions(prev => {
        let changed = false;
        const next = { ...prev };
        for (const key of Object.keys(patch)) {
          if (key in next) {
            delete next[key as SharedFundsFieldName];
            changed = true;
          }
        }
        return changed ? next : prev;
      });

      const sessionPatch = { ...patch };
      if (nextPermitException) {
        for (const field of TAX_DATE_FIELDS) {
          if (patch.paidBeforeLandPermit === true) sessionPatch[field] = null;
          else delete sessionPatch[field];
        }
      } else if (
        state.paidBeforeLandPermit &&
        patch.paidBeforeLandPermit === false
      ) {
        for (const field of TAX_DATE_FIELDS)
          sessionPatch[field] = urlPatch[field];
      }
      commitNormalSessionFields(sessionPatch, nextMode);
    },
    [
      commitNormalSessionFields,
      isSharePreview,
      setUrlState,
      state.acquisitionDate,
      state.registrationDate,
      state.paidBeforeLandPermit,
    ]
  );

  const setState = useCallback(
    (patch: Partial<HomeBuyingCalculatorState>) => {
      applyPatch(patch as Record<string, unknown>);
    },
    [applyPatch]
  );

  const returnToMyConditions = useCallback(() => {
    stripShareFlagFromCurrentUrl();
    setIsSharePreview(false);
    setPreviewState(null);
    hydrateNormalSession({ resetUrlDefaults: true });
  }, [hydrateNormalSession]);

  const applySharedConditions = useCallback(() => {
    if (!previewState) return;
    const { ...full } = previewState;

    const nextPersonal: HomeBuyingPersonalAmountsState = {
      paidBeforeLandPermit: full.paidBeforeLandPermit,
      ...(full.paidBeforeLandPermit && {
        permitDates: {
          acquisitionDate: full.acquisitionDate,
          registrationDate: full.registrationDate,
        },
      }),
      salePrice: full.salePrice,
      balconyExtensionFee: full.balconyExtensionFee,
      optionFee: full.optionFee,
      loanAmount: full.loanAmount,
      currentCash: full.currentCash,
      isCurrentCashEntered: full.isCurrentCashEntered,
      paidDownPayment: full.paidDownPayment,
      paidOptionAmount: full.paidOptionAmount,
      paidInterimPayments: full.paidInterimPayments,
      standardPrice: full.standardPrice,
      manualAcquisitionTax: full.manualAcquisitionTax,
      manualLocalEducationTax: full.manualLocalEducationTax,
      manualRuralSpecialTax: full.manualRuralSpecialTax,
      manualRegistrationTax: full.manualRegistrationTax,
      manualNationalHousingBond: full.manualNationalHousingBond,
      manualBrokerageFee: full.manualBrokerageFee,
      manualLawyerFee: full.manualLawyerFee,
      manualManagementDeposit: full.manualManagementDeposit,
      manualCleaningFee: full.manualCleaningFee,
      manualMovingFee: full.manualMovingFee,
      manualInteriorFee: full.manualInteriorFee,
      manualDefenseFundAmount: full.manualDefenseFundAmount,
      manualAcquisitionTaxRelief: full.manualAcquisitionTaxRelief,
    };

    const nextUrlPatch: Record<string, unknown> = {};
    for (const key of Object.keys(NON_SENSITIVE_FUNDS_QUERY_PARSERS)) {
      nextUrlPatch[key] = (full as Record<string, unknown>)[key];
    }

    if (full.paidBeforeLandPermit) {
      for (const field of TAX_DATE_FIELDS) nextUrlPatch[field] = null;
    }

    stripShareFlagFromCurrentUrl();
    setIsSharePreview(false);
    setPreviewState(null);
    setPersonalAmounts(nextPersonal);
    saveFundsDraft(nextPersonal);
    setUrlState(nextUrlPatch);
    setAutoFilledFields({});
    setSuggestions({});

    // 생략된 기본값을 새 공통값으로 등록하지 않고, 공유 URL에 명시되거나 사용자가 편집한 허용 필드만 반영한다.
    const explicitPatch: Record<string, unknown> = {
      purchaseType: full.purchaseType,
    };
    for (const key of explicitPreviewKeysRef.current) {
      if (
        full.paidBeforeLandPermit &&
        (key === 'acquisitionDate' || key === 'registrationDate')
      )
        continue;
      explicitPatch[key] = (full as Record<string, unknown>)[key];
    }
    const fullTotalPrice = resolvePurchasePrice(full).totalPrice;
    const estimatedFullStandard = estimateStandardPrice(fullTotalPrice);
    setStandardPriceManualMode(
      full.standardPrice > 0 && full.standardPrice !== estimatedFullStandard
    );
    purchaseTypeRef.current = full.purchaseType;
    commitNormalSessionFields(explicitPatch, full.purchaseType);
  }, [
    commitNormalSessionFields,
    previewState,
    setStandardPriceManualMode,
    setUrlState,
  ]);

  const reset = useCallback(() => {
    stripShareFlagFromCurrentUrl();
    setIsSharePreview(false);
    setPreviewState(null);
    setStandardPriceManualMode(false);
    clearFundsDraft();
    setPersonalAmounts(DEFAULT_PERSONAL_AMOUNTS_STATE);
    setAutoFilledFields({});
    purchaseTypeRef.current = 'resale';
    setUrlState(RESET_URL_PATCH);

    const updated = updateCalculatorSession(
      current =>
        resetSingleTool(current, {
          toolId: TOOL_ID,
          modes: ['resale', 'presale', 'default'],
        }),
      generationRef.current
    );

    const nextSuggestions: FundsSuggestionsMap = {};
    for (const [fieldName, sharedKey] of Object.entries(
      SHARED_RESALE_FIELD_KEYS
    ) as Array<[SharedFundsFieldName, SharedFieldKey]>) {
      const res = resolveFieldHydration(updated.state, {
        toolId: TOOL_ID,
        mode: 'resale',
        fieldName,
        sharedKey,
        policy: 'auto',
      });
      if (res.suggestion) {
        nextSuggestions[fieldName] = res.suggestion as never;
      }
    }
    setSuggestions(nextSuggestions);
  }, [setStandardPriceManualMode, setUrlState]);

  const resetAll = useCallback(() => {
    generationRef.current = readCalculatorSession().generation;
    stripShareFlagFromCurrentUrl();
    setIsSharePreview(false);
    setPreviewState(null);
    setStandardPriceManualMode(false);
    clearFundsDraft();
    setPersonalAmounts(DEFAULT_PERSONAL_AMOUNTS_STATE);
    setAutoFilledFields({});
    setSuggestions({});
    purchaseTypeRef.current = 'resale';
    setUrlState(RESET_URL_PATCH);
  }, [setStandardPriceManualMode, setUrlState]);

  // 화면의 houseCount는 '현재 보유 주택 수'라서 새 query(ownedHouseCount)에 쓰고 예전 query는 지운다.
  const updateInput = useCallback(
    (updates: Partial<HomeBuyingInput>) => {
      const { houseCount, nationalHousingBondDiscountRatePercent, ...rest } =
        updates;
      const nextPatch: Record<string, unknown> = { ...rest };

      if (houseCount !== undefined) {
        nextPatch.ownedHouseCount = houseCount;
        nextPatch.houseCount = null;
      }

      if (nationalHousingBondDiscountRatePercent !== undefined) {
        const clamped = Math.min(
          50,
          Math.max(
            0,
            Math.round(nationalHousingBondDiscountRatePercent * 10) / 10
          )
        );
        nextPatch.bondDiscountRate = clamped;
        delete nextPatch.nationalHousingBondDiscountRatePercent;
      }

      if ('standardPrice' in rest) {
        setStandardPriceManualMode(true);
      } else if (
        'salePrice' in rest ||
        'balconyExtensionFee' in rest ||
        'optionFee' in rest ||
        'purchaseType' in rest
      ) {
        const nextTotalPrice = resolvePurchasePrice({
          purchaseType: rest.purchaseType ?? state.purchaseType,
          salePrice: rest.salePrice ?? state.salePrice,
          balconyExtensionFee:
            rest.balconyExtensionFee ?? state.balconyExtensionFee,
          optionFee: rest.optionFee ?? state.optionFee,
        }).totalPrice;
        if (nextTotalPrice <= 0) {
          nextPatch.standardPrice = 0;
          setStandardPriceManualMode(false);
        } else if (!isStandardPriceManual) {
          nextPatch.standardPrice = estimateStandardPrice(nextTotalPrice);
        }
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
    [
      applyPatch,
      isStandardPriceManual,
      setStandardPriceManualMode,
      state.balconyExtensionFee,
      state.optionFee,
      state.purchaseType,
      state.salePrice,
    ]
  );

  const resetStandardPriceToAuto = useCallback(() => {
    setStandardPriceManualMode(false);
    const currentTotal = resolvePurchasePrice({
      purchaseType: state.purchaseType,
      salePrice: state.salePrice,
      balconyExtensionFee: state.balconyExtensionFee,
      optionFee: state.optionFee,
    }).totalPrice;
    applyPatch({ standardPrice: estimateStandardPrice(currentTotal) });
  }, [
    applyPatch,
    setStandardPriceManualMode,
    state.balconyExtensionFee,
    state.optionFee,
    state.purchaseType,
    state.salePrice,
  ]);

  const applyFundsSuggestionGroup = useCallback(
    (group: {
      fields: SharedFundsFieldName[];
      suggestions: Partial<FundsSuggestionsMap>;
    }) => {
      setHasEdited(true);
      const sPrice = group.suggestions.salePrice;
      const sRegion = group.suggestions.regionCode;
      const sArea = group.suggestions.isOver85m2;
      const sAcq = state.paidBeforeLandPermit
        ? undefined
        : group.suggestions.acquisitionDate;
      const sReg = state.paidBeforeLandPermit
        ? undefined
        : group.suggestions.registrationDate;

      const personalUpdate: Partial<HomeBuyingPersonalAmountsState> = {};
      const urlUpdate: Record<string, unknown> = {};

      updateCalculatorSession(current => {
        let next = current;
        if (sPrice) {
          personalUpdate.salePrice = sPrice.value;
          if (!isStandardPriceManual) {
            const nextTotalPrice = resolvePurchasePrice({
              purchaseType: state.purchaseType,
              salePrice: sPrice.value,
              balconyExtensionFee: state.balconyExtensionFee,
              optionFee: state.optionFee,
            }).totalPrice;
            personalUpdate.standardPrice =
              estimateStandardPrice(nextTotalPrice);
          }
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'salePrice',
            value: sPrice.value,
            sourceTool: sPrice.sourceTool,
            appliedSeq: sPrice.seq,
          });
        }
        if (sRegion) {
          const resolved = resolveHousingRegion(sRegion.value);
          if (resolved) {
            urlUpdate.regionCode = sRegion.value;
            urlUpdate.isAdjustedArea = resolved.isTaxAdjusted;
            urlUpdate.regionalType = resolved.defenseFundZone;
          }
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'regionCode',
            value: sRegion.value,
            sourceTool: sRegion.sourceTool,
            appliedSeq: sRegion.seq,
          });
        }
        if (sArea) {
          urlUpdate.isOver85m2 = sArea.value;
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'isOver85m2',
            value: sArea.value,
            sourceTool: sArea.sourceTool,
            appliedSeq: sArea.seq,
          });
        }
        if (sAcq) {
          urlUpdate.acquisitionDate = sAcq.value;
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'acquisitionDate',
            value: sAcq.value,
            sourceTool: sAcq.sourceTool,
            appliedSeq: sAcq.seq,
          });
        }
        if (sReg) {
          urlUpdate.registrationDate = sReg.value;
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName: 'registrationDate',
            value: sReg.value,
            sourceTool: sReg.sourceTool,
            appliedSeq: sReg.seq,
          });
        }
        return next;
      }, sessionGeneration);

      if (Object.keys(personalUpdate).length > 0) {
        setPersonalAmounts(prev => {
          const next = { ...prev, ...personalUpdate };
          saveFundsDraft(next);
          return next;
        });
      }
      if (Object.keys(urlUpdate).length > 0) {
        setUrlState(urlUpdate);
      }

      setAutoFilledFields(prev => {
        const next = { ...prev };
        for (const f of group.fields) delete next[f];
        return next;
      });
      setSuggestions(prev => {
        const next = { ...prev };
        for (const f of group.fields) delete next[f];
        return next;
      });
    },
    [
      isStandardPriceManual,
      sessionGeneration,
      setUrlState,
      state.balconyExtensionFee,
      state.optionFee,
      state.purchaseType,
      state.paidBeforeLandPermit,
    ]
  );

  const dismissFundsSuggestionGroup = useCallback(
    (group: {
      fields: SharedFundsFieldName[];
      suggestions: Partial<FundsSuggestionsMap>;
    }) => {
      updateCalculatorSession(current => {
        let next = current;
        for (const fieldName of group.fields) {
          const s = group.suggestions[fieldName];
          if (!s) continue;
          next = dismissSuggestion(next, {
            toolId: TOOL_ID,
            mode: 'resale',
            fieldName,
            dismissedSeq: s.seq,
          });
        }
        return next;
      }, sessionGeneration);

      setSuggestions(prev => {
        const next = { ...prev };
        for (const f of group.fields) delete next[f];
        return next;
      });
    },
    [sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    if (isSharePreview) return [];

    const groups = new Map<
      CalculatorToolId,
      {
        fields: SharedFundsFieldName[];
        suggestions: Partial<FundsSuggestionsMap>;
      }
    >();

    for (const [fieldName, item] of Object.entries(suggestions) as Array<
      [SharedFundsFieldName, FieldSuggestion | undefined]
    >) {
      if (
        !item ||
        (state.paidBeforeLandPermit &&
          (fieldName === 'acquisitionDate' || fieldName === 'registrationDate'))
      )
        continue;
      const existing = groups.get(item.sourceTool) ?? {
        fields: [],
        suggestions: {},
      };
      existing.fields.push(fieldName);
      existing.suggestions[fieldName] = item as never;
      groups.set(item.sourceTool, existing);
    }

    const items: SuggestionGroupItem[] = [];
    for (const [sourceTool, group] of groups.entries()) {
      const parts: string[] = [];
      let isAfterReset = false;

      const sPrice = group.suggestions.salePrice;
      if (sPrice) {
        parts.push(`매매가 ${formatCurrencyToKoreanUnits(sPrice.value)}`);
        if (sPrice.reason === 'after-reset') isAfterReset = true;
      }
      const sRegion = group.suggestions.regionCode;
      if (sRegion) {
        parts.push(
          `소재지 ${getHousingRegionLabel(sRegion.value) ?? sRegion.value}`
        );
        if (sRegion.reason === 'after-reset') isAfterReset = true;
      }
      const sArea = group.suggestions.isOver85m2;
      if (sArea) {
        parts.push(`전용면적 ${sArea.value ? '85㎡ 초과' : '85㎡ 이하'}`);
        if (sArea.reason === 'after-reset') isAfterReset = true;
      }
      const sAcq = group.suggestions.acquisitionDate;
      if (sAcq) {
        parts.push(`잔금일 ${sAcq.value}`);
        if (sAcq.reason === 'after-reset') isAfterReset = true;
      }
      const sReg = group.suggestions.registrationDate;
      if (sReg) {
        parts.push(`등기일 ${sReg.value}`);
        if (sReg.reason === 'after-reset') isAfterReset = true;
      }

      const actionLabel = isAfterReset ? '불러오기' : '적용';
      items.push({
        id: `${sourceTool}:${group.fields.join(',')}`,
        sourceTool,
        summaryText: parts.join(' · '),
        actionLabel,
        onApply: () => applyFundsSuggestionGroup(group),
        onDismiss: () => dismissFundsSuggestionGroup(group),
      });
    }

    return items;
  }, [
    applyFundsSuggestionGroup,
    dismissFundsSuggestionGroup,
    isSharePreview,
    state.paidBeforeLandPermit,
    suggestions,
  ]);

  const buildShareUrl = useCallback(() => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '/tools/home-buying-funds-calculator';
    return buildHomeBuyingShareUrl(state, baseUrl);
  }, [state]);

  const shareUrl = useMemo(() => buildHomeBuyingShareUrl(state), [state]);

  const isStandardPriceAuto =
    !isStandardPriceManual && resolvePurchasePrice(state).totalPrice > 0;

  return {
    input,
    result,
    state,
    setState,
    updateInput,
    reset,
    resetAll,
    shareUrl,
    buildShareUrl,
    isSharePreview,
    returnToMyConditions,
    applySharedConditions,
    autoFilledFields,
    suggestionItems,
    isStandardPriceAuto,
    resetStandardPriceToAuto,
    toolLabel: CALCULATOR_TOOL_LABELS[TOOL_ID],
  };
}
