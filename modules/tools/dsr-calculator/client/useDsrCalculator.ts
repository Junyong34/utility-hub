import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryStates } from 'nuqs';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import {
  calculateDsrSummary,
  getDsrPolicyFor,
  getKstIsoDate,
  type DsrCalculationResult,
  type DsrLoanInput,
} from '../public.ts';
import {
  createDefaultExistingLoan,
  createDefaultNewLoan,
  DSR_QUERY_PARSERS,
  normalizeNewLoan,
  reindexExistingLoans,
} from './parsers.ts';

const DSR_DRAFT_STORAGE_KEY = 'zento:dsr-draft:v1';
const DSR_SENSITIVE_QUERY_KEYS = [
  'income',
  'existingLoans',
  'newLoan',
  'calculated',
] as const;

interface DsrDraftState {
  income: number;
  existingLoans: DsrLoanInput[];
  newLoan: DsrLoanInput;
  calculated: boolean;
}

function createDefaultDsrDraftState(): DsrDraftState {
  return {
    income: 0,
    existingLoans: [],
    newLoan: createDefaultNewLoan(),
    calculated: false,
  };
}

function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function isValidDraftLoan(value: unknown): value is DsrLoanInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const loan = value as Partial<DsrLoanInput>;

  return (
    (loan.loanType === 'mortgage' || loan.loanType === 'credit') &&
    typeof loan.balance === 'number' &&
    Number.isFinite(loan.balance) &&
    typeof loan.annualRate === 'number' &&
    Number.isFinite(loan.annualRate) &&
    typeof loan.termMonths === 'number' &&
    Number.isFinite(loan.termMonths) &&
    (loan.repaymentMethod === 'equal-payment' ||
      loan.repaymentMethod === 'equal-principal' ||
      loan.repaymentMethod === 'lump-sum') &&
    (loan.rateType === 'fixed' ||
      loan.rateType === 'variable' ||
      loan.rateType === 'mixed' ||
      loan.rateType === 'periodic') &&
    (loan.regionType === 'capital' ||
      loan.regionType === 'local' ||
      loan.regionType === 'none') &&
    (loan.introductoryPeriodMonths === undefined ||
      (typeof loan.introductoryPeriodMonths === 'number' &&
        Number.isFinite(loan.introductoryPeriodMonths)))
  );
}

