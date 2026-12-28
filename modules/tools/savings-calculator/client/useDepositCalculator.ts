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
  monthsToExactYears,
  recordAutoFilledField,
  resetSingleTool,
  resolveFieldHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import {
  formatNumberWithCommas,
  parseFormattedNumber,
} from '@/shared/domain/money-formatting';
import {
  monthsToTerm,
  normalizeExtraMonths,
  termToMonths,
  toShareableTerm,
  type TermInput,
  type TermUnit,
} from '@/shared/domain/term-input';
import {
  DEPOSIT_CALCULATOR_PARAM_KEYS,
  DEPOSIT_QUERY_PARSERS,
  SAVINGS_SHARE_QUERY_KEYS,
  buildDepositShareUrl,
  calculateDeposit,
  type InterestType,
  type TaxType,
} from '../public.ts';

const TOOL_ID: CalculatorToolId = 'savings-calculator';
const DEPOSIT_MODE = 'deposit';
const INSTALLMENT_MODE = 'installment';

interface DepositFormState {
  amount: number;
  period: number;
  /** 연 단위로 볼 때 1년이 안 되는 나머지 개월 */
  periodExtraMonths: number;
  periodMode?: TermUnit;
  rate: number;
  interestType: InterestType;
  taxType: TaxType;
  customTaxRate: number;
  hasCalculated: boolean;
}

const DEFAULT_DEPOSIT_STATE: DepositFormState = {
  amount: 0,
  period: 0,
  periodExtraMonths: 0,
  periodMode: undefined,
  rate: 0,
  interestType: 'simple',
  taxType: 'general',
  customTaxRate: 9.5,
  hasCalculated: false,
};

interface DepositSuggestionsState {
  rate?: FieldSuggestion<'savings.annualRate'>;
  periodMonths?: FieldSuggestion<'savings.periodMonths'>;
  interestType?: FieldSuggestion<'savings.interestType'>;
  taxType?: FieldSuggestion<'savings.taxType'>;
  customTaxRate?: FieldSuggestion<'savings.customTaxRate'>;
}

function stripSavingsUrlParams(): void {
  stripSensitiveParamsFromCurrentUrl([...SAVINGS_SHARE_QUERY_KEYS]);
}

function formatPeriodDisplay(months: number): string {
  const exactYears = monthsToExactYears(months);
  return exactYears !== null
    ? `${exactYears}년 (${months}개월)`
    : `${months}개월`;
}

