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
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  DEFAULT_BROKERAGE_FEE_QUERY,
  calculateBrokerageSummary,
  parseAmountText,
  type BrokerageDealType,
  type BrokerageFeeQuery,
  type BrokerageSummaryInput,
  type BrokerageTaxType,
} from '../public.ts';
import {
  BROKERAGE_FEE_QUERY_KEYS,
  buildBrokerageFeeShareUrl,
  parseBrokerageFeeFromSearchParams,
} from './parsers.ts';

const TOOL_ID: CalculatorToolId = 'brokerage-fee-calculator';

interface ModeAmountsState {
  dealType: BrokerageDealType;
  saleAmount: string;
  jeonseAmount: string;
  deposit: string;
  monthlyRent: string;
  taxType: BrokerageTaxType;
}

const DEFAULT_MODE_AMOUNTS: ModeAmountsState = {
  dealType: DEFAULT_BROKERAGE_FEE_QUERY.dealType,
  saleAmount: DEFAULT_BROKERAGE_FEE_QUERY.amount,
  jeonseAmount: '',
  deposit: DEFAULT_BROKERAGE_FEE_QUERY.deposit,
  monthlyRent: DEFAULT_BROKERAGE_FEE_QUERY.monthlyRent,
  taxType: DEFAULT_BROKERAGE_FEE_QUERY.taxType,
};

type BrokerageSharedFieldName =
  | 'saleAmount'
  | 'jeonseAmount'
  | 'deposit'
  | 'monthlyRent';

const SHARED_FIELD_CONFIG: Record<
  BrokerageSharedFieldName,
  {
    mode: BrokerageDealType;
    fieldName: string;
    sharedKey: SharedFieldKey;
    label: string;
  }
> = {
  saleAmount: {
    mode: 'sale',
    fieldName: 'amount',
    sharedKey: 'purchase.priceWon',
    label: '매매가',
  },
  jeonseAmount: {
    mode: 'jeonse',
    fieldName: 'amount',
    sharedKey: 'lease.jeonseDepositWon',
    label: '전세 보증금',
  },
  deposit: {
    mode: 'monthly',
    fieldName: 'deposit',
    sharedKey: 'lease.monthlyDepositWon',
    label: '보증금',
  },
  monthlyRent: {
    mode: 'monthly',
    fieldName: 'monthlyRent',
    sharedKey: 'lease.monthlyRentWon',
    label: '월세',
  },
};

export type BrokerageAutoFilledFields = Partial<
  Record<BrokerageSharedFieldName, CalculatorToolId>
>;

type BrokerageSuggestionsMap = Partial<
  Record<BrokerageSharedFieldName, FieldSuggestion>
>;

function stripBrokerageUrlParams(): void {
  stripSensitiveParamsFromCurrentUrl(['share', ...BROKERAGE_FEE_QUERY_KEYS]);
}

function toQuery(state: ModeAmountsState): BrokerageFeeQuery {
  return {
    dealType: state.dealType,
    amount: state.dealType === 'jeonse' ? state.jeonseAmount : state.saleAmount,
    deposit: state.deposit,
    monthlyRent: state.monthlyRent,
    taxType: state.taxType,
  };
}

function toInput(query: BrokerageFeeQuery): BrokerageSummaryInput {
  if (query.dealType === 'monthly') {
    return {
      dealType: 'monthly',
      deposit: parseAmountText(query.deposit),
      monthlyRent: parseAmountText(query.monthlyRent),
      taxType: query.taxType,
    };
  }

  return {
    dealType: query.dealType,
    amount: parseAmountText(query.amount),
    taxType: query.taxType,
  };
}