function saveDsrDraft(draft: DsrDraftState): void {
  const storage = getSessionStorage();
  if (!storage) return;

  try {
    storage.setItem(DSR_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // 저장소 용량 초과 또는 접근 제한 시 조용히 무시한다.
  }
}

function clearDsrDraft(): void {
  const storage = getSessionStorage();
  if (!storage) return;

  try {
    storage.removeItem(DSR_DRAFT_STORAGE_KEY);
  } catch {
    // 저장소 접근 제한 시 조용히 무시한다.
  }
}

function readDsrDraft(): DsrDraftState | null {
  const storage = getSessionStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(DSR_DRAFT_STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    const candidate = parsed as Partial<DsrDraftState>;
    const income =
      typeof candidate.income === 'number' &&
      Number.isFinite(candidate.income) &&
      candidate.income >= 0
        ? Math.round(candidate.income)
        : 0;
    const calculated =
      typeof candidate.calculated === 'boolean' ? candidate.calculated : false;
    const newLoan = isValidDraftLoan(candidate.newLoan)
      ? normalizeNewLoan(candidate.newLoan)
      : createDefaultNewLoan();
    const existingLoans = Array.isArray(candidate.existingLoans)
      ? reindexExistingLoans(candidate.existingLoans.filter(isValidDraftLoan))
      : [];

    return {
      income,
      existingLoans,
      newLoan,
      calculated,
    };
  } catch {
    return null;
  }
}

export function useDsrCalculator() {
  const [queryState, setQueryState] = useQueryStates(
    {
      policy: DSR_QUERY_PARSERS.policy,
    },
    {
      shallow: true,
      history: 'replace',
    }
  );
  const [draft, setDraft] = useState<DsrDraftState>(() =>
    createDefaultDsrDraftState()
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let active = true;
    queueMicrotask(() => {
      if (!active) return;

      const params = new URLSearchParams(window.location.search);
      const hasSensitiveQueryParams = DSR_SENSITIVE_QUERY_KEYS.some(key =>
        params.has(key)
      );

      if (hasSensitiveQueryParams) {
        const parsedIncome = DSR_QUERY_PARSERS.income.parseServerSide(
          params.get('income') ?? undefined
        );
        const hydratedDraft: DsrDraftState = {
          income:
            Number.isFinite(parsedIncome) && parsedIncome >= 0
              ? Math.round(parsedIncome)
              : 0,
          calculated: DSR_QUERY_PARSERS.calculated.parseServerSide(
            params.get('calculated') ?? undefined
          ),
          newLoan: normalizeNewLoan(
            DSR_QUERY_PARSERS.newLoan.parseServerSide(
              params.get('newLoan') ?? undefined
            )
          ),
          existingLoans: reindexExistingLoans(
            DSR_QUERY_PARSERS.existingLoans.parseServerSide(
              params.get('existingLoans') ?? undefined
            )
          ),
        };

        setDraft(hydratedDraft);
        saveDsrDraft(hydratedDraft);
        stripSensitiveParamsFromCurrentUrl([...DSR_SENSITIVE_QUERY_KEYS]);
        return;
      }

      const savedDraft = readDsrDraft();
      if (savedDraft) {
        setDraft(savedDraft);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const updateDraft = useCallback(
    (updater: (prev: DsrDraftState) => DsrDraftState) => {
      setDraft(prev => {
        const next = updater(prev);
        saveDsrDraft(next);
        return next;
      });
    },
    []
  );

  const annualIncome = draft.income;
  const policyVersion = queryState.policy;
  const existingLoans = draft.existingLoans;
  const newLoan = draft.newLoan;
  const hasCalculated = draft.calculated;

  const canCalculate =
    annualIncome > 0 &&
    newLoan.termMonths > 0 &&
    newLoan.annualRate >= 0 &&
    newLoan.balance >= 0;

  const summary = useMemo<DsrCalculationResult | null>(() => {
    if (!canCalculate) {
      return null;
    }

    return calculateDsrSummary({
      annualIncome,
      policyContext: {
        policyVersion,
        lenderGroup: 'bank',
        existingLoans,
        newLoan,
      },
      existingLoans,
      newLoan,
    });
  }, [annualIncome, canCalculate, existingLoans, newLoan, policyVersion]);

  const addExistingLoan = () => {
    updateDraft(prev => ({
      ...prev,
      existingLoans: reindexExistingLoans([
        ...prev.existingLoans,
        createDefaultExistingLoan(prev.existingLoans.length),
      ]),
    }));
  };

  const updateExistingLoan = (loanId: string, nextLoan: DsrLoanInput) => {
    updateDraft(prev => ({
      ...prev,
      existingLoans: reindexExistingLoans(
        prev.existingLoans.map(loan => (loan.id === loanId ? nextLoan : loan))
      ),
    }));
  };

  const removeExistingLoan = (loanId: string) => {
    updateDraft(prev => ({
      ...prev,
      existingLoans: reindexExistingLoans(
        prev.existingLoans.filter(loan => loan.id !== loanId)
      ),
    }));
  };

  const reset = () => {
    clearDsrDraft();
    setDraft(createDefaultDsrDraftState());
    setQueryState({
      policy: getDsrPolicyFor(getKstIsoDate()).preset.version,
    });
  };

  const policySelection = useMemo(() => getDsrPolicyFor(getKstIsoDate()), []);

  return {
    annualIncome,
    policyVersion,
    policySelection,
    existingLoans,
    newLoan,
    hasCalculated,
    canCalculate,
    summary,
    setAnnualIncome: (value: number) =>
      updateDraft(prev => ({
        ...prev,
        income: Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0,
      })),
    setPolicyVersion: (value: typeof policyVersion) =>
      setQueryState({ policy: value }),
    setNewLoan: (value: DsrLoanInput) =>
      updateDraft(prev => ({
        ...prev,
        newLoan: normalizeNewLoan(value),
      })),
    setHasCalculated: (value: boolean) =>
      updateDraft(prev => ({
        ...prev,
        calculated: value,
      })),
    addExistingLoan,
    updateExistingLoan,
    removeExistingLoan,
    reset,
  };
}
