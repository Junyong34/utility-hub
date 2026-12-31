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
  resetSingleTool,
  resolveFieldHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import {
  consumeHandoff,
  type LoanScheduleHandoffPayload,
} from '@/shared/client/session-handoff';
import { useCalculationCompleteEvent } from '@/shared/client/use-calculation-complete-event';
import {
  formatCurrencyToKoreanUnits,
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
  LOAN_CALCULATOR_PARAM_KEYS,
  LOAN_LIMITS,
  LOAN_QUERY_PARSERS,
  LOAN_SHARE_QUERY_KEYS,
  buildLoanShareUrl,
  calculateLoan,
  clampLoanPrincipal,
  clampLoanTerm,
  type LoanConditions,
  type RepaymentMethod,
} from '../public.ts';

const TOOL_ID: CalculatorToolId = 'loan-calculator';
const LOAN_MODE = 'loan';
const PREPAYMENT_MODE = 'prepayment';

interface LoanFormState {
  principal: number;
  rate: number;
  term: number;
  /** 연 단위로 볼 때 1년이 안 되는 나머지 개월 */
  termExtraMonths: number;
  termMode?: TermUnit;
  method: RepaymentMethod;
  hasCalculated: boolean;
}

const DEFAULT_LOAN_FORM_STATE: LoanFormState = {
  principal: 0,
  rate: 0,
  term: 0,
  termExtraMonths: 0,
  termMode: undefined,
  method: 'equal-payment',
  hasCalculated: false,
};

interface LoanSuggestionsState {
  principal?: FieldSuggestion;
  rate?: FieldSuggestion;
  termMonths?: FieldSuggestion;
  method?: FieldSuggestion;
}

/** 예전에 저장한 값이나 공유 링크도 직접 입력과 같은 상한을 따른다. */
function clampLoanState(state: LoanFormState): LoanFormState {
  const term = clampLoanTerm(state.term, state.termMode ?? 'month');
  return {
    ...state,
    principal: clampLoanPrincipal(state.principal),
    rate: Math.min(Math.max(state.rate, 0), LOAN_LIMITS.annualRate),
    term,
    termExtraMonths:
      term < LOAN_LIMITS.years
        ? normalizeExtraMonths(state.termExtraMonths, state.termMode)
        : 0,
  };
}

function stripLoanUrlParams(): void {
  stripSensitiveParamsFromCurrentUrl([...LOAN_SHARE_QUERY_KEYS]);
}

function formatRepaymentMethodLabel(method: RepaymentMethod): string {
  switch (method) {
    case 'equal-principal':
      return '원금균등';
    case 'lump-sum':
      return '만기일시';
    default:
      return '원리금균등';
  }
}

function formatTermDisplay(termMonths: number): string {
  const exactYears = monthsToExactYears(termMonths);
  return exactYears !== null
    ? `${exactYears}년 (${termMonths}개월)`
    : `${termMonths}개월`;
}

