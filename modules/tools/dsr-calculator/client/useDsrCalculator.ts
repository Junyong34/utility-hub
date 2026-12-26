'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryStates } from 'nuqs';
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
  recordAutoFilledField,
  resetSingleTool,
  resolveFieldHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import { stripSensitiveParamsFromCurrentUrl } from '@/shared/client/analytics';
import { readHandoff } from '@/shared/client/session-handoff';
import {
  useCalculationCompleteEvent,
  type CalculatorEntrySource,
} from '@/shared/client/use-calculation-complete-event';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  calculateDsrSummary,
  getDsrPolicyFor,
  getKstIsoDate,
  type DsrCalculationResult,
  type DsrLoanInput,
  type DsrPolicyVersion,
} from '../public.ts';
import {
  DSR_QUERY_PARSERS,
  DSR_SHARE_QUERY_KEYS,
  createDefaultExistingLoan,
  createDefaultNewLoan,
  normalizeNewLoan,
  reindexExistingLoans,
} from './parsers.ts';

const TOOL_ID: CalculatorToolId = 'dsr-calculator';
const DSR_DRAFT_STORAGE_KEY = 'zento:dsr-draft:v1';

interface DsrDraftState {
  income: number;
  existingLoans: DsrLoanInput[];
  newLoan: DsrLoanInput;
  calculated: boolean;
}

export type DsrAutoFillKey =
  | 'newLoanRate'
  | 'newLoanTermMonths'
  | 'newLoanRepaymentMethod';

export type DsrAutoFilledFields = Partial<
  Record<DsrAutoFillKey, CalculatorToolId>
>;

