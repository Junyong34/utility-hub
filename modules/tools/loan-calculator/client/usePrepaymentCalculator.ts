'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
} from '@/modules/calculator-session/client';
import {
  commitToolField,
  detectSharePreviewEntry,
  getDraftKey,
  resetSingleTool,
  type CalculatorSessionState,
  type CalculatorToolId,
} from '@/modules/calculator-session/public';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import {
  formatNumberWithCommas,
  parseFormattedNumber,
} from '@/shared/domain/money-formatting';
import {
  PREPAYMENT_CALCULATOR_PARAM_KEYS,
  PREPAYMENT_QUERY_PARSERS,
  PREPAYMENT_SHARE_QUERY_KEYS,
  buildPrepaymentShareUrl,
  calculatePrepaymentFee,
} from '../public.ts';

const TOOL_ID: CalculatorToolId = 'loan-calculator';
const LOAN_MODE = 'loan';
const PREPAYMENT_MODE = 'prepayment';

interface PrepaymentFormState {
  amount: number;
  feeRate: number;
  loanDate?: Date;
  repaymentDate?: Date;
  maturityDate?: Date;
  exemptionYears: number;
  hasCalculated: boolean;
}

const DEFAULT_PREPAYMENT_FORM_STATE: PrepaymentFormState = {
  amount: 0,
  feeRate: 0,
  loanDate: undefined,
  repaymentDate: undefined,
  maturityDate: undefined,
  exemptionYears: 3,
  hasCalculated: false,
};

function stripPrepaymentUrlParams(): void {
  stripSensitiveParamsFromCurrentUrl([...PREPAYMENT_SHARE_QUERY_KEYS]);
}