export function useDepositCalculator() {
  const [formState, setFormState] = useState<DepositFormState>(
    DEFAULT_DEPOSIT_STATE
  );
  const [showResults, setShowResults] = useState(false);
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewState, setPreviewState] = useState<DepositFormState | null>(
    null
  );
  const [suggestions, setSuggestions] = useState<DepositSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;
    setSessionGeneration(initialSession.generation);

    const draft =
      initialSession.drafts[getDraftKey(TOOL_ID, DEPOSIT_MODE)]?.values ?? {};
    const nextState: DepositFormState = {
      amount:
        typeof draft.amount === 'number' &&
        Number.isFinite(draft.amount) &&
        draft.amount >= 0
          ? Math.round(draft.amount)
          : 0,
      period:
        typeof draft.period === 'number' &&
        Number.isFinite(draft.period) &&
        draft.period >= 0
          ? Math.round(draft.period)
          : 0,
      periodMode:
        draft.periodMode === 'year' || draft.periodMode === 'month'
          ? draft.periodMode
          : undefined,
      periodExtraMonths: normalizeExtraMonths(
        draft.periodExtraMonths,
        draft.periodMode === 'year' ? 'year' : undefined
      ),
      rate:
        typeof draft.rate === 'number' &&
        Number.isFinite(draft.rate) &&
        draft.rate >= 0
          ? draft.rate
          : 0,
      interestType:
        draft.interestType === 'simple' || draft.interestType === 'compound'
          ? draft.interestType
          : 'simple',
      taxType:
        draft.taxType === 'general' ||
        draft.taxType === 'tax-benefit' ||
        draft.taxType === 'tax-free'
          ? draft.taxType
          : 'general',
      customTaxRate:
        typeof draft.customTaxRate === 'number' &&
        Number.isFinite(draft.customTaxRate) &&
        draft.customTaxRate >= 0
          ? draft.customTaxRate
          : 9.5,
      hasCalculated: draft.hasCalculated === true,
    };

    let nextSession: CalculatorSessionState = initialSession;
    let sessionChanged = false;
    const nextSuggestions: DepositSuggestionsState = {};

    const rateRes = resolveFieldHydration(nextSession, {
      toolId: TOOL_ID,
      mode: DEPOSIT_MODE,
      fieldName: 'rate',
      sharedKey: 'savings.annualRate',
      policy: 'auto',
    });
    if (rateRes.action === 'keep-draft') {
      if (rateRes.suggestion) nextSuggestions.rate = rateRes.suggestion;
    } else if (
      rateRes.action === 'auto-fill' &&
      rateRes.sharedEntry &&
      typeof rateRes.sharedEntry.value === 'number'
    ) {
      nextState.rate = rateRes.sharedEntry.value;
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'rate',
        value: nextState.rate,
        sourceTool: rateRes.sharedEntry.sourceTool,
        appliedSeq: rateRes.sharedEntry.seq,
      });
      sessionChanged = true;
    } else if (rateRes.suggestion) {
      nextSuggestions.rate = rateRes.suggestion;
    }

    const periodRes = resolveFieldHydration(nextSession, {
      toolId: TOOL_ID,
      mode: DEPOSIT_MODE,
      fieldName: 'periodMonths',
      sharedKey: 'savings.periodMonths',
      policy: 'auto',
    });
    if (periodRes.action === 'keep-draft') {
      if (periodRes.suggestion) {
        nextSuggestions.periodMonths = periodRes.suggestion;
      }
    } else if (
      periodRes.action === 'auto-fill' &&
      periodRes.sharedEntry &&
      typeof periodRes.sharedEntry.value === 'number' &&
      periodRes.sharedEntry.value > 0
    ) {
      const months = Math.round(periodRes.sharedEntry.value);
      const otherDraft =
        nextSession.drafts[getDraftKey(TOOL_ID, INSTALLMENT_MODE)]?.values ??
        {};
      const preferredMode =
        otherDraft.periodMode === 'year' || otherDraft.periodMode === 'month'
          ? otherDraft.periodMode
          : null;
      nextState.periodExtraMonths = 0;
      if (preferredMode === 'month') {
        nextState.periodMode = 'month';
        nextState.period = months;
      } else {
        const exactYears = monthsToExactYears(months);
        nextState.periodMode = exactYears !== null ? 'year' : 'month';
        nextState.period = exactYears !== null ? exactYears : months;
      }
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'periodMonths',
        value: months,
        sourceTool: periodRes.sharedEntry.sourceTool,
        appliedSeq: periodRes.sharedEntry.seq,
      });
      nextSession = commitToolField(nextSession, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'periodMode',
        value: nextState.periodMode,
      });
      nextSession = commitToolField(nextSession, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'period',
        value: nextState.period,
      });
      sessionChanged = true;
    } else if (periodRes.suggestion) {
      nextSuggestions.periodMonths = periodRes.suggestion;
    }

    const interestRes = resolveFieldHydration(nextSession, {
      toolId: TOOL_ID,
      mode: DEPOSIT_MODE,
      fieldName: 'interestType',
      sharedKey: 'savings.interestType',
      policy: 'auto',
    });
    if (interestRes.action === 'keep-draft') {
      if (interestRes.suggestion) {
        nextSuggestions.interestType = interestRes.suggestion;
      }
    } else if (
      interestRes.action === 'auto-fill' &&
      interestRes.sharedEntry &&
      (interestRes.sharedEntry.value === 'simple' ||
        interestRes.sharedEntry.value === 'compound')
    ) {
      nextState.interestType = interestRes.sharedEntry.value;
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'interestType',
        value: nextState.interestType,
        sourceTool: interestRes.sharedEntry.sourceTool,
        appliedSeq: interestRes.sharedEntry.seq,
      });
      sessionChanged = true;
    } else if (interestRes.suggestion) {
      nextSuggestions.interestType = interestRes.suggestion;
    }

    const taxRes = resolveFieldHydration(nextSession, {
      toolId: TOOL_ID,
      mode: DEPOSIT_MODE,
      fieldName: 'taxType',
      sharedKey: 'savings.taxType',
      policy: 'auto',
    });
    if (taxRes.action === 'keep-draft') {
      if (taxRes.suggestion) nextSuggestions.taxType = taxRes.suggestion;
    } else if (
      taxRes.action === 'auto-fill' &&
      taxRes.sharedEntry &&
      (taxRes.sharedEntry.value === 'general' ||
        taxRes.sharedEntry.value === 'tax-benefit' ||
        taxRes.sharedEntry.value === 'tax-free')
    ) {
      nextState.taxType = taxRes.sharedEntry.value;
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'taxType',
        value: nextState.taxType,
        sourceTool: taxRes.sharedEntry.sourceTool,
        appliedSeq: taxRes.sharedEntry.seq,
      });
      sessionChanged = true;
    } else if (taxRes.suggestion) {
      nextSuggestions.taxType = taxRes.suggestion;
    }

    const customTaxRes = resolveFieldHydration(nextSession, {
      toolId: TOOL_ID,
      mode: DEPOSIT_MODE,
      fieldName: 'customTaxRate',
      sharedKey: 'savings.customTaxRate',
      policy: 'auto',
    });
    if (customTaxRes.action === 'keep-draft') {
      if (customTaxRes.suggestion) {
        nextSuggestions.customTaxRate = customTaxRes.suggestion;
      }
    } else if (
      customTaxRes.action === 'auto-fill' &&
      customTaxRes.sharedEntry &&
      typeof customTaxRes.sharedEntry.value === 'number'
    ) {
      nextState.customTaxRate = customTaxRes.sharedEntry.value;
      nextSession = recordAutoFilledField(nextSession, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'customTaxRate',
        value: nextState.customTaxRate,
        sourceTool: customTaxRes.sharedEntry.sourceTool,
        appliedSeq: customTaxRes.sharedEntry.seq,
      });
      sessionChanged = true;
    } else if (customTaxRes.suggestion) {
      nextSuggestions.customTaxRate = customTaxRes.suggestion;
    }

    if (sessionChanged) {
      updateCalculatorSession(() => nextSession, initialSession.generation);
    }

    setFormState(nextState);
    setSuggestions(nextSuggestions);
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        setIsSharePreview(false);
        setPreviewState(null);
        setFormState(DEFAULT_DEPOSIT_STATE);
        setShowResults(false);
        setSuggestions({});
        stripSavingsUrlParams();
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

      const params = new URLSearchParams(window.location.search);
      const isInstallmentUrl =
        params.get('tab') === 'installment' ||
        (params.has('monthly') && !params.has('amount'));
      const isShare =
        !isInstallmentUrl &&
        detectSharePreviewEntry(params, {
          calculatorParamKeys: DEPOSIT_CALCULATOR_PARAM_KEYS,
          hasValidInternalHandoff: false,
        });

      if (isShare) {
        const parsedAmount = DEPOSIT_QUERY_PARSERS.amount.parseServerSide(
          params.get('amount') ?? undefined
        );
        const parsedPeriod = DEPOSIT_QUERY_PARSERS.period.parseServerSide(
          params.get('period') ?? undefined
        );
        const parsedPeriodMode =
          DEPOSIT_QUERY_PARSERS.periodMode.parseServerSide(
            params.get('periodMode') ?? undefined
          );
        const parsedRate = DEPOSIT_QUERY_PARSERS.rate.parseServerSide(
          params.get('rate') ?? undefined
        );
        const parsedInterestType =
          DEPOSIT_QUERY_PARSERS.interestType.parseServerSide(
            params.get('interestType') ?? undefined
          );
        const parsedTaxType = DEPOSIT_QUERY_PARSERS.taxType.parseServerSide(
          params.get('taxType') ?? undefined
        );
        const parsedCustomTaxRate =
          DEPOSIT_QUERY_PARSERS.customTaxRate.parseServerSide(
            params.get('customTaxRate') ?? undefined
          );

        stripSavingsUrlParams();
        setPreviewState({
          amount: Math.max(0, Math.round(parsedAmount)),
          period: Math.max(0, Math.round(parsedPeriod)),
          periodExtraMonths: 0,
          periodMode: parsedPeriodMode ?? undefined,
          rate: Math.max(0, parsedRate),
          interestType: parsedInterestType,
          taxType: parsedTaxType,
          customTaxRate: Math.max(0, parsedCustomTaxRate),
          hasCalculated:
            parsedAmount > 0 &&
            parsedRate >= 0 &&
            parsedPeriod > 0 &&
            Boolean(parsedPeriodMode),
        });
        setIsSharePreview(true);
        return;
      }

      hydrateNormalSession();
    });

    return () => {
      active = false;
    };
  }, [hydrateNormalSession]);

  const activeState = isSharePreview && previewState ? previewState : formState;

  const amount = String(activeState.amount);
  const amountDisplay = useMemo(
    () => formatNumberWithCommas(activeState.amount),
    [activeState.amount]
  );
  const rate = String(activeState.rate);
  const periodMode = activeState.periodMode;
  const period = String(activeState.period);
  const periodExtraMonths = activeState.periodExtraMonths;
  const interestType = activeState.interestType;
  const taxType = activeState.taxType;
  const customTaxRate = String(activeState.customTaxRate);
  const hasCalculated = activeState.hasCalculated;

  const amountValue = activeState.amount;
  const rateValue = activeState.rate;
  const periodInput = useMemo<TermInput>(
    () => ({
      value: activeState.period,
      extraMonths: activeState.periodExtraMonths,
    }),
    [activeState.period, activeState.periodExtraMonths]
  );
  const months = termToMonths(periodInput, periodMode ?? 'month');
  const customTaxRateValue = activeState.customTaxRate;

  const canCalculate = useMemo(() => {
    if (!periodMode) return false;
    return amountValue > 0 && rateValue >= 0 && months > 0;
  }, [amountValue, rateValue, months, periodMode]);

  const result = useMemo(() => {
    if (!canCalculate || !periodMode) return null;

    return calculateDeposit(
      amountValue,
      rateValue,
      months,
      interestType,
      taxType,
      true,
      customTaxRateValue
    );
  }, [
    canCalculate,
    amountValue,
    rateValue,
    months,
    periodMode,
    interestType,
    taxType,
    customTaxRateValue,
  ]);

  const commitField = useCallback(
    (
      fieldName: string,
      value: string | number | boolean,
      sharedKey?: SharedFieldKey,
      sharedValue?: string | number | boolean | null
    ) => {
      if (isSharePreview) return;

      updateCalculatorSession(current => {
        if (sharedKey && sharedValue === null) {
          return clearToolField(current, {
            toolId: TOOL_ID,
            mode: DEPOSIT_MODE,
            fieldName,
            emptyValue: typeof value === 'number' ? 0 : '',
            sharedKey,
          });
        }
        return commitToolField(current, {
          toolId: TOOL_ID,
          mode: DEPOSIT_MODE,
          fieldName,
          value,
          sharedKey,
          sharedValue: sharedValue ?? undefined,
        });
      }, generationRef.current);
    },
    [isSharePreview]
  );

  const patchState = useCallback(
    (updater: (prev: DepositFormState) => DepositFormState) => {
      if (isSharePreview) {
        setPreviewState(prev => (prev ? updater(prev) : prev));
        return;
      }
      setFormState(prev => updater(prev));
    },
    [isSharePreview]
  );

  const commitPeriod = (next: TermInput, unit: TermUnit | undefined) => {
    patchState(prev => ({
      ...prev,
      period: next.value,
      periodExtraMonths: next.extraMonths,
    }));
    commitField('period', next.value);
    commitField('periodExtraMonths', next.extraMonths);
    const nextMonths = unit ? termToMonths(next, unit) : 0;
    if (nextMonths > 0) {
      commitField(
        'periodMonths',
        nextMonths,
        'savings.periodMonths',
        nextMonths
      );
    }
  };

  const handlePeriodModeChange = (newMode: TermUnit) => {
    if (newMode === periodMode) return;

    patchState(prev => ({ ...prev, periodMode: newMode }));
    commitField('periodMode', newMode);
    commitPeriod(
      periodMode ? monthsToTerm(months, newMode) : periodInput,
      newMode
    );
  };

  const resetCurrentTool = () => {
    setIsSharePreview(false);
    setPreviewState(null);
    setFormState(DEFAULT_DEPOSIT_STATE);
    setShowResults(false);
    setSuggestions({});
    updateCalculatorSession(current => {
      const installmentKey = getDraftKey(TOOL_ID, INSTALLMENT_MODE);
      const preservedInstallment = current.drafts[installmentKey];
      const reset = resetSingleTool(current, {
        toolId: TOOL_ID,
        modes: [DEPOSIT_MODE],
      });
      if (!preservedInstallment) return reset;
      return {
        ...reset,
        drafts: {
          ...reset.drafts,
          [installmentKey]: preservedInstallment,
        },
      };
    }, generationRef.current);
  };

  const resetAll = () => {
    const latestSession = readCalculatorSession();
    generationRef.current = latestSession.generation;
    setSessionGeneration(latestSession.generation);
    setIsSharePreview(false);
    setPreviewState(null);
    setFormState(DEFAULT_DEPOSIT_STATE);
    setShowResults(false);
    setSuggestions({});
  };

  const handleAmountChange = (value: string) => {
    const numValue = Math.max(0, parseFormattedNumber(value));
    patchState(prev => ({ ...prev, amount: numValue }));
    commitField('amount', numValue);
  };

  const handleRateChange = (value: string) => {
    const parsed = Number(value);
    const numValue = Number.isFinite(parsed)
      ? Math.min(Math.max(parsed, 0), 100)
      : 0;
    patchState(prev => ({ ...prev, rate: numValue }));
    setSuggestions(prev => ({ ...prev, rate: undefined }));
    commitField('rate', numValue, 'savings.annualRate', numValue);
  };

  const handlePeriodChange = (value: string) => {
    const parsed = Number(value);
    setSuggestions(prev => ({ ...prev, periodMonths: undefined }));
    commitPeriod(
      {
        value: Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : 0,
        extraMonths: 0,
      },
      periodMode
    );
  };

  const handleCalculate = () => {
    if (canCalculate && result) {
      patchState(prev => ({ ...prev, hasCalculated: true }));
      commitField('hasCalculated', true);
      setShowResults(true);
    }
  };

  const addToAmount = (add: number) => {
    const newValue = Math.min((amountValue || 0) + add, 1000000000000);
    patchState(prev => ({ ...prev, amount: newValue }));
    commitField('amount', newValue);
  };

  const addToRate = (add: number) => {
    const newValue = Number(
      Math.min(Math.max((rateValue || 0) + add, 0), 100).toFixed(2)
    );
    patchState(prev => ({ ...prev, rate: newValue }));
    setSuggestions(prev => ({ ...prev, rate: undefined }));
    commitField('rate', newValue, 'savings.annualRate', newValue);
  };

  const addToPeriod = (add: number) => {
    if (!periodMode) return;
    const added = periodMode === 'year' ? add * 12 : add;
    setSuggestions(prev => ({ ...prev, periodMonths: undefined }));
    commitPeriod(
      monthsToTerm(Math.min(Math.max(months + added, 0), 600), periodMode),
      periodMode
    );
  };

  const returnToMine = () => {
    setIsSharePreview(false);
    setPreviewState(null);
    setShowResults(false);
    hydrateNormalSession();
  };

  const applySharePreview = () => {
    if (!previewState) return;
    const applied = { ...previewState };
    setFormState(applied);
    updateCalculatorSession(current => {
      let next = commitToolField(current, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'amount',
        value: applied.amount,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'rate',
        value: applied.rate,
        sharedKey: 'savings.annualRate',
        sharedValue: applied.rate,
      });
      if (applied.periodMode) {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: DEPOSIT_MODE,
          fieldName: 'periodMode',
          value: applied.periodMode,
        });
      }
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'period',
        value: applied.period,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'periodExtraMonths',
        value: applied.periodExtraMonths,
      });
      const months = applied.periodMode
        ? termToMonths(
            { value: applied.period, extraMonths: applied.periodExtraMonths },
            applied.periodMode
          )
        : 0;
      if (months > 0) {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: DEPOSIT_MODE,
          fieldName: 'periodMonths',
          value: months,
          sharedKey: 'savings.periodMonths',
          sharedValue: months,
        });
      }
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'interestType',
        value: applied.interestType,
        sharedKey: 'savings.interestType',
        sharedValue: applied.interestType,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'taxType',
        value: applied.taxType,
        sharedKey: 'savings.taxType',
        sharedValue: applied.taxType,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'customTaxRate',
        value: applied.customTaxRate,
        sharedKey: 'savings.customTaxRate',
        sharedValue: applied.customTaxRate,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: DEPOSIT_MODE,
        fieldName: 'hasCalculated',
        value: applied.hasCalculated,
      });
      return next;
    }, generationRef.current);

    setIsSharePreview(false);
    setPreviewState(null);
    setSuggestions({});
  };

  const applySuggestionItem = useCallback(
    (
      key: keyof DepositSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      if (key === 'rate' && typeof suggestion.value === 'number') {
        const val = suggestion.value;
        setFormState(prev => ({ ...prev, rate: val }));
      } else if (
        key === 'periodMonths' &&
        typeof suggestion.value === 'number'
      ) {
        const months = Math.max(1, Math.round(suggestion.value));
        const exactYears = monthsToExactYears(months);
        const nextMode: 'year' | 'month' =
          exactYears !== null ? 'year' : 'month';
        const nextPeriod = exactYears !== null ? exactYears : months;
        setFormState(prev => ({
          ...prev,
          periodMode: nextMode,
          period: nextPeriod,
          periodExtraMonths: 0,
        }));
      } else if (
        key === 'interestType' &&
        (suggestion.value === 'simple' || suggestion.value === 'compound')
      ) {
        const val = suggestion.value;
        setFormState(prev => ({ ...prev, interestType: val }));
      } else if (
        key === 'taxType' &&
        (suggestion.value === 'general' ||
          suggestion.value === 'tax-benefit' ||
          suggestion.value === 'tax-free')
      ) {
        const val = suggestion.value;
        setFormState(prev => ({ ...prev, taxType: val }));
      } else if (
        key === 'customTaxRate' &&
        typeof suggestion.value === 'number'
      ) {
        const val = suggestion.value;
        setFormState(prev => ({ ...prev, customTaxRate: val }));
      }

      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            mode: DEPOSIT_MODE,
            fieldName,
            value: suggestion.value,
            sourceTool: suggestion.sourceTool,
            appliedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [sessionGeneration]
  );

  const dismissSuggestionItem = useCallback(
    (
      key: keyof DepositSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
            mode: DEPOSIT_MODE,
            fieldName,
            dismissedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    if (isSharePreview) return [];
    const items: SuggestionGroupItem[] = [];

    if (suggestions.rate && typeof suggestions.rate.value === 'number') {
      const s = suggestions.rate;
      items.push({
        id: 'deposit-rate',
        sourceTool: s.sourceTool,
        summaryText: `적금 탭에서 비교 중인 이자율 연 ${s.value}%가 있어요.`,
        actionLabel: '이자율 적용',
        onApply: () => applySuggestionItem('rate', s, 'rate'),
        onDismiss: () => dismissSuggestionItem('rate', s, 'rate'),
      });
    }

    if (
      suggestions.periodMonths &&
      typeof suggestions.periodMonths.value === 'number'
    ) {
      const s = suggestions.periodMonths;
      items.push({
        id: 'deposit-period',
        sourceTool: s.sourceTool,
        summaryText: `적금 탭의 기간 ${formatPeriodDisplay(s.value)}이 있어요.`,
        actionLabel: '기간 적용',
        onApply: () => applySuggestionItem('periodMonths', s, 'periodMonths'),
        onDismiss: () =>
          dismissSuggestionItem('periodMonths', s, 'periodMonths'),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, isSharePreview, suggestions]);

  const shareUrl = useMemo(() => {
    const shareable = toShareableTerm(periodInput, periodMode);
    return buildDepositShareUrl('/tools/savings-calculator', {
      amount: amountValue,
      period: shareable.value,
      periodMode: shareable.unit,
      rate: rateValue,
      interestType,
      taxType,
      customTaxRate: customTaxRateValue,
    });
  }, [
    amountValue,
    periodInput,
    periodMode,
    rateValue,
    interestType,
    taxType,
    customTaxRateValue,
  ]);

  return {
    amount,
    amountDisplay,
    rate,
    periodMode,
    period,
    periodExtraMonths,
    interestType,
    taxType,
    customTaxRate,
    showResults,
    hasCalculated,
    canCalculate,
    result,
    isSharePreview,
    suggestionItems,
    shareUrl,
    setRate: handleRateChange,
    setPeriod: handlePeriodChange,
    setInterestType: (value: InterestType) => {
      patchState(prev => ({ ...prev, interestType: value }));
      commitField('interestType', value, 'savings.interestType', value);
    },
    setTaxType: (value: TaxType) => {
      patchState(prev => ({ ...prev, taxType: value }));
      commitField('taxType', value, 'savings.taxType', value);
    },
    setCustomTaxRate: (value: string) => {
      const parsed = Number(value);
      const next = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
      patchState(prev => ({ ...prev, customTaxRate: next }));
      commitField('customTaxRate', next, 'savings.customTaxRate', next);
    },
    setShowResults,
    handlePeriodModeChange,
    handleReset: resetCurrentTool,
    resetAll,
    returnToMine,
    applySharePreview,
    handleAmountChange,
    handleCalculate,
    addToAmount,
    addToRate,
    addToPeriod,
  };
}