interface DsrSuggestionsState {
  annualIncome?: FieldSuggestion;
  newLoanRate?: FieldSuggestion;
  newLoanTermMonths?: FieldSuggestion;
  newLoanRepaymentMethod?: FieldSuggestion;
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

function stripDsrShareParams(): void {
  stripSensitiveParamsFromCurrentUrl([...DSR_SHARE_QUERY_KEYS]);
}

function formatRepaymentMethodLabel(
  method: DsrLoanInput['repaymentMethod']
): string {
  switch (method) {
    case 'equal-principal':
      return '원금균등';
    case 'lump-sum':
      return '만기일시';
    default:
      return '원리금균등';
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
  const [isSharePreview, setIsSharePreview] = useState(false);
  const [previewDraft, setPreviewDraft] = useState<DsrDraftState | null>(null);
  const [previewPolicy, setPreviewPolicy] = useState<DsrPolicyVersion | null>(
    null
  );
  const [autoFilledFields, setAutoFilledFields] = useState<DsrAutoFilledFields>(
    {}
  );
  const [suggestions, setSuggestions] = useState<DsrSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const entrySourceRef = useRef<CalculatorEntrySource>('direct');
  const generationRef = useRef(0);

  const hydrateNormalSession = useCallback(() => {
    const initialSession = readCalculatorSession();
    generationRef.current = initialSession.generation;
    setSessionGeneration(initialSession.generation);

    const savedDraft = readDsrDraft();
    const nextDraft: DsrDraftState = savedDraft ?? createDefaultDsrDraftState();
    const nextAutoFilled: DsrAutoFilledFields = {};
    const nextSuggestions: DsrSuggestionsState = {};
    let nextSession: CalculatorSessionState = initialSession;
    let sessionChanged = false;

    const incomeRes = resolveFieldHydration(nextSession, {
      toolId: TOOL_ID,
      mode: 'default',
      fieldName: 'income',
      sharedKey: 'loan.dsr.annualIncomeWon',
      policy: 'suggest',
    });
    if (incomeRes.action === 'keep-draft') {
      if (incomeRes.suggestion) {
        nextSuggestions.annualIncome = incomeRes.suggestion;
      }
    } else if (incomeRes.suggestion) {
      nextSuggestions.annualIncome = incomeRes.suggestion;
    }

    if (nextDraft.newLoan.loanType === 'mortgage') {
      const rateRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'newLoan.annualRate',
        sharedKey: 'loan.newMortgage.annualRate',
        policy: 'auto',
      });
      if (rateRes.action === 'keep-draft') {
        if (
          rateRes.draftProvenance === 'auto-filled' &&
          rateRes.draftSourceTool
        ) {
          nextAutoFilled.newLoanRate = rateRes.draftSourceTool;
        }
        if (rateRes.suggestion) {
          nextSuggestions.newLoanRate = rateRes.suggestion;
        }
      } else if (
        rateRes.action === 'auto-fill' &&
        rateRes.sharedEntry &&
        typeof rateRes.sharedEntry.value === 'number'
      ) {
        nextDraft.newLoan = normalizeNewLoan({
          ...nextDraft.newLoan,
          annualRate: rateRes.sharedEntry.value,
        });
        nextAutoFilled.newLoanRate = rateRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'newLoan.annualRate',
          value: rateRes.sharedEntry.value,
          sourceTool: rateRes.sharedEntry.sourceTool,
          appliedSeq: rateRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (rateRes.suggestion) {
        nextSuggestions.newLoanRate = rateRes.suggestion;
      }

      const termRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'newLoan.termMonths',
        sharedKey: 'loan.newMortgage.termMonths',
        policy: 'auto',
      });
      if (termRes.action === 'keep-draft') {
        if (
          termRes.draftProvenance === 'auto-filled' &&
          termRes.draftSourceTool
        ) {
          nextAutoFilled.newLoanTermMonths = termRes.draftSourceTool;
        }
        if (termRes.suggestion) {
          nextSuggestions.newLoanTermMonths = termRes.suggestion;
        }
      } else if (
        termRes.action === 'auto-fill' &&
        termRes.sharedEntry &&
        typeof termRes.sharedEntry.value === 'number'
      ) {
        nextDraft.newLoan = normalizeNewLoan({
          ...nextDraft.newLoan,
          termMonths: termRes.sharedEntry.value,
        });
        nextAutoFilled.newLoanTermMonths = termRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'newLoan.termMonths',
          value: termRes.sharedEntry.value,
          sourceTool: termRes.sharedEntry.sourceTool,
          appliedSeq: termRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (termRes.suggestion) {
        nextSuggestions.newLoanTermMonths = termRes.suggestion;
      }

      const methodRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        mode: 'default',
        fieldName: 'newLoan.repaymentMethod',
        sharedKey: 'loan.newMortgage.repaymentMethod',
        policy: 'auto',
      });
      if (methodRes.action === 'keep-draft') {
        if (
          methodRes.draftProvenance === 'auto-filled' &&
          methodRes.draftSourceTool
        ) {
          nextAutoFilled.newLoanRepaymentMethod = methodRes.draftSourceTool;
        }
        if (methodRes.suggestion) {
          nextSuggestions.newLoanRepaymentMethod = methodRes.suggestion;
        }
      } else if (
        methodRes.action === 'auto-fill' &&
        methodRes.sharedEntry &&
        (methodRes.sharedEntry.value === 'equal-payment' ||
          methodRes.sharedEntry.value === 'equal-principal' ||
          methodRes.sharedEntry.value === 'lump-sum')
      ) {
        nextDraft.newLoan = normalizeNewLoan({
          ...nextDraft.newLoan,
          repaymentMethod: methodRes.sharedEntry.value,
        });
        nextAutoFilled.newLoanRepaymentMethod =
          methodRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'newLoan.repaymentMethod',
          value: methodRes.sharedEntry.value,
          sourceTool: methodRes.sharedEntry.sourceTool,
          appliedSeq: methodRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (methodRes.suggestion) {
        nextSuggestions.newLoanRepaymentMethod = methodRes.suggestion;
      }
    }

    if (sessionChanged) {
      updateCalculatorSession(() => nextSession, initialSession.generation);
      if (savedDraft) {
        saveDsrDraft(nextDraft);
      }
    }

    setDraft(nextDraft);
    setAutoFilledFields(nextAutoFilled);
    setSuggestions(nextSuggestions);
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        clearDsrDraft();
        setIsSharePreview(false);
        setPreviewDraft(null);
        setPreviewPolicy(null);
        setDraft(createDefaultDsrDraftState());
        setAutoFilledFields({});
        setSuggestions({});
        stripDsrShareParams();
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
      const hasShareEntry = detectSharePreviewEntry(params, {
        calculatorParamKeys: [
          'income',
          'existingLoans',
          'newLoan',
          'calculated',
        ],
        hasValidInternalHandoff: false,
      });

      if (hasShareEntry) {
        const parsedIncome = DSR_QUERY_PARSERS.income.parseServerSide(
          params.get('income') ?? undefined
        );
        const parsedPolicy = params.has('policy')
          ? DSR_QUERY_PARSERS.policy.parseServerSide(
              params.get('policy') ?? undefined
            )
          : null;
        const hydratedPreview: DsrDraftState = {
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

        stripDsrShareParams();
        setPreviewDraft(hydratedPreview);
        setPreviewPolicy(parsedPolicy);
        setIsSharePreview(true);
        return;
      }

      // 약정액은 한도를 계산한 도구만 남긴다. DSR이 직접 넘긴 값에는 없다.
      if (readHandoff('zento:loan-handoff:v1')?.loanCommitment !== undefined) {
        entrySourceRef.current = 'handoff';
      }
      hydrateNormalSession();
    });

