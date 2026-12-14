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
  CONVERSION_MODES,
  DEFAULT_RENT_CONVERSION_QUERY,
  DEPOSIT_CHANGES,
  LEGAL_CAP_PERCENT,
  calculateRentConversion,
  parseAmountText,
  parseRateText,
  type RentConversionInput,
  type RentConversionQuery,
} from '../public.ts';
import {
  RENT_CONVERSION_PARAM_KEYS,
  RENT_CONVERSION_SHARE_QUERY_KEYS,
  buildRentConversionShareUrl,
  parseRentConversionFromSearchParams,
} from './parsers.ts';

const TOOL_ID: CalculatorToolId = 'rent-conversion-calculator';

type LeaseSharedFieldName = 'jeonse' | 'deposit' | 'rent';

const SHARED_FIELD_CONFIG: Record<
  LeaseSharedFieldName,
  {
    mode: string;
    fieldName: string;
    sharedKey: SharedFieldKey;
    label: string;
  }
> = {
  jeonse: {
    mode: 'to-rent',
    fieldName: 'jeonse',
    sharedKey: 'lease.jeonseDepositWon',
    label: '전세 보증금',
  },
  deposit: {
    mode: 'monthly',
    fieldName: 'deposit',
    sharedKey: 'lease.monthlyDepositWon',
    label: '월세 보증금',
  },
  rent: {
    mode: 'monthly',
    fieldName: 'rent',
    sharedKey: 'lease.monthlyRentWon',
    label: '월세',
  },
};

export type RentConversionAutoFilledFields = Partial<
  Record<LeaseSharedFieldName, CalculatorToolId>
>;

type RentConversionSuggestionsMap = Partial<
  Record<LeaseSharedFieldName, FieldSuggestion>
>;

function stripRentConversionParams(): void {
  stripSensitiveParamsFromCurrentUrl([...RENT_CONVERSION_SHARE_QUERY_KEYS]);
}

function toInput(query: RentConversionQuery): RentConversionInput {
  const ratePercent = parseRateText(query.rate);

  switch (query.mode) {
    case 'to-rent':
      return {
        mode: query.mode,
        ratePercent,
        jeonse: parseAmountText(query.jeonse),
        keep: parseAmountText(query.keep),
      };
    case 'to-jeonse':
      return {
        mode: query.mode,
        ratePercent,
        deposit: parseAmountText(query.deposit),
        rent: parseAmountText(query.rent),
      };
    case 'adjust':
      return {
        mode: query.mode,
        ratePercent,
        deposit: parseAmountText(query.deposit),
        rent: parseAmountText(query.rent),
        change: query.change,
        amount: parseAmountText(query.amount),
      };
  }
}