function parseDraftDate(raw: unknown): Date | undefined {
  if (typeof raw !== 'string' || raw.length === 0) return undefined;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function usePrepaymentCalculator() {
  const [formState, setFormState] = useState<PrepaymentFormState>(
    DEFAULT_PREPAYMENT_FORM_STATE
  );
  const [showResults, setShowResults] = useState(false);
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewState, setPreviewState] = useState<PrepaymentFormState | null>(
    null
  );

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;

    const draft =
      initialSession.drafts[getDraftKey(TOOL_ID, PREPAYMENT_MODE)]?.values ??
      {};
    setFormState({
      amount:
        typeof draft.amount === 'number' &&
        Number.isFinite(draft.amount) &&
        draft.amount >= 0
          ? Math.round(draft.amount)
          : 0,
      feeRate:
        typeof draft.feeRate === 'number' &&
        Number.isFinite(draft.feeRate) &&
        draft.feeRate >= 0
          ? draft.feeRate
          : 0,
      loanDate: parseDraftDate(draft.loanDate),
      repaymentDate: parseDraftDate(draft.repaymentDate),
      maturityDate: parseDraftDate(draft.maturityDate),
      exemptionYears:
        typeof draft.exemptionYears === 'number' &&
        Number.isFinite(draft.exemptionYears) &&
        draft.exemptionYears >= 0
          ? Math.round(draft.exemptionYears)
          : 3,
      hasCalculated: draft.hasCalculated === true,
    });
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setIsSharePreview(false);
        setPreviewState(null);
        setFormState(DEFAULT_PREPAYMENT_FORM_STATE);
        setShowResults(false);
        stripPrepaymentUrlParams();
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

      const params = new URLSearchParams(window.location.search);
      const isPrepaymentShare =
        params.get('tab') === 'prepayment-fee' ||
        detectSharePreviewEntry(params, {
          calculatorParamKeys: PREPAYMENT_CALCULATOR_PARAM_KEYS,
          hasValidInternalHandoff: false,
        });

      const hasAnyPrepaymentParam = PREPAYMENT_CALCULATOR_PARAM_KEYS.some(key =>
        params.has(key)
      );

      if (
        isPrepaymentShare &&
        (hasAnyPrepaymentParam ||
          (params.get('share') === '1' &&
            params.get('tab') === 'prepayment-fee'))
      ) {
        const parsedAmount = PREPAYMENT_QUERY_PARSERS.amount.parseServerSide(
          params.get('amount') ?? undefined
        );
        const parsedFeeRate = PREPAYMENT_QUERY_PARSERS.feeRate.parseServerSide(
          params.get('feeRate') ?? undefined
        );
        const parsedLoanDate =
          PREPAYMENT_QUERY_PARSERS.loanDate.parseServerSide(
            params.get('loanDate') ?? undefined
          ) ?? undefined;
        const parsedRepaymentDate =
          PREPAYMENT_QUERY_PARSERS.repaymentDate.parseServerSide(
            params.get('repaymentDate') ?? undefined
          ) ?? undefined;
        const parsedMaturityDate =
          PREPAYMENT_QUERY_PARSERS.maturityDate.parseServerSide(
            params.get('maturityDate') ?? undefined
          ) ?? undefined;
        const parsedExemptionYears =
          PREPAYMENT_QUERY_PARSERS.exemptionYears.parseServerSide(
            params.get('exemptionYears') ?? undefined
          );
        const valid =
          parsedAmount > 0 &&
          parsedFeeRate >= 0 &&
          parsedExemptionYears >= 0 &&
          Boolean(parsedLoanDate) &&
          Boolean(parsedRepaymentDate) &&
          Boolean(parsedMaturityDate);

        stripPrepaymentUrlParams();
        setPreviewState({
          amount: Math.max(0, Math.round(parsedAmount)),
          feeRate: Math.max(0, parsedFeeRate),
          loanDate: parsedLoanDate,
          repaymentDate: parsedRepaymentDate,
          maturityDate: parsedMaturityDate,
          exemptionYears: Math.max(0, Math.round(parsedExemptionYears)),
          hasCalculated: valid,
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
  const repaymentAmount = String(activeState.amount);
  const repaymentAmountDisplay = useMemo(
    () => formatNumberWithCommas(activeState.amount),
    [activeState.amount]
  );
  const feeRate = String(activeState.feeRate);
  const loanDate = activeState.loanDate;
  const repaymentDate = activeState.repaymentDate;
  const maturityDate = activeState.maturityDate;
  const exemptionYears = String(activeState.exemptionYears);
  const hasCalculated = activeState.hasCalculated;

  const repaymentAmountValue = activeState.amount;
  const feeRateValue = activeState.feeRate;
  const exemptionYearsValue = activeState.exemptionYears;

  const canCalculate = useMemo(() => {
    if (
      !Number.isFinite(repaymentAmountValue) ||
      !Number.isFinite(feeRateValue) ||
      !Number.isFinite(exemptionYearsValue)
    ) {
      return false;
    }

    if (!loanDate || !repaymentDate || !maturityDate) {
      return false;
    }

    return (
      repaymentAmountValue > 0 && feeRateValue >= 0 && exemptionYearsValue >= 0
    );
  }, [
    repaymentAmountValue,
    feeRateValue,
    exemptionYearsValue,
    loanDate,
    repaymentDate,
    maturityDate,
  ]);

  const result = useMemo(() => {
    if (!canCalculate || !loanDate || !repaymentDate || !maturityDate) {
      return null;
    }

    return calculatePrepaymentFee(
      repaymentAmountValue,
      feeRateValue,
      loanDate,
      repaymentDate,
      maturityDate,
      exemptionYearsValue
    );
  }, [
    canCalculate,
    repaymentAmountValue,
    feeRateValue,
    loanDate,
    repaymentDate,
    maturityDate,
    exemptionYearsValue,
  ]);

  const commitDraftValue = useCallback(
    (fieldName: string, value: string | number | boolean) => {
      if (isSharePreview) return;

      updateCalculatorSession(
        current =>
          commitToolField(current, {
            toolId: TOOL_ID,
            mode: PREPAYMENT_MODE,
            fieldName,
            value,
          }),
        generationRef.current
      );
    },
    [isSharePreview]
  );

  const patchState = useCallback(
    (updater: (prev: PrepaymentFormState) => PrepaymentFormState) => {
      if (isSharePreview) {
        setPreviewState(prev => (prev ? updater(prev) : prev));
        return;
      }
      setFormState(prev => updater(prev));
    },
    [isSharePreview]
  );

  const addToRepaymentAmount = (amount: number) => {
    const current = repaymentAmountValue || 0;
    const newValue = Math.min(current + amount, 1000000000000);
    patchState(prev => ({ ...prev, amount: newValue }));
    commitDraftValue('amount', newValue);
  };

  const handleRepaymentAmountChange = (value: string) => {
    const numValue = Math.max(0, parseFormattedNumber(value));
    patchState(prev => ({ ...prev, amount: numValue }));
    commitDraftValue('amount', numValue);
  };

  const addToFeeRate = (amount: number) => {
    const current = feeRateValue || 0;
    const newValue = Number(
      Math.min(Math.max(current + amount, 0), 100).toFixed(2)
    );
    patchState(prev => ({ ...prev, feeRate: newValue }));
    commitDraftValue('feeRate', newValue);
  };

  const addToExemptionYears = (years: number) => {
    const current = exemptionYearsValue || 0;
    const newValue = Math.min(current + years, 50);
    patchState(prev => ({ ...prev, exemptionYears: newValue }));
    commitDraftValue('exemptionYears', newValue);
  };

  const resetCurrentTool = () => {
    setIsSharePreview(false);
    setPreviewState(null);
    setFormState(DEFAULT_PREPAYMENT_FORM_STATE);
    setShowResults(false);
    updateCalculatorSession(current => {
      const loanKey = getDraftKey(TOOL_ID, LOAN_MODE);
      const preservedLoan = current.drafts[loanKey];
      const reset = resetSingleTool(current, {
        toolId: TOOL_ID,
        modes: [PREPAYMENT_MODE],
      });
      if (!preservedLoan) return reset;
      return {
        ...reset,
        drafts: {
          ...reset.drafts,
          [loanKey]: preservedLoan,
        },
      };
    }, generationRef.current);
  };

  const resetAll = () => {
    const latestSession = readCalculatorSession();
    generationRef.current = latestSession.generation;
    setIsSharePreview(false);
    setPreviewState(null);
    setFormState(DEFAULT_PREPAYMENT_FORM_STATE);
    setShowResults(false);
  };

  const handleCalculate = () => {
    if (canCalculate && result) {
      patchState(prev => ({ ...prev, hasCalculated: true }));
      commitDraftValue('hasCalculated', true);
      setShowResults(true);
    }
  };

  const returnToMine = () => {
    setIsSharePreview(false);
    setPreviewState(null);
    setShowResults(false);
    hydrateNormalSession();
  };

  const applySharePreview = () => {
    if (!previewState) return;
    const nextState: PrepaymentFormState = { ...previewState };
    setFormState(nextState);
    updateCalculatorSession(current => {
      let next = commitToolField(current, {
        toolId: TOOL_ID,
        mode: PREPAYMENT_MODE,
        fieldName: 'amount',
        value: nextState.amount,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: PREPAYMENT_MODE,
        fieldName: 'feeRate',
        value: nextState.feeRate,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: PREPAYMENT_MODE,
        fieldName: 'loanDate',
        value: nextState.loanDate ? nextState.loanDate.toISOString() : '',
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: PREPAYMENT_MODE,
        fieldName: 'repaymentDate',
        value: nextState.repaymentDate
          ? nextState.repaymentDate.toISOString()
          : '',
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: PREPAYMENT_MODE,
        fieldName: 'maturityDate',
        value: nextState.maturityDate
          ? nextState.maturityDate.toISOString()
          : '',
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: PREPAYMENT_MODE,
        fieldName: 'exemptionYears',
        value: nextState.exemptionYears,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        mode: PREPAYMENT_MODE,
        fieldName: 'hasCalculated',
        value: nextState.hasCalculated,
      });
      return next;
    }, generationRef.current);

    setIsSharePreview(false);
    setPreviewState(null);
  };

  const shareUrl = useMemo(
    () =>
      buildPrepaymentShareUrl('/tools/loan-calculator', {
        amount: repaymentAmountValue,
        feeRate: feeRateValue,
        loanDate,
        repaymentDate,
        maturityDate,
        exemptionYears: exemptionYearsValue,
      }),
    [
      repaymentAmountValue,
      feeRateValue,
      loanDate,
      repaymentDate,
      maturityDate,
      exemptionYearsValue,
    ]
  );

  return {
    repaymentAmount,
    repaymentAmountDisplay,
    feeRate,
    loanDate,
    repaymentDate,
    maturityDate,
    exemptionYears,
    showResults,
    hasCalculated,
    canCalculate,
    result,
    isSharePreview,
    shareUrl,
    setFeeRate: (value: string) => {
      const parsed = Number(value);
      const next = Number.isFinite(parsed)
        ? Math.min(Math.max(parsed, 0), 100)
        : 0;
      patchState(prev => ({ ...prev, feeRate: next }));
      commitDraftValue('feeRate', next);
    },
    setLoanDate: (date: Date | undefined) => {
      patchState(prev => ({ ...prev, loanDate: date }));
      commitDraftValue('loanDate', date ? date.toISOString() : '');
    },
    setRepaymentDate: (date: Date | undefined) => {
      patchState(prev => ({ ...prev, repaymentDate: date }));
      commitDraftValue('repaymentDate', date ? date.toISOString() : '');
    },
    setMaturityDate: (date: Date | undefined) => {
      patchState(prev => ({ ...prev, maturityDate: date }));
      commitDraftValue('maturityDate', date ? date.toISOString() : '');
    },
    setExemptionYears: (value: string) => {
      const parsed = Number(value);
      const next = Number.isFinite(parsed)
        ? Math.max(0, Math.round(parsed))
        : 0;
      patchState(prev => ({ ...prev, exemptionYears: next }));
      commitDraftValue('exemptionYears', next);
    },
    setShowResults,
    handleRepaymentAmountChange,
    handleReset: resetCurrentTool,
    resetAll,
    returnToMine,
    applySharePreview,
    handleCalculate,
    addToRepaymentAmount,
    addToFeeRate,
    addToExemptionYears,
  };
}