    return () => {
      active = false;
    };
  }, [hydrateNormalSession]);

  const [hasEdited, setHasEdited] = useState(false);
  const updateDraft = useCallback(
    (updater: (prev: DsrDraftState) => DsrDraftState) => {
      setHasEdited(true);
      if (isSharePreview) {
        setPreviewDraft(prev => (prev ? updater(prev) : prev));
        return;
      }

      setDraft(prev => {
        const next = updater(prev);
        saveDsrDraft(next);
        return next;
      });
    },
    [isSharePreview]
  );

  const activeDraft = isSharePreview && previewDraft ? previewDraft : draft;
  const annualIncome = activeDraft.income;
  const policyVersion =
    isSharePreview && previewPolicy ? previewPolicy : queryState.policy;
  const existingLoans = activeDraft.existingLoans;
  const newLoan = activeDraft.newLoan;
  const hasCalculated = activeDraft.calculated;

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

  useCalculationCompleteEvent({
    toolId: TOOL_ID,
    hasEdited,
    hasResult: hasCalculated && summary !== null,
    entrySourceRef,
  });

  const commitFieldToSession = useCallback(
    (
      fieldName: string,
      value: string | number | boolean,
      sharedKey: SharedFieldKey,
      sharedValue: string | number | boolean | null
    ) => {
      if (isSharePreview) return;

      updateCalculatorSession(current => {
        if (sharedValue === null) {
          return clearToolField(current, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName,
            emptyValue: 0,
            sharedKey,
          });
        }
        return commitToolField(current, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName,
          value,
          sharedKey,
          sharedValue,
        });
      }, generationRef.current);
    },
    [isSharePreview]
  );

  const setAnnualIncome = (value: number) => {
    const normalized = Number.isFinite(value)
      ? Math.max(0, Math.round(value))
      : 0;
    updateDraft(prev => ({
      ...prev,
      income: normalized,
    }));
    if (!isSharePreview) {
      setSuggestions(prev => ({ ...prev, annualIncome: undefined }));
      commitFieldToSession(
        'income',
        normalized,
        'loan.dsr.annualIncomeWon',
        normalized > 0 ? normalized : null
      );
    }
  };

  const setNewLoan = (value: DsrLoanInput) => {
    const normalizedNext = normalizeNewLoan(value);
    const prevLoan = newLoan;

    updateDraft(prev => ({
      ...prev,
      newLoan: normalizedNext,
    }));

    if (isSharePreview) return;

    if (normalizedNext.balance !== prevLoan.balance) {
      commitFieldToSession(
        'newLoan.balance',
        normalizedNext.balance,
        'loan.desiredAmountWon',
        normalizedNext.balance > 0 ? normalizedNext.balance : null
      );
    }

    if (normalizedNext.loanType === 'mortgage') {
      if (normalizedNext.annualRate !== prevLoan.annualRate) {
        setAutoFilledFields(prev => ({ ...prev, newLoanRate: undefined }));
        setSuggestions(prev => ({ ...prev, newLoanRate: undefined }));
        commitFieldToSession(
          'newLoan.annualRate',
          normalizedNext.annualRate,
          'loan.newMortgage.annualRate',
          normalizedNext.annualRate
        );
      }
      if (normalizedNext.termMonths !== prevLoan.termMonths) {
        setAutoFilledFields(prev => ({
          ...prev,
          newLoanTermMonths: undefined,
        }));
        setSuggestions(prev => ({ ...prev, newLoanTermMonths: undefined }));
        commitFieldToSession(
          'newLoan.termMonths',
          normalizedNext.termMonths,
          'loan.newMortgage.termMonths',
          normalizedNext.termMonths > 0 ? normalizedNext.termMonths : null
        );
      }
      if (normalizedNext.repaymentMethod !== prevLoan.repaymentMethod) {
        setAutoFilledFields(prev => ({
          ...prev,
          newLoanRepaymentMethod: undefined,
        }));
        setSuggestions(prev => ({
          ...prev,
          newLoanRepaymentMethod: undefined,
        }));
        commitFieldToSession(
          'newLoan.repaymentMethod',
          normalizedNext.repaymentMethod,
          'loan.newMortgage.repaymentMethod',
          normalizedNext.repaymentMethod
        );
      }
    }
  };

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

  const resetCurrentTool = () => {
    clearDsrDraft();
    setIsSharePreview(false);
    setPreviewDraft(null);
    setPreviewPolicy(null);
    setDraft(createDefaultDsrDraftState());
    setAutoFilledFields({});
    setSuggestions({});
    setQueryState({
      policy: getDsrPolicyFor(getKstIsoDate()).preset.version,
    });
    updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );
  };

  const resetAll = () => {
    const latestSession = readCalculatorSession();
    generationRef.current = latestSession.generation;
    setSessionGeneration(latestSession.generation);
    clearDsrDraft();
    setIsSharePreview(false);
    setPreviewDraft(null);
    setPreviewPolicy(null);
    setDraft(createDefaultDsrDraftState());
    setAutoFilledFields({});
    setSuggestions({});
    setQueryState({
      policy: getDsrPolicyFor(getKstIsoDate()).preset.version,
    });
  };

  const returnToMine = () => {
    setIsSharePreview(false);
    setPreviewDraft(null);
    setPreviewPolicy(null);
    hydrateNormalSession();
  };

  const applySharePreview = () => {
    if (!previewDraft) return;

    const applied = {
      ...previewDraft,
      existingLoans: reindexExistingLoans(previewDraft.existingLoans),
      newLoan: normalizeNewLoan(previewDraft.newLoan),
    };
    saveDsrDraft(applied);
    setDraft(applied);
    if (previewPolicy) {
      setQueryState({ policy: previewPolicy });
    }

    updateCalculatorSession(current => {
      let next = current;
      if (applied.income > 0) {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'income',
          value: applied.income,
          sharedKey: 'loan.dsr.annualIncomeWon',
          sharedValue: applied.income,
        });
      }
      if (applied.newLoan.loanType === 'mortgage') {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'newLoan.annualRate',
          value: applied.newLoan.annualRate,
          sharedKey: 'loan.newMortgage.annualRate',
          sharedValue: applied.newLoan.annualRate,
        });
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'newLoan.termMonths',
          value: applied.newLoan.termMonths,
          sharedKey: 'loan.newMortgage.termMonths',
          sharedValue: applied.newLoan.termMonths,
        });
        next = commitToolField(next, {
          toolId: TOOL_ID,
          mode: 'default',
          fieldName: 'newLoan.repaymentMethod',
          value: applied.newLoan.repaymentMethod,
          sharedKey: 'loan.newMortgage.repaymentMethod',
          sharedValue: applied.newLoan.repaymentMethod,
        });
      }
      return next;
    }, generationRef.current);

    setIsSharePreview(false);
    setPreviewDraft(null);
    setPreviewPolicy(null);
    setAutoFilledFields({});
    setSuggestions({});
  };

  const applySuggestionItem = useCallback(
    (
      key: keyof DsrSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      if (key === 'annualIncome' && typeof suggestion.value === 'number') {
        const val = Math.round(suggestion.value);
        updateDraft(prev => ({ ...prev, income: val }));
      } else if (
        key === 'newLoanRate' &&
        typeof suggestion.value === 'number'
      ) {
        const val = suggestion.value;
        updateDraft(prev => ({
          ...prev,
          newLoan: normalizeNewLoan({ ...prev.newLoan, annualRate: val }),
        }));
        setAutoFilledFields(prev => ({
          ...prev,
          newLoanRate: suggestion.sourceTool,
        }));
      } else if (
        key === 'newLoanTermMonths' &&
        typeof suggestion.value === 'number'
      ) {
        const val = Math.round(suggestion.value);
        updateDraft(prev => ({
          ...prev,
          newLoan: normalizeNewLoan({ ...prev.newLoan, termMonths: val }),
        }));
        setAutoFilledFields(prev => ({
          ...prev,
          newLoanTermMonths: suggestion.sourceTool,
        }));
      } else if (
        key === 'newLoanRepaymentMethod' &&
        (suggestion.value === 'equal-payment' ||
          suggestion.value === 'equal-principal' ||
          suggestion.value === 'lump-sum')
      ) {
        const val = suggestion.value;
        updateDraft(prev => ({
          ...prev,
          newLoan: normalizeNewLoan({ ...prev.newLoan, repaymentMethod: val }),
        }));
        setAutoFilledFields(prev => ({
          ...prev,
          newLoanRepaymentMethod: suggestion.sourceTool,
        }));
      }

      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            mode: 'default',
            fieldName,
            value: suggestion.value,
            sourceTool: suggestion.sourceTool,
            appliedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [sessionGeneration, updateDraft]
  );

  const dismissSuggestionItem = useCallback(
    (
      key: keyof DsrSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
            mode: 'default',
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
      suggestions.annualIncome &&
      typeof suggestions.annualIncome.value === 'number'
    ) {
      const s = suggestions.annualIncome;
      items.push({
        id: 'dsr-annual-income',
        sourceTool: s.sourceTool,
        summaryText: `세전 연소득 ${formatCurrencyToKoreanUnits(s.value as number)}이 있어요 (부부 합산 기준이라면 그대로, 단독 소득이면 수정해 쓰세요).`,
        actionLabel: '연소득 적용',
        onApply: () => applySuggestionItem('annualIncome', s, 'income'),
        onDismiss: () => dismissSuggestionItem('annualIncome', s, 'income'),
      });
    }

    if (
      suggestions.newLoanRate &&
      typeof suggestions.newLoanRate.value === 'number'
    ) {
      const s = suggestions.newLoanRate;
      items.push({
        id: 'dsr-new-loan-rate',
        sourceTool: s.sourceTool,
        summaryText: `주담대 예상 금리 연 ${s.value}%를 가져올 수 있어요.`,
        actionLabel: '금리 적용',
        onApply: () =>
          applySuggestionItem('newLoanRate', s, 'newLoan.annualRate'),
        onDismiss: () =>
          dismissSuggestionItem('newLoanRate', s, 'newLoan.annualRate'),
      });
    }

    if (
      suggestions.newLoanTermMonths &&
      typeof suggestions.newLoanTermMonths.value === 'number'
    ) {
      const s = suggestions.newLoanTermMonths;
      items.push({
        id: 'dsr-new-loan-term',
        sourceTool: s.sourceTool,
        summaryText: `주담대 만기 ${s.value}개월을 가져올 수 있어요.`,
        actionLabel: '만기 적용',
        onApply: () =>
          applySuggestionItem('newLoanTermMonths', s, 'newLoan.termMonths'),
        onDismiss: () =>
          dismissSuggestionItem('newLoanTermMonths', s, 'newLoan.termMonths'),
      });
    }

    if (
      suggestions.newLoanRepaymentMethod &&
      (suggestions.newLoanRepaymentMethod.value === 'equal-payment' ||
        suggestions.newLoanRepaymentMethod.value === 'equal-principal' ||
        suggestions.newLoanRepaymentMethod.value === 'lump-sum')
    ) {
      const s = suggestions.newLoanRepaymentMethod;
      items.push({
        id: 'dsr-new-loan-method',
        sourceTool: s.sourceTool,
        summaryText: `상환 방식(${formatRepaymentMethodLabel(s.value as DsrLoanInput['repaymentMethod'])})을 가져올 수 있어요.`,
        actionLabel: '방식 적용',
        onApply: () =>
          applySuggestionItem(
            'newLoanRepaymentMethod',
            s,
            'newLoan.repaymentMethod'
          ),
        onDismiss: () =>
          dismissSuggestionItem(
            'newLoanRepaymentMethod',
            s,
            'newLoan.repaymentMethod'
          ),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, isSharePreview, suggestions]);

  const mortgageAutoFillSource =
    newLoan.loanType === 'mortgage'
      ? (autoFilledFields.newLoanRate ??
        autoFilledFields.newLoanTermMonths ??
        autoFilledFields.newLoanRepaymentMethod ??
        null)
      : null;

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
    isSharePreview,
    suggestionItems,
    mortgageAutoFillSource,
    setAnnualIncome,
    setPolicyVersion: (value: typeof policyVersion) => {
      setHasEdited(true);
      if (isSharePreview) {
        setPreviewPolicy(value);
        return;
      }
      setQueryState({ policy: value });
    },
    setNewLoan,
    setHasCalculated: (value: boolean) =>
      updateDraft(prev => ({
        ...prev,
        calculated: value,
      })),
    addExistingLoan,
    updateExistingLoan,
    removeExistingLoan,
    reset: resetCurrentTool,
    resetAll,
    returnToMine,
    applySharePreview,
  };
}