export function useLoanCalculator() {
  const [formState, setFormState] = useState<LoanFormState>(
    DEFAULT_LOAN_FORM_STATE
  );
  const [showResults, setShowResults] = useState(false);
  const [resultFocusRequest, setResultFocusRequest] = useState(0);
  const [hasEdited, setHasEdited] = useState(false);
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewState, setPreviewState] = useState<LoanFormState | null>(null);
  const [pendingScheduleHandoff, setPendingScheduleHandoff] =
    useState<LoanScheduleHandoffPayload | null>(null);
  const [suggestions, setSuggestions] = useState<LoanSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;
    setSessionGeneration(initialSession.generation);

    const draft =
      initialSession.drafts[getDraftKey(TOOL_ID, LOAN_MODE)]?.values ?? {};
    const nextState: LoanFormState = {
      principal:
        typeof draft.principal === 'number' &&
        Number.isFinite(draft.principal) &&
        draft.principal >= 0
          ? Math.round(draft.principal)
          : 0,
      rate:
        typeof draft.rate === 'number' &&
        Number.isFinite(draft.rate) &&
        draft.rate >= 0
          ? draft.rate
          : 0,
      term:
        typeof draft.term === 'number' &&
        Number.isFinite(draft.term) &&
        draft.term >= 0
          ? Math.round(draft.term)
          : 0,
      termExtraMonths:
        typeof draft.termExtraMonths === 'number' ? draft.termExtraMonths : 0,
      termMode:
        draft.termMode === 'year' || draft.termMode === 'month'
          ? draft.termMode
          : undefined,
      method:
        draft.method === 'equal-payment' ||
        draft.method === 'equal-principal' ||
        draft.method === 'lump-sum'
          ? draft.method
          : 'equal-payment',
      hasCalculated: draft.hasCalculated === true,
    };

    const nextSuggestions: LoanSuggestionsState = {};

    const principalRes = resolveFieldHydration(initialSession, {
      toolId: TOOL_ID,
      mode: LOAN_MODE,
      fieldName: 'principal',
      sharedKey: 'loan.desiredAmountWon',
      policy: 'suggest',
    });
    if (principalRes.suggestion) {
      nextSuggestions.principal = principalRes.suggestion;
    }

    const rateRes = resolveFieldHydration(initialSession, {
      toolId: TOOL_ID,
      mode: LOAN_MODE,
      fieldName: 'rate',
      sharedKey: 'loan.newMortgage.annualRate',
      policy: 'suggest',
    });
    if (rateRes.suggestion) {
      nextSuggestions.rate = rateRes.suggestion;
    }

    const termRes = resolveFieldHydration(initialSession, {
      toolId: TOOL_ID,
      mode: LOAN_MODE,
      fieldName: 'termMonths',
      sharedKey: 'loan.newMortgage.termMonths',
      policy: 'suggest',
    });
    if (termRes.suggestion) {
      nextSuggestions.termMonths = termRes.suggestion;
    }

    const methodRes = resolveFieldHydration(initialSession, {
      toolId: TOOL_ID,
      mode: LOAN_MODE,
      fieldName: 'method',
      sharedKey: 'loan.newMortgage.repaymentMethod',
      policy: 'suggest',
    });
    if (methodRes.suggestion) {
      nextSuggestions.method = methodRes.suggestion;
    }

    setFormState(clampLoanState(nextState));
    setSuggestions(nextSuggestions);
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        setIsSharePreview(false);
        setPreviewState(null);
        setPendingScheduleHandoff(null);
        setFormState(DEFAULT_LOAN_FORM_STATE);
        setShowResults(false);
        setSuggestions({});
        stripLoanUrlParams();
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
      const isPrepaymentTab = params.get('tab') === 'prepayment-fee';
      const hasShareEntry =
        !isPrepaymentTab &&
        detectSharePreviewEntry(params, {
          calculatorParamKeys: LOAN_CALCULATOR_PARAM_KEYS,
          hasValidInternalHandoff: false,
        });

      if (hasShareEntry) {
        const parsedPrincipal = LOAN_QUERY_PARSERS.principal.parseServerSide(
          params.get('principal') ?? undefined
        );
        const parsedRate = LOAN_QUERY_PARSERS.rate.parseServerSide(
          params.get('rate') ?? undefined
        );
        const parsedTerm = LOAN_QUERY_PARSERS.term.parseServerSide(
          params.get('term') ?? undefined
        );
        const parsedTermMode = LOAN_QUERY_PARSERS.termMode.parseServerSide(
          params.get('termMode') ?? undefined
        );
        const parsedMethod = LOAN_QUERY_PARSERS.method.parseServerSide(
          params.get('method') ?? undefined
        );
        const valid =
          parsedPrincipal > 0 &&
          parsedRate >= 0 &&
          parsedTerm > 0 &&
          Boolean(parsedTermMode);

        stripLoanUrlParams();
        setPreviewState(
          clampLoanState({
            principal: parsedPrincipal,
            rate: parsedRate,
            term: parsedTerm,
            termExtraMonths: 0,
            termMode: parsedTermMode ?? undefined,
            method: parsedMethod,
            hasCalculated: valid,
          })
        );
        setIsSharePreview(true);
        return;
      }

      hydrateNormalSession();
      if (!isPrepaymentTab) {
        const handoff = consumeHandoff('zento:loan-schedule-handoff:v1');
        if (handoff) {
          setPendingScheduleHandoff(handoff);
        }
      }
    });

    return () => {
      active = false;
    };
  }, [hydrateNormalSession]);

  const activeState = isSharePreview && previewState ? previewState : formState;

  const principal = String(activeState.principal);
  const principalDisplay = useMemo(
    () => formatNumberWithCommas(activeState.principal),
    [activeState.principal]
  );
  const annualRate = String(activeState.rate);
  const termMode = activeState.termMode;
  const termValue = String(activeState.term);
  const termExtraMonths = activeState.termExtraMonths;
  const method = activeState.method;
  const hasCalculated = activeState.hasCalculated;

  const principalValue = activeState.principal;
  const rateValue = activeState.rate;
  const termInput = useMemo<TermInput>(
    () => ({
      value: activeState.term,
      extraMonths: activeState.termExtraMonths,
    }),
    [activeState.term, activeState.termExtraMonths]
  );
  const months = termToMonths(termInput, termMode ?? 'month');

  const canCalculate = useMemo(() => {
    if (!termMode) {
      return false;
    }

    if (
      !Number.isFinite(principalValue) ||
      !Number.isFinite(rateValue) ||
      !Number.isFinite(months)
    ) {
      return false;
    }

    return principalValue > 0 && rateValue >= 0 && months > 0;
  }, [principalValue, rateValue, months, termMode]);

  const result = useMemo(
    () =>
      canCalculate
        ? calculateLoan(principalValue, rateValue, months, method, true)
        : null,
    [canCalculate, principalValue, rateValue, months, method]
  );

  useCalculationCompleteEvent({
    toolId: TOOL_ID,
    hasEdited,
    hasResult: hasCalculated && result !== null,
  });

  const commitDraftField = useCallback(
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
            mode: LOAN_MODE,
            fieldName,
            emptyValue: typeof value === 'number' ? 0 : '',
            sharedKey,
          });
        }
        return commitToolField(current, {
          toolId: TOOL_ID,
          mode: LOAN_MODE,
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
    (updater: (prev: LoanFormState) => LoanFormState) => {
      setHasEdited(true);
      if (isSharePreview) {
        setPreviewState(prev => (prev ? updater(prev) : prev));
        return;
      }
      setFormState(prev => updater(prev));
    },
    [isSharePreview]
  );

  const setTermSuggestionHandled = () => {
    if (!isSharePreview) {
      setSuggestions(prev => ({ ...prev, termMonths: undefined }));
    }
  };

  const commitTerm = (next: TermInput, unit: TermUnit | undefined) => {
    patchState(prev => ({
      ...prev,
      term: next.value,
      termExtraMonths: next.extraMonths,
    }));
    if (isSharePreview) return;

    commitDraftField('term', next.value);
    commitDraftField('termExtraMonths', next.extraMonths);
    const nextMonths = unit ? termToMonths(next, unit) : 0;
    if (nextMonths > 0) {
      commitDraftField(
        'termMonths',
        nextMonths,
        'loan.newMortgage.termMonths',
        nextMonths
      );
    }
  };

  const handleTermModeChange = (newMode: TermUnit) => {
    if (newMode === termMode) return;

    patchState(prev => ({ ...prev, termMode: newMode }));
    if (!isSharePreview) commitDraftField('termMode', newMode);
    commitTerm(termMode ? monthsToTerm(months, newMode) : termInput, newMode);
  };

  const resetCurrentTool = () => {
    setIsSharePreview(false);
    setPreviewState(null);
    setPendingScheduleHandoff(null);
    setFormState(DEFAULT_LOAN_FORM_STATE);
    setShowResults(false);
    setSuggestions({});
    updateCalculatorSession(current => {
      const prepaymentKey = getDraftKey(TOOL_ID, PREPAYMENT_MODE);
      const preservedPrepayment = current.drafts[prepaymentKey];
      const reset = resetSingleTool(current, {
        toolId: TOOL_ID,
        modes: [LOAN_MODE],
      });
      if (!preservedPrepayment) return reset;
      return {
        ...reset,
        drafts: {
          ...reset.drafts,
          [prepaymentKey]: preservedPrepayment,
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
    setPendingScheduleHandoff(null);
    setFormState(DEFAULT_LOAN_FORM_STATE);
    setShowResults(false);
    setSuggestions({});
  };

  const applyScheduleHandoff = () => {
    if (!pendingScheduleHandoff) return;
    const exactYears = monthsToExactYears(pendingScheduleHandoff.termMonths);
    const nextMode: TermUnit = exactYears !== null ? 'year' : 'month';
    const nextTerm =
      exactYears !== null ? exactYears : pendingScheduleHandoff.termMonths;
    const nextState = clampLoanState({
      principal: pendingScheduleHandoff.principal,
      rate: pendingScheduleHandoff.annualRate,
      term: nextTerm,
      termExtraMonths: 0,
      termMode: nextMode,
      method: pendingScheduleHandoff.repaymentMethod,
      hasCalculated: true,
    });
    const nextMonths = termToMonths(
      { value: nextState.term, extraMonths: nextState.termExtraMonths },
      nextState.termMode ?? 'month'
    );
    setHasEdited(true);
    setFormState(nextState);
    setPendingScheduleHandoff(null);
    setSuggestions({});
    setResultFocusRequest(request => request + 1);
    updateCalculatorSession(current => {
      let next = commitToolField(current, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'principal',
        value: nextState.principal,
        sharedKey: 'loan.desiredAmountWon',
        sharedValue: nextState.principal > 0 ? nextState.principal : undefined,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'rate',
        value: nextState.rate,
        sharedKey: 'loan.newMortgage.annualRate',
        sharedValue: nextState.rate,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'termMode',
        value: nextMode,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'term',
        value: nextState.term,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'termExtraMonths',
        value: 0,
      });
      if (nextMonths > 0) {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: LOAN_MODE,
          fieldName: 'termMonths',
          value: nextMonths,
          sharedKey: 'loan.newMortgage.termMonths',
          sharedValue: nextMonths,
        });
      }
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'method',
        value: nextState.method,
        sharedKey: 'loan.newMortgage.repaymentMethod',
        sharedValue: nextState.method,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'hasCalculated',
        value: true,
      });
      return next;
    }, generationRef.current);
  };

  const dismissScheduleHandoff = () => {
    setPendingScheduleHandoff(null);
  };

  const handlePrincipalChange = (value: string) => {
    const numValue = clampLoanPrincipal(parseFormattedNumber(value));
    patchState(prev => ({ ...prev, principal: numValue }));
    if (!isSharePreview) {
      setSuggestions(prev => ({ ...prev, principal: undefined }));
      commitDraftField(
        'principal',
        numValue,
        'loan.desiredAmountWon',
        numValue > 0 ? numValue : null
      );
    }
  };

  const handleAnnualRateChange = (value: string) => {
    const parsed = Number(value);
    const numValue = Number.isFinite(parsed)
      ? Math.min(Math.max(parsed, 0), 100)
      : 0;
    patchState(prev => ({ ...prev, rate: numValue }));
    if (!isSharePreview) {
      setSuggestions(prev => ({ ...prev, rate: undefined }));
      commitDraftField(
        'rate',
        numValue,
        'loan.newMortgage.annualRate',
        numValue
      );
    }
  };

  const handleTermValueChange = (value: string) => {
    const parsed = Number(value);
    setTermSuggestionHandled();
    commitTerm(
      {
        value: Number.isFinite(parsed)
          ? clampLoanTerm(parsed, termMode ?? 'month')
          : 0,
        extraMonths: 0,
      },
      termMode
    );
  };

  const handleMethodChange = (value: RepaymentMethod) => {
    patchState(prev => ({ ...prev, method: value }));
    if (!isSharePreview) {
      setSuggestions(prev => ({ ...prev, method: undefined }));
      commitDraftField(
        'method',
        value,
        'loan.newMortgage.repaymentMethod',
        value
      );
    }
  };

  const handleCalculate = () => {
    if (canCalculate && result) {
      patchState(prev => ({ ...prev, hasCalculated: true }));
      if (!isSharePreview) {
        commitDraftField('hasCalculated', true);
      }
      setResultFocusRequest(request => request + 1);
    }
  };

  const addToPrincipal = (amount: number) => {
    const current = principalValue || 0;
    const newValue = clampLoanPrincipal(current + amount);
    patchState(prev => ({ ...prev, principal: newValue }));
    if (!isSharePreview) {
      setSuggestions(prev => ({ ...prev, principal: undefined }));
      commitDraftField(
        'principal',
        newValue,
        'loan.desiredAmountWon',
        newValue > 0 ? newValue : null
      );
    }
  };

  const addToRate = (amount: number) => {
    const current = rateValue || 0;
    const newValue = Number(
      Math.min(Math.max(current + amount, 0), 100).toFixed(2)
    );
    patchState(prev => ({ ...prev, rate: newValue }));
    if (!isSharePreview) {
      setSuggestions(prev => ({ ...prev, rate: undefined }));
      commitDraftField(
        'rate',
        newValue,
        'loan.newMortgage.annualRate',
        newValue
      );
    }
  };

  const addToTerm = (amount: number) => {
    if (!termMode) return;

    const added = termMode === 'year' ? amount * 12 : amount;
    setTermSuggestionHandled();
    commitTerm(
      monthsToTerm(clampLoanTerm(months + added, 'month'), termMode),
      termMode
    );
  };

  /** 바꿔 본 금리와 기간을 직접 입력한 값처럼 반영한다. */
  const applyConditions = (next: LoanConditions) => {
    handleAnnualRateChange(String(next.annualRate));
    setTermSuggestionHandled();
    commitTerm(monthsToTerm(next.months, termMode ?? 'month'), termMode);
  };

  const returnToMine = () => {
    setIsSharePreview(false);
    setPreviewState(null);
    setShowResults(false);
    hydrateNormalSession();
  };

  const applySharePreview = () => {
    if (!previewState) return;

    const nextState: LoanFormState = { ...previewState };
    setFormState(nextState);
    updateCalculatorSession(current => {
      let next = commitToolField(current, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'principal',
        value: nextState.principal,
        sharedKey: 'loan.desiredAmountWon',
        sharedValue: nextState.principal > 0 ? nextState.principal : undefined,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'rate',
        value: nextState.rate,
        sharedKey: 'loan.newMortgage.annualRate',
        sharedValue: nextState.rate,
      });
      if (nextState.termMode) {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: LOAN_MODE,
          fieldName: 'termMode',
          value: nextState.termMode,
        });
      }
      const termMonths = termToMonths(
        { value: nextState.term, extraMonths: nextState.termExtraMonths },
        nextState.termMode ?? 'month'
      );
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'term',
        value: nextState.term,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'termExtraMonths',
        value: nextState.termExtraMonths,
      });
      if (termMonths > 0) {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: LOAN_MODE,
          fieldName: 'termMonths',
          value: termMonths,
          sharedKey: 'loan.newMortgage.termMonths',
          sharedValue: termMonths,
        });
      }
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'method',
        value: nextState.method,
        sharedKey: 'loan.newMortgage.repaymentMethod',
        sharedValue: nextState.method,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: LOAN_MODE,
        fieldName: 'hasCalculated',
        value: nextState.hasCalculated,
      });
      return next;
    }, generationRef.current);

    setIsSharePreview(false);
    setPreviewState(null);
    setSuggestions({});
  };

  const applySuggestionItem = useCallback(
    (key: keyof LoanSuggestionsState, suggestion: FieldSuggestion) => {
      if (key === 'principal' && typeof suggestion.value === 'number') {
        const val = clampLoanPrincipal(suggestion.value);
        setFormState(prev => ({ ...prev, principal: val }));
        updateCalculatorSession(
          current =>
            applySuggestedField(current, {
              toolId: TOOL_ID,
              mode: LOAN_MODE,
              fieldName: 'principal',
              value: val,
              sourceTool: suggestion.sourceTool,
              appliedSeq: suggestion.seq,
            }),
          sessionGeneration
        );
      } else if (key === 'rate' && typeof suggestion.value === 'number') {
        const val = suggestion.value;
        setFormState(prev => ({ ...prev, rate: val }));
        updateCalculatorSession(
          current =>
            applySuggestedField(current, {
              toolId: TOOL_ID,
              mode: LOAN_MODE,
              fieldName: 'rate',
              value: val,
              sourceTool: suggestion.sourceTool,
              appliedSeq: suggestion.seq,
            }),
          sessionGeneration
        );
      } else if (key === 'termMonths' && typeof suggestion.value === 'number') {
        const months = Math.max(1, clampLoanTerm(suggestion.value, 'month'));
        const exactYears = monthsToExactYears(months);
        const nextMode: 'year' | 'month' =
          exactYears !== null ? 'year' : 'month';
        const nextTerm = exactYears !== null ? exactYears : months;
        setFormState(prev => ({
          ...prev,
          termMode: nextMode,
          term: nextTerm,
          termExtraMonths: 0,
        }));
        updateCalculatorSession(current => {
          let next = applySuggestedField(current, {
            toolId: TOOL_ID,
            mode: LOAN_MODE,
            fieldName: 'termMonths',
            value: months,
            sourceTool: suggestion.sourceTool,
            appliedSeq: suggestion.seq,
          });
          next = commitToolField(next, {
            toolId: TOOL_ID,
            mode: LOAN_MODE,
            fieldName: 'termMode',
            value: nextMode,
          });
          next = commitToolField(next, {
            toolId: TOOL_ID,
            mode: LOAN_MODE,
            fieldName: 'term',
            value: nextTerm,
          });
          next = commitToolField(next, {
            toolId: TOOL_ID,
            mode: LOAN_MODE,
            fieldName: 'termExtraMonths',
            value: 0,
          });
          return next;
        }, sessionGeneration);
      } else if (
        key === 'method' &&
        (suggestion.value === 'equal-payment' ||
          suggestion.value === 'equal-principal' ||
          suggestion.value === 'lump-sum')
      ) {
        const val = suggestion.value;
        setFormState(prev => ({ ...prev, method: val }));
        updateCalculatorSession(
          current =>
            applySuggestedField(current, {
              toolId: TOOL_ID,
              mode: LOAN_MODE,
              fieldName: 'method',
              value: val,
              sourceTool: suggestion.sourceTool,
              appliedSeq: suggestion.seq,
            }),
          sessionGeneration
        );
      }

      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [sessionGeneration]
  );

  const dismissSuggestionItem = useCallback(
    (
      key: keyof LoanSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
            mode: LOAN_MODE,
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

    if (
      suggestions.principal &&
      typeof suggestions.principal.value === 'number'
    ) {
      const s = suggestions.principal;
      items.push({
        id: 'loan-principal',
        sourceTool: s.sourceTool,
        summaryText: `희망 대출 금액 ${formatCurrencyToKoreanUnits(s.value as number)}이 있어요.`,
        actionLabel: '원금 적용',
        onApply: () => applySuggestionItem('principal', s),
        onDismiss: () => dismissSuggestionItem('principal', s, 'principal'),
      });
    }

    if (suggestions.rate && typeof suggestions.rate.value === 'number') {
      const s = suggestions.rate;
      items.push({
        id: 'loan-rate',
        sourceTool: s.sourceTool,
        summaryText: `대출 금리 연 ${s.value}%가 있어요.`,
        actionLabel: '금리 적용',
        onApply: () => applySuggestionItem('rate', s),
        onDismiss: () => dismissSuggestionItem('rate', s, 'rate'),
      });
    }

    if (
      suggestions.termMonths &&
      typeof suggestions.termMonths.value === 'number'
    ) {
      const s = suggestions.termMonths;
      items.push({
        id: 'loan-term',
        sourceTool: s.sourceTool,
        summaryText: `상환 기간 ${formatTermDisplay(s.value as number)}이 있어요.`,
        actionLabel: '기간 적용',
        onApply: () => applySuggestionItem('termMonths', s),
        onDismiss: () => dismissSuggestionItem('termMonths', s, 'termMonths'),
      });
    }

    if (
      suggestions.method &&
      (suggestions.method.value === 'equal-payment' ||
        suggestions.method.value === 'equal-principal' ||
        suggestions.method.value === 'lump-sum')
    ) {
      const s = suggestions.method;
      items.push({
        id: 'loan-method',
        sourceTool: s.sourceTool,
        summaryText: `상환 방식(${formatRepaymentMethodLabel(s.value as RepaymentMethod)})이 있어요.`,
        actionLabel: '방식 적용',
        onApply: () => applySuggestionItem('method', s),
        onDismiss: () => dismissSuggestionItem('method', s, 'method'),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, isSharePreview, suggestions]);

  const shareUrl = useMemo(() => {
    const shareable = toShareableTerm(termInput, termMode);
    return buildLoanShareUrl('/tools/loan-calculator', {
      principal: principalValue,
      rate: rateValue,
      term: shareable.value,
      termMode: shareable.unit,
      method,
    });
  }, [principalValue, rateValue, termInput, termMode, method]);

  return {
    principal,
    principalDisplay,
    annualRate,
    termMode,
    termValue,
    termExtraMonths,
    method,
    months,
    showResults,
    resultFocusRequest,
    hasCalculated,
    canCalculate,
    result,
    isSharePreview,
    pendingScheduleHandoff,
    suggestionItems,
    shareUrl,
    setAnnualRate: handleAnnualRateChange,
    setTermValue: handleTermValueChange,
    setMethod: handleMethodChange,
    setShowResults,
    handleTermModeChange,
    handleReset: resetCurrentTool,
    resetAll,
    returnToMine,
    applySharePreview,
    applyScheduleHandoff,
    dismissScheduleHandoff,
    applyConditions,
    handlePrincipalChange,
    handleCalculate,
    addToPrincipal,
    addToRate,
    addToTerm,
  };
}
