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
  resetSingleTool,
  resolveFieldHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
} from '@/modules/calculator-session/public';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  calculateTotalPrice,
  calculateUnitPrice,
  compareSupplyArea,
  convertAreaInput,
  parseAreaInput,
  parseWonInput,
  sanitizeAreaText,
  sanitizeWonText,
  toExactSquareMeters,
  type AreaUnit,
  type PriceBasis,
  type PriceMode,
} from '../public.ts';
import {
  DEFAULT_PYEONG_SESSION_STATE,
  PYEONG_ALL_QUERY_KEYS,
  buildPyeongShareUrl,
  parsePyeongFromSearchParams,
  type PyeongSessionState,
} from './parsers.ts';

const TOOL_ID: CalculatorToolId = 'pyeong-calculator';

export type AreaByBasis = Record<PriceBasis, number | null>;

function stripPyeongUrlParams(): void {
  stripSensitiveParamsFromCurrentUrl(['share', ...PYEONG_ALL_QUERY_KEYS]);
}

export function usePyeongCalculator() {
  const [state, setState] = useState<PyeongSessionState>(
    DEFAULT_PYEONG_SESSION_STATE
  );
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewState, setPreviewState] = useState<PyeongSessionState | null>(
    null
  );
  const [priceSectionOpen, setPriceSectionOpen] = useState(false);
  const [priceSuggestion, setPriceSuggestion] =
    useState<FieldSuggestion<'purchase.priceWon'> | null>(null);
  const [areaSuggestion, setAreaSuggestion] =
    useState<FieldSuggestion<'purchase.exclusiveAreaM2'> | null>(null);
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);
  const explicitPreviewKeysRef = useRef<Set<keyof PyeongSessionState>>(
    new Set()
  );

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;
    setSessionGeneration(initialSession.generation);

    const draftValues =
      initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};

    const next: PyeongSessionState = { ...DEFAULT_PYEONG_SESSION_STATE };
    if (draftValues.unit === 'sqm' || draftValues.unit === 'pyeong') {
      next.unit = draftValues.unit;
    }
    if (typeof draftValues.supply === 'string') {
      next.supply = draftValues.supply;
    }
    if (draftValues.priceMode === 'unit' || draftValues.priceMode === 'total') {
      next.priceMode = draftValues.priceMode;
    }
    if (typeof draftValues.pyeongPrice === 'string') {
      next.pyeongPrice = draftValues.pyeongPrice;
    }
    if (draftValues.basis === 'supply' || draftValues.basis === 'exclusive') {
      next.basis = draftValues.basis;
    }

    // 전용면적과 매매가는 일반 진입 시 제안(suggest) 정책을 따른다.
    const areaRes = resolveFieldHydration(initialSession, {
      toolId: TOOL_ID,
      fieldName: 'area',
      sharedKey: 'purchase.exclusiveAreaM2',
      policy: 'suggest',
      isCompatible: next.unit === 'sqm',
    });
    if (
      areaRes.action === 'keep-draft' &&
      typeof areaRes.draftValue === 'string'
    ) {
      next.area = areaRes.draftValue;
    }
    setAreaSuggestion(areaRes.suggestion);

    const priceRes = resolveFieldHydration(initialSession, {
      toolId: TOOL_ID,
      fieldName: 'price',
      sharedKey: 'purchase.priceWon',
      policy: 'suggest',
    });
    if (
      priceRes.action === 'keep-draft' &&
      typeof priceRes.draftValue === 'string'
    ) {
      next.price = priceRes.draftValue;
    }
    setPriceSuggestion(priceRes.suggestion);

    setState(next);
    if (next.price !== '' || next.pyeongPrice !== '') {
      setPriceSectionOpen(true);
    }
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        setIsSharePreview(false);
        setPreviewState(null);
        setState(DEFAULT_PYEONG_SESSION_STATE);
        setPriceSectionOpen(false);
        setPriceSuggestion(null);
        setAreaSuggestion(null);
        stripPyeongUrlParams();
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
      setSessionGeneration(initialSession.generation);

      const searchParams = new URLSearchParams(window.location.search);
      const isShare = detectSharePreviewEntry(searchParams, {
        calculatorParamKeys: PYEONG_ALL_QUERY_KEYS,
        hasValidInternalHandoff: false,
      });

      if (isShare) {
        const { state: parsedState, explicitKeys } =
          parsePyeongFromSearchParams(searchParams);
        explicitPreviewKeysRef.current = new Set(explicitKeys);
        stripPyeongUrlParams();
        setPreviewState(parsedState);
        setIsSharePreview(true);
        if (parsedState.price !== '' || parsedState.pyeongPrice !== '') {
          setPriceSectionOpen(true);
        }
        return;
      }

      hydrateNormalSession();
    });

    return () => {
      active = false;
    };
  }, [hydrateNormalSession]);

  const activeState = isSharePreview && previewState ? previewState : state;

  const commitFieldPatch = useCallback(
    (patch: Partial<PyeongSessionState>, nextFullState: PyeongSessionState) => {
      updateCalculatorSession(current => {
        let next = current;

        if (patch.unit !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'unit',
            value: patch.unit,
          });
        }

        if (patch.area !== undefined) {
          const parsedArea = parseAreaInput(patch.area);
          const canShareArea =
            nextFullState.unit === 'sqm' &&
            parsedArea !== null &&
            parsedArea > 0;
          if (canShareArea) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'area',
              value: patch.area,
              sharedKey: 'purchase.exclusiveAreaM2',
              sharedValue: parsedArea,
            });
          } else if (patch.area === '') {
            next = clearToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'area',
              emptyValue: '',
              sharedKey:
                nextFullState.unit === 'sqm'
                  ? 'purchase.exclusiveAreaM2'
                  : undefined,
            });
          } else {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'area',
              value: patch.area,
            });
          }
        }

        if (patch.supply !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'supply',
            value: patch.supply,
          });
        }

        if (patch.priceMode !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'priceMode',
            value: patch.priceMode,
          });
        }

        if (patch.basis !== undefined) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'basis',
            value: patch.basis,
          });
        }

        if (patch.price !== undefined) {
          const won = parseWonInput(patch.price);
          if (won !== null && won > 0) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'price',
              value: patch.price,
              sharedKey: 'purchase.priceWon',
              sharedValue: won,
            });
          } else {
            next = clearToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'price',
              emptyValue: '',
              sharedKey: 'purchase.priceWon',
            });
          }
        }

        if (patch.pyeongPrice !== undefined) {
          // 평당 가격과 역산한 총액은 공통값에서 제외한다.
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: 'pyeongPrice',
            value: patch.pyeongPrice,
          });
        }

        return next;
      }, generationRef.current);
    },
    []
  );

  const update = useCallback(
    (patch: Partial<PyeongSessionState>) => {
      if (isSharePreview) {
        setPreviewState(prev => (prev ? { ...prev, ...patch } : prev));
        for (const k of Object.keys(patch)) {
          explicitPreviewKeysRef.current.add(k as keyof PyeongSessionState);
        }
        return;
      }

      const nextFull = { ...state, ...patch };
      setState(nextFull);
      if (patch.area !== undefined) setAreaSuggestion(null);
      if (patch.price !== undefined) setPriceSuggestion(null);
      commitFieldPatch(patch, nextFull);
    },
    [commitFieldPatch, isSharePreview, state]
  );

  const { unit, area, supply } = activeState;
  const conversion = useMemo(() => convertAreaInput(area, unit), [area, unit]);

  const supplyResult = useMemo(() => {
    const supplySquareMeters = parseAreaInput(supply);
    if (!conversion || supplySquareMeters === null) {
      return null;
    }
    return compareSupplyArea({
      exclusiveSquareMeters: toExactSquareMeters(conversion.input, unit),
      supplySquareMeters,
    });
  }, [conversion, supply, unit]);

  const areas = useMemo<AreaByBasis>(
    () => ({
      exclusive: conversion
        ? toExactSquareMeters(conversion.input, unit)
        : null,
      supply: supplyResult?.ok === false ? null : parseAreaInput(supply),
    }),
    [conversion, supply, supplyResult?.ok, unit]
  );

  const price = useMemo(() => {
    const { priceMode, basis } = activeState;
    const amountKey = priceMode === 'unit' ? 'price' : 'pyeongPrice';
    const amountText = activeState[amountKey];
    const amount = parseWonInput(amountText);
    const totalPrice =
      priceMode === 'unit' ? amount : calculateTotalPrice(amount, areas[basis]);

    return {
      priceMode,
      basis,
      amountText,
      amount,
      totalPrice,
      unitPrices: {
        supply: calculateUnitPrice(totalPrice, areas.supply),
        exclusive: calculateUnitPrice(totalPrice, areas.exclusive),
      },
      hasSharedPrice:
        activeState.price !== '' || activeState.pyeongPrice !== '',
      setPriceMode: (nextMode: PriceMode) => update({ priceMode: nextMode }),
      setBasis: (nextBasis: PriceBasis) => update({ basis: nextBasis }),
      setAmount: (raw: string) => update({ [amountKey]: sanitizeWonText(raw) }),
      reset: () =>
        update({
          priceMode: 'unit',
          price: '',
          pyeongPrice: '',
          basis: 'supply',
        }),
    };
  }, [activeState, areas, update]);

  const returnToMyConditions = useCallback(() => {
    stripPyeongUrlParams();
    setIsSharePreview(false);
    setPreviewState(null);
    setPriceSectionOpen(false);
    hydrateNormalSession();
  }, [hydrateNormalSession]);

  const applySharedConditions = useCallback(() => {
    if (!previewState) return;
    stripPyeongUrlParams();
    setIsSharePreview(false);
    setPreviewState(null);
    setState(previewState);
    setPriceSuggestion(null);
    setAreaSuggestion(null);

    const explicit = explicitPreviewKeysRef.current;
    const patch: Partial<PyeongSessionState> = {
      unit: previewState.unit,
      supply: previewState.supply,
      priceMode: previewState.priceMode,
      pyeongPrice: previewState.pyeongPrice,
      basis: previewState.basis,
    };
    if (explicit.has('area')) patch.area = previewState.area;
    if (explicit.has('price')) patch.price = previewState.price;

    commitFieldPatch(patch, previewState);
  }, [commitFieldPatch, previewState]);

  const resetAllInputs = useCallback(() => {
    stripPyeongUrlParams();
    setIsSharePreview(false);
    setPreviewState(null);
    setState(DEFAULT_PYEONG_SESSION_STATE);
    setPriceSectionOpen(false);

    const updated = updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );

    const nextAreaRes = resolveFieldHydration(updated.state, {
      toolId: TOOL_ID,
      fieldName: 'area',
      sharedKey: 'purchase.exclusiveAreaM2',
      policy: 'suggest',
    });
    const nextPriceRes = resolveFieldHydration(updated.state, {
      toolId: TOOL_ID,
      fieldName: 'price',
      sharedKey: 'purchase.priceWon',
      policy: 'suggest',
    });
    setAreaSuggestion(nextAreaRes.suggestion);
    setPriceSuggestion(nextPriceRes.suggestion);
  }, []);

  const resetAll = useCallback(() => {
    generationRef.current = readCalculatorSession().generation;
    setSessionGeneration(generationRef.current);
    stripPyeongUrlParams();
    setIsSharePreview(false);
    setPreviewState(null);
    setState(DEFAULT_PYEONG_SESSION_STATE);
    setPriceSectionOpen(false);
    setPriceSuggestion(null);
    setAreaSuggestion(null);
  }, []);

  const applyPyeongSuggestion = useCallback(
    (kind: 'area' | 'price') => {
      if (kind === 'area' && areaSuggestion) {
        const valueText = String(areaSuggestion.value);
        updateCalculatorSession(
          current =>
            applySuggestedField(current, {
              toolId: TOOL_ID,
              fieldName: 'area',
              value: valueText,
              sourceTool: areaSuggestion.sourceTool,
              appliedSeq: areaSuggestion.seq,
            }),
          sessionGeneration
        );
        setState(prev => ({ ...prev, unit: 'sqm', area: valueText }));
        setAreaSuggestion(null);
      } else if (kind === 'price' && priceSuggestion) {
        const valueText = String(priceSuggestion.value);
        updateCalculatorSession(
          current =>
            applySuggestedField(current, {
              toolId: TOOL_ID,
              fieldName: 'price',
              value: valueText,
              sourceTool: priceSuggestion.sourceTool,
              appliedSeq: priceSuggestion.seq,
            }),
          sessionGeneration
        );
        setState(prev => ({ ...prev, priceMode: 'unit', price: valueText }));
        setPriceSectionOpen(true);
        setPriceSuggestion(null);
      }
    },
    [areaSuggestion, priceSuggestion, sessionGeneration]
  );

  const dismissPyeongSuggestion = useCallback(
    (kind: 'area' | 'price') => {
      if (kind === 'area' && areaSuggestion) {
        updateCalculatorSession(
          current =>
            dismissSuggestion(current, {
              toolId: TOOL_ID,
              fieldName: 'area',
              dismissedSeq: areaSuggestion.seq,
            }),
          sessionGeneration
        );
        setAreaSuggestion(null);
      } else if (kind === 'price' && priceSuggestion) {
        updateCalculatorSession(
          current =>
            dismissSuggestion(current, {
              toolId: TOOL_ID,
              fieldName: 'price',
              dismissedSeq: priceSuggestion.seq,
            }),
          sessionGeneration
        );
        setPriceSuggestion(null);
      }
    },
    [areaSuggestion, priceSuggestion, sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    if (isSharePreview) return [];
    const items: SuggestionGroupItem[] = [];

    if (priceSuggestion) {
      items.push({
        id: `price:${priceSuggestion.sourceTool}:${priceSuggestion.seq}`,
        sourceTool: priceSuggestion.sourceTool,
        summaryText: `매매가 ${formatCurrencyToKoreanUnits(priceSuggestion.value)}`,
        actionLabel: '불러오기',
        onApply: () => applyPyeongSuggestion('price'),
        onDismiss: () => dismissPyeongSuggestion('price'),
      });
    }

    if (areaSuggestion) {
      items.push({
        id: `area:${areaSuggestion.sourceTool}:${areaSuggestion.seq}`,
        sourceTool: areaSuggestion.sourceTool,
        summaryText: `전용면적 ${areaSuggestion.value}㎡`,
        actionLabel: '불러오기',
        onApply: () => applyPyeongSuggestion('area'),
        onDismiss: () => dismissPyeongSuggestion('area'),
      });
    }

    return items;
  }, [
    applyPyeongSuggestion,
    areaSuggestion,
    dismissPyeongSuggestion,
    isSharePreview,
    priceSuggestion,
  ]);

  const buildShareUrl = useCallback(() => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '/tools/pyeong-calculator';
    return buildPyeongShareUrl(activeState, baseUrl);
  }, [activeState]);

  return {
    unit,
    areas,
    area,
    supply,
    conversion,
    supplyResult,
    price,
    priceSectionOpen,
    setPriceSectionOpen,
    setUnit: (nextUnit: AreaUnit) => update({ unit: nextUnit }),
    setArea: (raw: string) => update({ area: sanitizeAreaText(raw) }),
    setSupply: (raw: string) => update({ supply: sanitizeAreaText(raw) }),
    selectPreset: (squareMeters: number) =>
      update({ unit: 'sqm', area: String(squareMeters) }),
    reset: resetAllInputs,
    resetAll,
    buildShareUrl,
    isSharePreview,
    returnToMyConditions,
    applySharedConditions,
    suggestionItems,
  };
}
