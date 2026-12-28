'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
  type SuggestionGroupItem,
} from '@/modules/calculator-session/client';
import {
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
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  calculateAcquisitionTaxBreakdown,
  isValidIsoDateString,
  type AcquisitionTaxInput,
  type HousesAfterPurchase,
} from '../public.ts';
import {
  ACQUISITION_TAX_QUERY_KEYS,
  DEFAULT_ACQUISITION_TAX_QUERY,
  buildAcquisitionTaxShareUrl,
  parseAcquisitionTaxFromSearchParams,
  parseSalePriceText,
  type AcquisitionTaxQuery,
} from './parsers.ts';

const TAX_DATE_FIELDS = ['acquisitionDate', 'registrationDate'] as const;

const TOOL_ID: CalculatorToolId = 'acquisition-tax-calculator';

const SHARED_FIELD_KEYS = {
  salePrice: 'purchase.priceWon',
  regionCode: 'purchase.regionCode',
  isOver85m2: 'purchase.isOver85m2',
  acquisitionDate: 'purchase.acquisitionDate',
  registrationDate: 'purchase.registrationDate',
} as const satisfies Record<string, SharedFieldKey>;

type SharedAcqFieldName = keyof typeof SHARED_FIELD_KEYS;

export type AcquisitionTaxAutoFilledFields = Partial<
  Record<SharedAcqFieldName, CalculatorToolId>
>;

type AcqSuggestionsMap = {
  [K in SharedAcqFieldName]?: FieldSuggestion<(typeof SHARED_FIELD_KEYS)[K]>;
};

function stripAcquisitionTaxUrlParams(): void {
  stripSensitiveParamsFromCurrentUrl(['share', ...ACQUISITION_TAX_QUERY_KEYS]);
}

function toAcquisitionTaxInput(
  query: AcquisitionTaxQuery
): AcquisitionTaxInput {
  return {
    salePrice: parseSalePriceText(query.salePrice),
    regionCode: query.regionCode,
    isOver85m2: query.isOver85m2,
    housesAfter: query.housesAfter,
    isFirstTime: query.housesAfter === '1' && query.isFirstTime,
    isTempTwoHouse: query.housesAfter === '2' && query.isTempTwoHouse,
    paidBeforeLandPermit: query.paidBeforeLandPermit,
    acquisitionDate: query.acquisitionDate || undefined,
    registrationDate: query.registrationDate || undefined,
  };
}