export function useRentConversion() {
  const [formState, setFormState] = useState<RentConversionQuery>(
    DEFAULT_RENT_CONVERSION_QUERY
  );
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewQuery, setPreviewQuery] = useState<RentConversionQuery | null>(
    null
  );
  const [autoFilledFields, setAutoFilledFields] =
    useState<RentConversionAutoFilledFields>({});
  const [suggestions, setSuggestions] = useState<RentConversionSuggestionsMap>(
    {}
  );
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;
    setSessionGeneration(initialSession.generation);

    const defaultDraft =
      initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};

    const nextState: RentConversionQuery = { ...DEFAULT_RENT_CONVERSION_QUERY };
    if (
      typeof defaultDraft.mode === 'string' &&
      CONVERSION_MODES.includes(
        defaultDraft.mode as (typeof CONVERSION_MODES)[number]
      )
    ) {
      nextState.mode = defaultDraft.mode as (typeof CONVERSION_MODES)[number];
    }
    if (typeof defaultDraft.keep === 'string') {
      nextState.keep = defaultDraft.keep;
    }
    if (
      typeof defaultDraft.change === 'string' &&
      DEPOSIT_CHANGES.includes(
        defaultDraft.change as (typeof DEPOSIT_CHANGES)[number]
      )
    ) {
      nextState.change =
        defaultDraft.change as (typeof DEPOSIT_CHANGES)[number];
    }
    if (typeof defaultDraft.amount === 'string') {
      nextState.amount = defaultDraft.amount;
    }
    if (typeof defaultDraft.rate === 'string') {
      nextState.rate = defaultDraft.rate;
    }

    const nextAutoFilled: RentConversionAutoFilledFields = {};
    const nextSuggestions: RentConversionSuggestionsMap = {};
    let nextSession: CalculatorSessionState = initialSession;
    let sessionChanged = false;

    for (const key of Object.keys(
      SHARED_FIELD_CONFIG
    ) as LeaseSharedFieldName[]) {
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

    setFormState(nextState);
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
        setFormState(DEFAULT_RENT_CONVERSION_QUERY);
        setAutoFilledFields({});
        setSuggestions({});
        stripRentConversionParams();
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
    if (typeof window === 'undefined') return;

    let active = true;
    queueMicrotask(() => {
      if (!active || didHydrateRef.current) return;
      didHydrateRef.current = true;

      const initialSession = readCalculatorSession();
      generationRef.current = initialSession.generation;
      setSessionGeneration(initialSession.generation);

      const searchParams = new URLSearchParams(window.location.search);
      const isShare = detectSharePreviewEntry(searchParams, {
        calculatorParamKeys: RENT_CONVERSION_PARAM_KEYS,
        hasValidInternalHandoff: false,
      });

      if (isShare) {
        const parsedQuery = parseRentConversionFromSearchParams(searchParams);
        stripRentConversionParams();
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

  const query = isSharePreview && previewQuery ? previewQuery : formState;

  const result = useMemo(
    () => calculateRentConversion(toInput(query), LEGAL_CAP_PERCENT),
    [query]
  );

  const commitSharedAmountField = useCallback(
    (fieldKey: LeaseSharedFieldName, raw: string) => {
      const cfg = SHARED_FIELD_CONFIG[fieldKey];
      const numeric = parseAmountText(raw);
      const allowZero = fieldKey === 'rent';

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
    (patch: Partial<RentConversionQuery>) => {
      if (isSharePreview) {
        setPreviewQuery(prev => (prev ? { ...prev, ...patch } : prev));
        return;
      }

      setFormState(prev => ({ ...prev, ...patch }));

      if (patch.mode !== undefined) {
        updateCalculatorSession(
          current =>
            commitToolField(current, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: 'mode',
              value: patch.mode!,
            }),
          generationRef.current
        );
      }
      if (patch.keep !== undefined) {
        updateCalculatorSession(
          current =>
            commitToolField(current, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: 'keep',
              value: patch.keep!,
            }),
          generationRef.current
        );
      }
      if (patch.change !== undefined) {
        updateCalculatorSession(
          current =>
            commitToolField(current, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: 'change',
              value: patch.change!,
            }),
          generationRef.current
        );
      }
      if (patch.amount !== undefined) {
        updateCalculatorSession(
          current =>
            commitToolField(current, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: 'amount',
              value: patch.amount!,
            }),
          generationRef.current
        );
      }
      if (patch.rate !== undefined) {
        updateCalculatorSession(
          current =>
            commitToolField(current, {
              toolId: TOOL_ID,
              mode: 'default',
              fieldName: 'rate',
              value: patch.rate!,
            }),
          generationRef.current
        );
      }

      if (patch.jeonse !== undefined) {
        setAutoFilledFields(prev => ({ ...prev, jeonse: undefined }));
        setSuggestions(prev => ({ ...prev, jeonse: undefined }));
        commitSharedAmountField('jeonse', patch.jeonse);
      }
      if (patch.deposit !== undefined) {
        setAutoFilledFields(prev => ({ ...prev, deposit: undefined }));
        setSuggestions(prev => ({ ...prev, deposit: undefined }));
        commitSharedAmountField('deposit', patch.deposit);
      }
      if (patch.rent !== undefined) {
        setAutoFilledFields(prev => ({ ...prev, rent: undefined }));
        setSuggestions(prev => ({ ...prev, rent: undefined }));
        commitSharedAmountField('rent', patch.rent);
      }
    },
    [commitSharedAmountField, isSharePreview]
  );

  const resetCurrentTool = useCallback(() => {
    setIsSharePreview(false);
    setPreviewQuery(null);
    setFormState(DEFAULT_RENT_CONVERSION_QUERY);
    setAutoFilledFields({});
    setSuggestions({});
    updateCalculatorSession(
      current =>
        resetSingleTool(current, {
          toolId: TOOL_ID,
          modes: ['default', 'to-rent', 'monthly'],
        }),
      generationRef.current
    );
  }, []);

  const resetAll = useCallback(() => {
    const latestSession = readCalculatorSession();
    generationRef.current = latestSession.generation;
    setSessionGeneration(latestSession.generation);
    setIsSharePreview(false);
    setPreviewQuery(null);
    setFormState(DEFAULT_RENT_CONVERSION_QUERY);
    setAutoFilledFields({});
    setSuggestions({});
  }, []);

  const returnToMine = useCallback(() => {
    setIsSharePreview(false);
    setPreviewQuery(null);
    hydrateNormalSession();
  }, [hydrateNormalSession]);

  const applySharePreview = useCallback(() => {
    if (!previewQuery) return;
    const applied = { ...previewQuery };
    setFormState(applied);
    updateCalculatorSession(current => {
      let next = commitToolField(current, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'mode',
        value: applied.mode,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'keep',
        value: applied.keep,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'change',
        value: applied.change,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'amount',
        value: applied.amount,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'rate',
        value: applied.rate,
      });
      for (const fieldKey of Object.keys(
        SHARED_FIELD_CONFIG
      ) as LeaseSharedFieldName[]) {
        const cfg = SHARED_FIELD_CONFIG[fieldKey];
        const numeric = parseAmountText(applied[fieldKey]);
        if (
          numeric !== null &&
          (fieldKey === 'rent' ? numeric >= 0 : numeric > 0)
        ) {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            mode: cfg.mode,
            fieldName: cfg.fieldName,
            value: applied[fieldKey],
            sharedKey: cfg.sharedKey,
            sharedValue: numeric,
          });
        }
      }
      return next;
    }, generationRef.current);

    setIsSharePreview(false);
    setPreviewQuery(null);
    setAutoFilledFields({});
    setSuggestions({});
  }, [previewQuery]);

  const applySuggestionItem = useCallback(
    (fieldKey: LeaseSharedFieldName, suggestion: FieldSuggestion) => {
      const cfg = SHARED_FIELD_CONFIG[fieldKey];
      const nextText = String(suggestion.value);

      setFormState(prev => ({ ...prev, [fieldKey]: nextText }));
      setAutoFilledFields(prev => ({
        ...prev,
        [fieldKey]: suggestion.sourceTool,
      }));
      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            mode: cfg.mode,
            fieldName: cfg.fieldName,
            value: nextText,
            sourceTool: suggestion.sourceTool,
            appliedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => ({ ...prev, [fieldKey]: undefined }));
    },
    [sessionGeneration]
  );

  const dismissSuggestionItem = useCallback(
    (fieldKey: LeaseSharedFieldName, suggestion: FieldSuggestion) => {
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
      setSuggestions(prev => ({ ...prev, [fieldKey]: undefined }));
    },
    [sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    if (isSharePreview) return [];
    const items: SuggestionGroupItem[] = [];

    for (const fieldKey of Object.keys(
      SHARED_FIELD_CONFIG
    ) as LeaseSharedFieldName[]) {
      const suggestion = suggestions[fieldKey];
      if (!suggestion || typeof suggestion.value !== 'number') continue;
      const cfg = SHARED_FIELD_CONFIG[fieldKey];
      items.push({
        id: `${fieldKey}-${suggestion.seq}`,
        sourceTool: suggestion.sourceTool,
        summaryText: `${cfg.label} ${formatCurrencyToKoreanUnits(suggestion.value)}이 있어요.`,
        actionLabel: '불러오기',
        onApply: () => applySuggestionItem(fieldKey, suggestion),
        onDismiss: () => dismissSuggestionItem(fieldKey, suggestion),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, isSharePreview, suggestions]);

  const shareUrl = useMemo(
    () =>
      buildRentConversionShareUrl('/tools/rent-conversion-calculator', query),
    [query]
  );

  return {
    query,
    result,
    isSharePreview,
    autoFilledFields,
    suggestionItems,
    shareUrl,
    update,
    reset: resetCurrentTool,
    resetAll,
    returnToMine,
    applySharePreview,
  };
}