export function useBrokerageFeeCalculator() {
  const [modeState, setModeState] =
    useState<ModeAmountsState>(DEFAULT_MODE_AMOUNTS);
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewQuery, setPreviewQuery] = useState<BrokerageFeeQuery | null>(
    null
  );
  const [autoFilledFields, setAutoFilledFields] =
    useState<BrokerageAutoFilledFields>({});
  const [suggestions, setSuggestions] = useState<BrokerageSuggestionsMap>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);
  const explicitPreviewKeysRef = useRef<Set<keyof BrokerageFeeQuery>>(
    new Set()
  );

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;
    setSessionGeneration(initialSession.generation);

    const defaultValues =
      initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};

    const nextState: ModeAmountsState = { ...DEFAULT_MODE_AMOUNTS };
    if (
      defaultValues.dealType === 'sale' ||
      defaultValues.dealType === 'jeonse' ||
      defaultValues.dealType === 'monthly'
    ) {
      nextState.dealType = defaultValues.dealType;
    }
    if (
      defaultValues.taxType === 'general' ||
      defaultValues.taxType === 'simplified' ||
      defaultValues.taxType === 'unknown'
    ) {
      nextState.taxType = defaultValues.taxType;
    }

    const nextAutoFilled: BrokerageAutoFilledFields = {};
    const nextSuggestions: BrokerageSuggestionsMap = {};
    let nextSession: CalculatorSessionState = initialSession;
    let sessionChanged = false;

    for (const key of Object.keys(
      SHARED_FIELD_CONFIG
    ) as BrokerageSharedFieldName[]) {
      const cfg = SHARED_FIELD_CONFIG[key];
      const res = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        mode: cfg.mode,
        fieldName: cfg.fieldName,
        sharedKey: cfg.sharedKey,
        policy: 'auto',
      });

      if (res.action === 'keep-draft' && typeof res.draftValue === 'string') {
        nextState[key] = res.draftValue;
        if (res.draftProvenance === 'auto-filled' && res.draftSourceTool) {
          nextAutoFilled[key] = res.draftSourceTool;
        }
        if (res.suggestion) {
          nextSuggestions[key] = res.suggestion;
        }
      } else if (res.action === 'auto-fill' && res.sharedEntry) {
        const valueText = String(res.sharedEntry.value);
        nextState[key] = valueText;
        nextAutoFilled[key] = res.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          mode: cfg.mode,
          fieldName: cfg.fieldName,
          value: valueText,
          sourceTool: res.sharedEntry.sourceTool,
          appliedSeq: res.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (res.suggestion) {
        nextSuggestions[key] = res.suggestion;
      }
    }

    if (sessionChanged) {
      updateCalculatorSession(() => nextSession, initialSession.generation);
    }

    setModeState(nextState);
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
        setModeState(DEFAULT_MODE_AMOUNTS);
        setAutoFilledFields({});
        setSuggestions({});
        stripBrokerageUrlParams();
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
        calculatorParamKeys: BROKERAGE_FEE_QUERY_KEYS,
        hasValidInternalHandoff: false,
      });

      if (isShare) {
        const { query: parsedQuery, explicitKeys } =
          parseBrokerageFeeFromSearchParams(searchParams);
        explicitPreviewKeysRef.current = new Set(explicitKeys);
        stripBrokerageUrlParams();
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

  const query = useMemo(() => {
    if (isSharePreview && previewQuery) {
      return previewQuery;
    }
    return toQuery(modeState);
  }, [isSharePreview, previewQuery, modeState]);

  const result = useMemo(
    () => calculateBrokerageSummary(toInput(query)),
    [query]
  );

  const commitSharedAmountField = useCallback(
    (fieldKey: BrokerageSharedFieldName, raw: string) => {
      const cfg = SHARED_FIELD_CONFIG[fieldKey];
      const numeric = parseAmountText(raw);
      const allowZero = fieldKey === 'monthlyRent';

      updateCalculatorSession(current => {
        if (numeric !== null && (allowZero ? numeric >= 0 : numeric > 0)) {
          return commitToolField(current, {
            toolId: TOOL_ID,
            mode: cfg.mode,
            fieldName: cfg.fieldName,
            value: raw,
            sharedKey: cfg.sharedKey,
            sharedValue: numeric,
          });
        }
        return clearToolField(current, {
          toolId: TOOL_ID,
          mode: cfg.mode,
          fieldName: cfg.fieldName,
          emptyValue: '',
          sharedKey: cfg.sharedKey,
        });
      }, generationRef.current);
    },
    []
  );

  const update = useCallback(
    (patch: Partial<BrokerageFeeQuery>) => {
      if (isSharePreview) {
        setPreviewQuery(prev => (prev ? { ...prev, ...patch } : prev));
        for (const k of Object.keys(patch)) {
          explicitPreviewKeysRef.current.add(k as keyof BrokerageFeeQuery);
        }
        return;
      }

      const activeDealType = patch.dealType ?? modeState.dealType;

      setModeState(prev => {
        const next = { ...prev };
        if (patch.dealType !== undefined) next.dealType = patch.dealType;
        if (patch.taxType !== undefined) next.taxType = patch.taxType;
        if (patch.amount !== undefined) {
          if (activeDealType === 'jeonse') next.jeonseAmount = patch.amount;
          else next.saleAmount = patch.amount;
        }
        if (patch.deposit !== undefined) next.deposit = patch.deposit;
        if (patch.monthlyRent !== undefined) {
          next.monthlyRent = patch.monthlyRent;
        }
        return next;
      });

      if (patch.dealType !== undefined || patch.taxType !== undefined) {
        updateCalculatorSession(current => {
          let next = current;
          if (patch.dealType !== undefined) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: 'dealType',
              value: patch.dealType,
            });
          }
          if (patch.taxType !== undefined) {
            next = commitToolField(next, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: 'taxType',
              value: patch.taxType,
            });
          }
          return next;
        }, generationRef.current);
      }

      if (patch.amount !== undefined) {
        const targetKey: BrokerageSharedFieldName =
          activeDealType === 'jeonse' ? 'jeonseAmount' : 'saleAmount';
        commitSharedAmountField(targetKey, patch.amount);
        setAutoFilledFields(prev => {
          if (!(targetKey in prev)) return prev;
          const next = { ...prev };
          delete next[targetKey];
          return next;
        });
        setSuggestions(prev => {
          if (!(targetKey in prev)) return prev;
          const next = { ...prev };
          delete next[targetKey];
          return next;
        });
      }

      if (patch.deposit !== undefined) {
        commitSharedAmountField('deposit', patch.deposit);
        setAutoFilledFields(prev => {
          if (!('deposit' in prev)) return prev;
          const next = { ...prev };
          delete next.deposit;
          return next;
        });
        setSuggestions(prev => {
          if (!('deposit' in prev)) return prev;
          const next = { ...prev };
          delete next.deposit;
          return next;
        });
      }

      if (patch.monthlyRent !== undefined) {
        commitSharedAmountField('monthlyRent', patch.monthlyRent);
        setAutoFilledFields(prev => {
          if (!('monthlyRent' in prev)) return prev;
          const next = { ...prev };
          delete next.monthlyRent;
          return next;
        });
        setSuggestions(prev => {
          if (!('monthlyRent' in prev)) return prev;
          const next = { ...prev };
          delete next.monthlyRent;
          return next;
        });
      }
    },
    [commitSharedAmountField, isSharePreview, modeState.dealType]
  );

  const returnToMyConditions = useCallback(() => {
    stripBrokerageUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    hydrateNormalSession();
  }, [hydrateNormalSession]);

  const applySharedConditions = useCallback(() => {
    if (!previewQuery) return;
    stripBrokerageUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    setAutoFilledFields({});
    setSuggestions({});

    setModeState(prev => ({
      ...prev,
      dealType: previewQuery.dealType,
      taxType: previewQuery.taxType,
      ...(previewQuery.dealType === 'sale'
        ? { saleAmount: previewQuery.amount }
        : previewQuery.dealType === 'jeonse'
          ? { jeonseAmount: previewQuery.amount }
          : {
              deposit: previewQuery.deposit,
              monthlyRent: previewQuery.monthlyRent,
            }),
    }));

    updateCalculatorSession(current => {
      let next = current;
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'dealType',
        value: previewQuery.dealType,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'taxType',
        value: previewQuery.taxType,
      });
      return next;
    }, generationRef.current);

    const explicit = explicitPreviewKeysRef.current;
    if (previewQuery.dealType === 'sale' && explicit.has('amount')) {
      commitSharedAmountField('saleAmount', previewQuery.amount);
    } else if (previewQuery.dealType === 'jeonse' && explicit.has('amount')) {
      commitSharedAmountField('jeonseAmount', previewQuery.amount);
    } else if (previewQuery.dealType === 'monthly') {
      if (explicit.has('deposit')) {
        commitSharedAmountField('deposit', previewQuery.deposit);
      }
      if (explicit.has('monthlyRent')) {
        commitSharedAmountField('monthlyRent', previewQuery.monthlyRent);
      }
    }
  }, [commitSharedAmountField, previewQuery]);

  const reset = useCallback(() => {
    stripBrokerageUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    setModeState(DEFAULT_MODE_AMOUNTS);
    setAutoFilledFields({});

    const updated = updateCalculatorSession(
      current =>
        resetSingleTool(current, {
          toolId: TOOL_ID,
          modes: ['sale', 'jeonse', 'monthly', 'default'],
        }),
      generationRef.current
    );

    const nextSuggestions: BrokerageSuggestionsMap = {};
    for (const key of Object.keys(
      SHARED_FIELD_CONFIG
    ) as BrokerageSharedFieldName[]) {
      const cfg = SHARED_FIELD_CONFIG[key];
      const res = resolveFieldHydration(updated.state, {
        toolId: TOOL_ID,
        mode: cfg.mode,
        fieldName: cfg.fieldName,
        sharedKey: cfg.sharedKey,
        policy: 'auto',
      });
      if (res.suggestion) {
        nextSuggestions[key] = res.suggestion;
      }
    }
    setSuggestions(nextSuggestions);
  }, []);

  const resetAll = useCallback(() => {
    generationRef.current = readCalculatorSession().generation;
    setSessionGeneration(generationRef.current);
    stripBrokerageUrlParams();
    setIsSharePreview(false);
    setPreviewQuery(null);
    setModeState(DEFAULT_MODE_AMOUNTS);
    setAutoFilledFields({});
    setSuggestions({});
  }, []);

  const applyBrokerageSuggestion = useCallback(
    (fieldKey: BrokerageSharedFieldName, suggestion: FieldSuggestion) => {
      const cfg = SHARED_FIELD_CONFIG[fieldKey];
      const valueText = String(suggestion.value);

      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            mode: cfg.mode,
            fieldName: cfg.fieldName,
            value: valueText,
            sourceTool: suggestion.sourceTool,
            appliedSeq: suggestion.seq,
          }),
        sessionGeneration
      );

      setModeState(prev => ({
        ...prev,
        [fieldKey]: valueText,
      }));
      setAutoFilledFields(prev => {
        if (!(fieldKey in prev)) return prev;
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
      setSuggestions(prev => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    },
    [sessionGeneration]
  );

  const dismissBrokerageSuggestion = useCallback(
    (fieldKey: BrokerageSharedFieldName, suggestion: FieldSuggestion) => {
      const cfg = SHARED_FIELD_CONFIG[fieldKey];
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
            mode: cfg.mode,
            fieldName: cfg.fieldName,
            dismissedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    },
    [sessionGeneration]
  );

  const activeFieldKeys: BrokerageSharedFieldName[] = useMemo(() => {
    if (query.dealType === 'sale') return ['saleAmount'];
    if (query.dealType === 'jeonse') return ['jeonseAmount'];
    return ['deposit', 'monthlyRent'];
  }, [query.dealType]);

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    if (isSharePreview) return [];

    const items: SuggestionGroupItem[] = [];
    for (const key of activeFieldKeys) {
      const s = suggestions[key];
      if (!s) continue;
      const cfg = SHARED_FIELD_CONFIG[key];
      const actionLabel = s.reason === 'after-reset' ? '불러오기' : '적용';
      items.push({
        id: `${key}:${s.sourceTool}:${s.seq}`,
        sourceTool: s.sourceTool,
        summaryText: `${cfg.label} ${formatCurrencyToKoreanUnits(Number(s.value))}`,
        actionLabel,
        onApply: () => applyBrokerageSuggestion(key, s),
        onDismiss: () => dismissBrokerageSuggestion(key, s),
      });
    }
    return items;
  }, [
    activeFieldKeys,
    applyBrokerageSuggestion,
    dismissBrokerageSuggestion,
    isSharePreview,
    suggestions,
  ]);

  const activeAutoFilled = useMemo(() => {
    if (query.dealType === 'sale') {
      return { amount: autoFilledFields.saleAmount };
    }
    if (query.dealType === 'jeonse') {
      return { amount: autoFilledFields.jeonseAmount };
    }
    return {
      deposit: autoFilledFields.deposit,
      monthlyRent: autoFilledFields.monthlyRent,
    };
  }, [autoFilledFields, query.dealType]);

  const buildShareUrl = useCallback(() => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '/tools/brokerage-fee-calculator';
    return buildBrokerageFeeShareUrl(query, baseUrl);
  }, [query]);

  return {
    query,
    result,
    update,
    reset,
    resetAll,
    buildShareUrl,
    isSharePreview,
    returnToMyConditions,
    applySharedConditions,
    autoFilledFields: activeAutoFilled,
    suggestionItems,
  };
}