export function useAcquisitionTax() {
  const [query, setQuery] = useState<AcquisitionTaxQuery>(
    DEFAULT_ACQUISITION_TAX_QUERY
  );
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewQuery, setPreviewQuery] = useState<AcquisitionTaxQuery | null>(
    null
  );
  const [autoFilledFields, setAutoFilledFields] =
    useState<AcquisitionTaxAutoFilledFields>({});
  const [suggestions, setSuggestions] = useState<AcqSuggestionsMap>({});
  // 소재지를 고르거나 불러오기 전에는 기본 지역이 예시라는 것을 화면에 알린다.
  const [isRegionExample, setIsRegionExample] = useState(true);
  const [sessionGeneration, setSessionGeneration] = useState<number>(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);
  const explicitPreviewKeysRef = useRef<Set<SharedAcqFieldName>>(new Set());

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;
    setSessionGeneration(initialSession.generation);

    const draftValues =
      initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};
    const nextQuery: AcquisitionTaxQuery = {
      ...DEFAULT_ACQUISITION_TAX_QUERY,
    };
    const nextAutoFilled: AcquisitionTaxAutoFilledFields = {};
    const nextSuggestions: AcqSuggestionsMap = {};
    let nextSession: CalculatorSessionState = initialSession;
    let sessionChanged = false;
    let hasRegion = false;

    if (
      typeof draftValues.housesAfter === 'string' &&
      (draftValues.housesAfter === '1' ||
        draftValues.housesAfter === '2' ||
        draftValues.housesAfter === '3' ||
        draftValues.housesAfter === '4+')
    ) {
      nextQuery.housesAfter = draftValues.housesAfter as HousesAfterPurchase;
    }
    if (typeof draftValues.isFirstTime === 'boolean') {
      nextQuery.isFirstTime = draftValues.isFirstTime;
    }
    if (typeof draftValues.isTempTwoHouse === 'boolean') {
      nextQuery.isTempTwoHouse = draftValues.isTempTwoHouse;
    }

    if (typeof draftValues.paidBeforeLandPermit === 'boolean') {
      nextQuery.paidBeforeLandPermit = draftValues.paidBeforeLandPermit;
    }

    // 1~2. salePrice + regionCode (같은 매매 흐름 쌍으로 충돌 검사)
    const { price: priceRes, region: regionRes } = resolvePurchasePairHydration(
      nextSession,
      {
        toolId: TOOL_ID,
        priceFieldName: 'salePrice',
        regionFieldName: 'regionCode',
        priceCurrentValue: nextQuery.salePrice,
        regionCurrentValue: nextQuery.regionCode,
      }
    );
    if (
      priceRes.action === 'keep-draft' &&
      typeof priceRes.draftValue === 'string'
    ) {
      nextQuery.salePrice = priceRes.draftValue;
      if (
        priceRes.draftProvenance === 'auto-filled' &&
        priceRes.draftSourceTool
      ) {
        nextAutoFilled.salePrice = priceRes.draftSourceTool;
      }
      if (priceRes.suggestion) nextSuggestions.salePrice = priceRes.suggestion;
    } else if (priceRes.action === 'auto-fill' && priceRes.sharedEntry) {
      const valueText = String(priceRes.sharedEntry.value);
      nextQuery.salePrice = valueText;
      nextAutoFilled.salePrice = priceRes.sharedEntry.sourceTool;
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'salePrice',
        value: valueText,
        sourceTool: priceRes.sharedEntry.sourceTool,
        appliedSeq: priceRes.sharedEntry.seq,
      });
      sessionChanged = true;
    } else if (priceRes.suggestion) {
      nextSuggestions.salePrice = priceRes.suggestion;
    }

    if (
      regionRes.action === 'keep-draft' &&
      typeof regionRes.draftValue === 'string' &&
      resolveHousingRegion(regionRes.draftValue)
    ) {
      nextQuery.regionCode = regionRes.draftValue;
      hasRegion = true;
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
      resolveHousingRegion(regionRes.sharedEntry.value)
    ) {
      nextQuery.regionCode = regionRes.sharedEntry.value;
      hasRegion = true;
      nextAutoFilled.regionCode = regionRes.sharedEntry.sourceTool;
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'regionCode',
        value: regionRes.sharedEntry.value,
        sourceTool: regionRes.sharedEntry.sourceTool,
        appliedSeq: regionRes.sharedEntry.seq,
      });
      sessionChanged = true;
    } else if (regionRes.suggestion) {
      nextSuggestions.regionCode = regionRes.suggestion;
    }

    // 3. isOver85m2
    const areaRes = resolveFieldHydration(nextSession, {
      toolId: TOOL_ID,
      fieldName: 'isOver85m2',
      sharedKey: 'purchase.isOver85m2',
      policy: 'auto',
      currentValue: nextQuery.isOver85m2,
    });
    if (
      areaRes.action === 'keep-draft' &&
      typeof areaRes.draftValue === 'boolean'
    ) {
      nextQuery.isOver85m2 = areaRes.draftValue;
      if (
        areaRes.draftProvenance === 'auto-filled' &&
        areaRes.draftSourceTool
      ) {
        nextAutoFilled.isOver85m2 = areaRes.draftSourceTool;
      }
      if (areaRes.suggestion) nextSuggestions.isOver85m2 = areaRes.suggestion;
    } else if (areaRes.action === 'auto-fill' && areaRes.sharedEntry) {
      nextQuery.isOver85m2 = areaRes.sharedEntry.value;
      nextAutoFilled.isOver85m2 = areaRes.sharedEntry.sourceTool;
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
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
    for (const dateField of TAX_DATE_FIELDS) {
      if (nextQuery.paidBeforeLandPermit) {
        const privateDate = draftValues[dateField];
        if (typeof privateDate === 'string') nextQuery[dateField] = privateDate;
        continue;
      }
      const sharedKey = SHARED_FIELD_KEYS[dateField];
      const dateRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: dateField,
        sharedKey,
        policy: 'auto',
        currentValue: nextQuery[dateField],
      });
      if (
        dateRes.action === 'keep-draft' &&
        typeof dateRes.draftValue === 'string'
      ) {
        nextQuery[dateField] = dateRes.draftValue;
        if (
          dateRes.draftProvenance === 'auto-filled' &&
          dateRes.draftSourceTool
        ) {
          nextAutoFilled[dateField] = dateRes.draftSourceTool;
        }
        if (dateRes.suggestion) {
          nextSuggestions[dateField] = dateRes.suggestion as never;
        }
      } else if (dateRes.action === 'auto-fill' && dateRes.sharedEntry) {
        nextQuery[dateField] = dateRes.sharedEntry.value;
        nextAutoFilled[dateField] = dateRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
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

    if (sessionChanged) {
      updateCalculatorSession(() => nextSession, initialSession.generation);
    }

    setQuery(nextQuery);
    setIsRegionExample(!hasRegion);
    setAutoFilledFields(nextAutoFilled);
    setSuggestions(nextSuggestions);
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        setIsSharePreview(false);
        setPreviewQuery(null);
        setQuery(DEFAULT_ACQUISITION_TAX_QUERY);
        setIsRegionExample(true);
        setAutoFilledFields({});
        setSuggestions({});
        stripAcquisitionTaxUrlParams();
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
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || didHydrateRef.current || typeof window === 'undefined') {
        return;
      }
      didHydrateRef.current = true;

      const initialSession = readCalculatorSession();
      generationRef.current = initialSession.generation;

      const searchParams = new URLSearchParams(window.location.search);
      const isShare = detectSharePreviewEntry(searchParams, {
        calculatorParamKeys: ACQUISITION_TAX_QUERY_KEYS,
        hasValidInternalHandoff: false,
      });

      if (isShare) {
        const { query: parsedQuery, explicitKeys } =
          parseAcquisitionTaxFromSearchParams(searchParams);
        const explicitShared = new Set<SharedAcqFieldName>();
        for (const k of explicitKeys) {
          if (k in SHARED_FIELD_KEYS) {
            explicitShared.add(k as SharedAcqFieldName);
          }
        }
        explicitPreviewKeysRef.current = explicitShared;

        if (searchParams.has('salePrice')) {
          stripSensitiveParamsFromCurrentUrl(['salePrice']);
        }

        setPreviewQuery(parsedQuery);
        setIsSharePreview(true);
        return;
      }

      hydrateNormalSession();
    });

    return () => {
      active = false;
    };
  }, [hydrateNormalSession]);

  const activeQuery = isSharePreview && previewQuery ? previewQuery : query;
  const input = useMemo(
    () => toAcquisitionTaxInput(activeQuery),
    [activeQuery]
  );
  const result = useMemo(
    () => calculateAcquisitionTaxBreakdown(input),
    [input]
  );

  const commitQueryPatch = useCallback(
    (patch: Partial<AcquisitionTaxQuery>, paidBeforeLandPermit = false) => {
      updateCalculatorSession(current => {
        let next = current;

        if (patch.salePrice !== undefined) {
          const numeric = parseSalePriceText(patch.salePrice);
          if (numeric > 0) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'salePrice',
              value: patch.salePrice,
              sharedKey: 'purchase.priceWon',
              sharedValue: numeric,
            });
          } else {
            next = clearToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'salePrice',
              emptyValue: '',
              sharedKey: 'purchase.priceWon',
            });
          }
        }

        if (patch.regionCode !== undefined) {
          if (resolveHousingRegion(patch.regionCode)) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'regionCode',
              value: patch.regionCode,
              sharedKey: 'purchase.regionCode',
              sharedValue: patch.regionCode,
            });
          }
        }

        if (patch.isOver85m2 !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'isOver85m2',
            value: patch.isOver85m2,
            sharedKey: 'purchase.isOver85m2',
            sharedValue: patch.isOver85m2,
          });
        }

        for (const fieldName of TAX_DATE_FIELDS) {
          const date = patch[fieldName];
          if (patch.paidBeforeLandPermit === true) {
            next = clearToolField(next, {
              toolId: TOOL_ID,
              fieldName,
              emptyValue: '',
              sharedKey: SHARED_FIELD_KEYS[fieldName],
            });
          }
          const sharedKey = paidBeforeLandPermit
            ? undefined
            : SHARED_FIELD_KEYS[fieldName];
          if (isValidIsoDateString(date)) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName,
              value: date,
              ...(sharedKey && { sharedKey, sharedValue: date }),
            });
          } else if (date === '') {
            next = clearToolField(next, {
              toolId: TOOL_ID,
              fieldName,
              emptyValue: '',
              ...(sharedKey && { sharedKey }),
            });
          }
        }

        if (patch.housesAfter !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'housesAfter',
            value: patch.housesAfter,
          });
        }
        if (patch.isFirstTime !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'isFirstTime',
            value: patch.isFirstTime,
          });
        }
        if (patch.paidBeforeLandPermit !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'paidBeforeLandPermit',
            value: patch.paidBeforeLandPermit,
          });
        }
        if (patch.isTempTwoHouse !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'isTempTwoHouse',
            value: patch.isTempTwoHouse,
          });
        }

        return next;
      }, generationRef.current);
    },
    []
  );

  const update = useCallback(
    (patch: Partial<AcquisitionTaxQuery>) => {
      const nextPatch: Partial<AcquisitionTaxQuery> = { ...patch };

      if (patch.housesAfter !== undefined) {
        if (patch.housesAfter !== '1' && patch.isFirstTime === undefined) {
          nextPatch.isFirstTime = false;
        }
        if (patch.housesAfter !== '2' && patch.isTempTwoHouse === undefined) {
          nextPatch.isTempTwoHouse = false;
        }
      }

      if (isSharePreview) {
        if (patch.paidBeforeLandPermit === true) {
          stripSensitiveParamsFromCurrentUrl(TAX_DATE_FIELDS);
        }
        setPreviewQuery(prev => (prev ? { ...prev, ...nextPatch } : prev));
        for (const k of Object.keys(nextPatch)) {
          if (k in SHARED_FIELD_KEYS) {
            explicitPreviewKeysRef.current.add(k as SharedAcqFieldName);
          }
        }
        return;
      }

      setQuery(prev => ({ ...prev, ...nextPatch }));
      if (nextPatch.regionCode !== undefined) setIsRegionExample(false);
      setAutoFilledFields(prev => {
        let changed = false;
        const next = { ...prev };
        for (const k of Object.keys(nextPatch)) {
          if (k in next) {
            delete next[k as SharedAcqFieldName];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      setSuggestions(prev => {
        let changed = false;
        const next = { ...prev };
        for (const k of Object.keys(nextPatch)) {
          if (k in next) {
            delete next[k as SharedAcqFieldName];
            changed = true;
          }
        }
        return changed ? next : prev;
      });

      if (patch.paidBeforeLandPermit !== undefined) {
        for (const field of TAX_DATE_FIELDS)
          nextPatch[field] = activeQuery[field];
      }
      commitQueryPatch(
        nextPatch,
        patch.paidBeforeLandPermit ?? activeQuery.paidBeforeLandPermit
      );
    },
    [activeQuery, commitQueryPatch, isSharePreview]
  );

  const returnToMyConditions = useCallback(() => {
    stripAcquisitionTaxUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    hydrateNormalSession();
  }, [hydrateNormalSession]);

  const applySharedConditions = useCallback(() => {
    if (!previewQuery) return;
    stripAcquisitionTaxUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    setQuery(previewQuery);
    setIsRegionExample(!explicitPreviewKeysRef.current.has('regionCode'));
    setAutoFilledFields({});
    setSuggestions({});

    // 생략된 기본값을 새 공통값으로 등록하지 않고 명시된/편집된 필드만 반영한다.
    const explicitPatch: Partial<AcquisitionTaxQuery> = {
      housesAfter: previewQuery.housesAfter,
      isFirstTime: previewQuery.isFirstTime,
      isTempTwoHouse: previewQuery.isTempTwoHouse,
      paidBeforeLandPermit: previewQuery.paidBeforeLandPermit ?? false,
    };
    for (const key of explicitPreviewKeysRef.current) {
      (explicitPatch as Record<string, unknown>)[key] = previewQuery[key];
    }
    if (previewQuery.paidBeforeLandPermit) {
      for (const field of TAX_DATE_FIELDS)
        explicitPatch[field] = previewQuery[field];
    }
    commitQueryPatch(explicitPatch, previewQuery.paidBeforeLandPermit);
  }, [commitQueryPatch, previewQuery]);

  const reset = useCallback(() => {
    stripAcquisitionTaxUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    setQuery(DEFAULT_ACQUISITION_TAX_QUERY);
    setIsRegionExample(true);
    setAutoFilledFields({});

    const updated = updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );

    const nextSuggestions: AcqSuggestionsMap = {};
    for (const [fieldName, sharedKey] of Object.entries(
      SHARED_FIELD_KEYS
    ) as Array<[SharedAcqFieldName, SharedFieldKey]>) {
      const res = resolveFieldHydration(updated.state, {
        toolId: TOOL_ID,
        fieldName,
        sharedKey,
        policy: 'auto',
      });
      if (res.suggestion) {
        nextSuggestions[fieldName] = res.suggestion as never;
      }
    }
    setSuggestions(nextSuggestions);
  }, []);

  const resetAll = useCallback(() => {
    generationRef.current = readCalculatorSession().generation;
    stripAcquisitionTaxUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    setQuery(DEFAULT_ACQUISITION_TAX_QUERY);
    setIsRegionExample(true);
    setAutoFilledFields({});
    setSuggestions({});
  }, []);

  const applyAcqSuggestionGroup = useCallback(
    (group: {
      fields: SharedAcqFieldName[];
      suggestions: Partial<AcqSuggestionsMap>;
    }) => {
      const sPrice = group.suggestions.salePrice;
      const sRegion = group.suggestions.regionCode;
      const sArea = group.suggestions.isOver85m2;
      const sAcq = activeQuery.paidBeforeLandPermit
        ? undefined
        : group.suggestions.acquisitionDate;
      const sReg = activeQuery.paidBeforeLandPermit
        ? undefined
        : group.suggestions.registrationDate;

      const queryUpdate: Partial<AcquisitionTaxQuery> = {};
      updateCalculatorSession(current => {
        let next = current;
        if (sPrice) {
          queryUpdate.salePrice = String(sPrice.value);
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            fieldName: 'salePrice',
            value: String(sPrice.value),
            sourceTool: sPrice.sourceTool,
            appliedSeq: sPrice.seq,
          });
        }
        if (sRegion && resolveHousingRegion(sRegion.value)) {
          queryUpdate.regionCode = sRegion.value;
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            fieldName: 'regionCode',
            value: sRegion.value,
            sourceTool: sRegion.sourceTool,
            appliedSeq: sRegion.seq,
          });
        }
        if (sArea) {
          queryUpdate.isOver85m2 = sArea.value;
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            fieldName: 'isOver85m2',
            value: sArea.value,
            sourceTool: sArea.sourceTool,
            appliedSeq: sArea.seq,
          });
        }
        if (sAcq) {
          queryUpdate.acquisitionDate = sAcq.value;
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            fieldName: 'acquisitionDate',
            value: sAcq.value,
            sourceTool: sAcq.sourceTool,
            appliedSeq: sAcq.seq,
          });
        }
        if (sReg) {
          queryUpdate.registrationDate = sReg.value;
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            fieldName: 'registrationDate',
            value: sReg.value,
            sourceTool: sReg.sourceTool,
            appliedSeq: sReg.seq,
          });
        }
        return next;
      }, sessionGeneration);

      setQuery(prev => ({ ...prev, ...queryUpdate }));
      if (queryUpdate.regionCode !== undefined) setIsRegionExample(false);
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
    [activeQuery.paidBeforeLandPermit, sessionGeneration]
  );

  const dismissAcqSuggestionGroup = useCallback(
    (group: {
      fields: SharedAcqFieldName[];
      suggestions: Partial<AcqSuggestionsMap>;
    }) => {
      updateCalculatorSession(current => {
        let next = current;
        for (const fieldName of group.fields) {
          const s = group.suggestions[fieldName];
          if (!s) continue;
          next = dismissSuggestion(next, {
            toolId: TOOL_ID,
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
        fields: SharedAcqFieldName[];
        suggestions: Partial<AcqSuggestionsMap>;
      }
    >();

    for (const [fieldName, item] of Object.entries(suggestions) as Array<
      [SharedAcqFieldName, FieldSuggestion | undefined]
    >) {
      if (
        !item ||
        (activeQuery.paidBeforeLandPermit &&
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
        onApply: () => applyAcqSuggestionGroup(group),
        onDismiss: () => dismissAcqSuggestionGroup(group),
      });
    }

    return items;
  }, [
    activeQuery.paidBeforeLandPermit,
    applyAcqSuggestionGroup,
    dismissAcqSuggestionGroup,
    isSharePreview,
    suggestions,
  ]);

  const buildShareUrl = useCallback(() => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '/tools/acquisition-tax-calculator';
    return buildAcquisitionTaxShareUrl(activeQuery, baseUrl);
  }, [activeQuery]);

  return {
    query: activeQuery,
    input,
    result,
    update,
    reset,
    resetAll,
    buildShareUrl,
    isSharePreview,
    // 공유 링크의 지역은 보낸 사람의 조건이므로 예시로 부르지 않는다.
    isRegionExample: isRegionExample && !isSharePreview,
    returnToMyConditions,
    applySharedConditions,
    autoFilledFields,
    suggestionItems,
  };
}
