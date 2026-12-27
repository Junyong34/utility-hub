'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AutoFillProvenanceHint,
  CalculatorResetMenu,
  SharedSuggestionBanner,
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
  type SuggestionGroupItem,
} from '@/modules/calculator-session/client';
import {
  applySuggestedField,
  clearToolField,
  commitToolField,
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
import { useHydrated } from '@/shared/client/use-hydrated';
import { getKstDate, useKstDate } from '@/shared/client/use-kst-date';
import {
  formatCurrencyToKoreanUnits,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { FormSelect } from '@/shared/ui/select';
import { formatAndValidateWonInput, WonInput } from '@/shared/ui/won-input';
import {
  evaluatePurchasePolicyLoans,
  type PurchaseEligibilityReport,
} from '../domain/calculation';
import {
  PurchasePolicyLoanResults,
  type PurchaseRelatedTool,
} from '../ui/PurchasePolicyLoanResults';

const TOOL_ID: CalculatorToolId = 'purchase-policy-loan-eligibility';
const MAX_WON = 999_999_999_999;

const INPUT_FIELD_NAMES = [
  'application-date',
  'applicant-age',
  'children',
  'annual-income',
  'applicant-income',
  'net-assets',
  'household-homes',
  'couple-homes',
  'floor-area',
  'assessed-price',
  'hf-highest-price',
] as const;

const WON_FIELD_SET = new Set<string>([
  'annual-income',
  'applicant-income',
  'net-assets',
  'assessed-price',
  'hf-highest-price',
]);

const SELECT_FIELD_NAMES = [
  'head-type',
  'marital-status',
  'first-home',
  'newborn',
  'existing-loans',
  'property-location',
] as const;

const maritalOptions = [
  ['unmarried', '미혼'],
  ['married', '혼인 7년 초과'],
  ['newlywed', '혼인 7년 이내'],
  ['marriage-planned', '3개월 이내 결혼 예정'],
] as const;
const headOptions = [
  ['single-head', '단독세대주'],
  ['head', '그 외 세대주'],
  ['not-head', '세대주 아님'],
] as const;
const yesNoOptions = [
  ['yes', '해당'],
  ['no', '해당 없음'],
] as const;
const newbornOptions = [
  ...yesNoOptions,
  ['special-supply', '신생아 공급 당첨'],
] as const;
const debtOptions = [
  ['none', '해당 대출 없음'],
  ['repayment-or-release', '전세 상환·보증 해지'],
  ['overlapping', '중복 불가 대출 이용 중'],
] as const;
const locationOptions = [
  ['capital', '수도권'],
  ['noncapital-other', '비수도권 일반'],
  ['noncapital-rural', '비수도권 비도시 읍·면'],
] as const;

type Choice = readonly [string, string];

function readChoice<T extends string>(
  data: FormData,
  name: string,
  choices: readonly (readonly [T, string])[]
): T | null {
  const value = data.get(name);
  return choices.find(([key]) => key === value)?.[0] ?? null;
}

function readNumber(data: FormData, name: string): number | null {
  const value = data.get(name);
  if (typeof value !== 'string' || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getMaritalLabel(code: string): string {
  return maritalOptions.find(([key]) => key === code)?.[1] ?? code;
}

function setFormInputValue(
  form: HTMLFormElement,
  name: string,
  value: string
): void {
  const el = form.elements.namedItem(name);
  if (!(el instanceof HTMLInputElement)) return;
  el.value = value;
  if (WON_FIELD_SET.has(name)) {
    formatAndValidateWonInput(el, { min: 0, max: MAX_WON });
  }
}

interface FormFieldProps {
  name: string;
  label: string;
  hint?: string;
}

function ChoiceField({
  name,
  label,
  hint,
  options,
  value,
  onChange,
}: FormFieldProps & {
  options: readonly Choice[];
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <FormSelect
        id={name}
        name={name}
        value={value}
        onValueChange={onChange}
        placeholder="선택 안 함"
        emptyOptionLabel="선택 안 함"
        options={options.map(([val, text]) => ({ value: val, label: text }))}
        ariaDescribedBy={hint ? `${name}-hint` : undefined}
        triggerClassName="text-base md:text-sm"
      />
      {hint ? (
        <FieldDescription id={`${name}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}

function NumberField({
  name,
  label,
  hint,
  type = 'number',
}: FormFieldProps & { type?: 'number' | 'won' | 'area' }) {
  const props = {
    id: name,
    name,
    'aria-describedby': hint ? `${name}-hint` : undefined,
  };
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {type === 'won' ? (
        <WonInput {...props} />
      ) : (
        <Input
          {...props}
          type="number"
          min={type === 'area' ? '0.01' : 0}
          step={type === 'area' ? '0.01' : 1}
          inputMode={type === 'area' ? 'decimal' : 'numeric'}
        />
      )}
      {hint ? (
        <FieldDescription id={`${name}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}

type PurchaseAutoFillKey =
  | 'annualIncome'
  | 'applicantIncome'
  | 'netAssets'
  | 'age'
  | 'marital'
  | 'children';

type PurchaseAutoFilledFields = Partial<
  Record<PurchaseAutoFillKey, CalculatorToolId>
>;

interface PurchaseSuggestionsState {
  annualIncome?: FieldSuggestion;
  applicantIncome?: FieldSuggestion;
  netAssets?: FieldSuggestion;
  age?: FieldSuggestion<'policyLoan.applicantAge'>;
  marital?: FieldSuggestion<'policyLoan.maritalStatus'>;
  children?: FieldSuggestion<'policyLoan.childrenCount'>;
}

function hasSameCriterionDate(
  session: CalculatorSessionState,
  sourceTool: CalculatorToolId,
  currentAppDate: string
): boolean {
  const sourceDraft =
    session.drafts[getDraftKey(sourceTool, 'default')]?.values;
  const sourceDate = sourceDraft?.['application-date'];
  if (typeof sourceDate === 'string' && sourceDate !== '') {
    return sourceDate === currentAppDate;
  }
  return currentAppDate === getKstDate();
}

export function PurchasePolicyLoanForm({
  relatedTools,
}: {
  relatedTools: readonly PurchaseRelatedTool[];
}) {
  const hydrated = useHydrated();
  const today = useKstDate();
  const [report, setReport] = useState<PurchaseEligibilityReport | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [selectValues, setSelectValues] = useState<Record<string, string>>({});
  const [autoFilledFields, setAutoFilledFields] =
    useState<PurchaseAutoFilledFields>({});
  const [suggestions, setSuggestions] = useState<PurchaseSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const clearAllLocalState = useCallback(() => {
    setSelectValues({});
    setReport(null);
    setAutoFilledFields({});
    setSuggestions({});
    setFormResetKey(prev => prev + 1);
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        clearAllLocalState();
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
  }, [clearAllLocalState]);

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

      const draftValues =
        initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};
      const form = formRef.current;

      const nextSelectValues: Record<string, string> = {};
      for (const selectName of SELECT_FIELD_NAMES) {
        const val = draftValues[selectName];
        if (typeof val === 'string') {
          nextSelectValues[selectName] = val;
        }
      }

      if (form) {
        for (const name of INPUT_FIELD_NAMES) {
          const val = draftValues[name];
          if (typeof val === 'string' && val !== '') {
            setFormInputValue(form, name, val);
          }
        }
      }

      const currentAppDate =
        typeof draftValues['application-date'] === 'string' &&
        draftValues['application-date'] !== ''
          ? draftValues['application-date']
          : getKstDate();

      const nextAutoFilled: PurchaseAutoFilledFields = {};
      const nextSuggestions: PurchaseSuggestionsState = {};
      let nextSession: CalculatorSessionState = initialSession;
      let sessionChanged = false;

      const wonSharedBindings: Array<{
        key: 'annualIncome' | 'applicantIncome' | 'netAssets';
        fieldName: string;
        sharedKey:
          | 'policyLoan.householdIncomeWon'
          | 'policyLoan.applicantIncomeWon'
          | 'policyLoan.netAssetsWon';
      }> = [
        {
          key: 'annualIncome',
          fieldName: 'annual-income',
          sharedKey: 'policyLoan.householdIncomeWon',
        },
        {
          key: 'applicantIncome',
          fieldName: 'applicant-income',
          sharedKey: 'policyLoan.applicantIncomeWon',
        },
        {
          key: 'netAssets',
          fieldName: 'net-assets',
          sharedKey: 'policyLoan.netAssetsWon',
        },
      ];

      for (const binding of wonSharedBindings) {
        const res = resolveFieldHydration(nextSession, {
          toolId: TOOL_ID,
          fieldName: binding.fieldName,
          sharedKey: binding.sharedKey,
          policy: 'auto',
        });
        if (res.action === 'keep-draft') {
          if (res.draftProvenance === 'auto-filled' && res.draftSourceTool) {
            nextAutoFilled[binding.key] = res.draftSourceTool;
          }
          if (res.suggestion) {
            nextSuggestions[binding.key] = res.suggestion;
          }
        } else if (
          res.action === 'auto-fill' &&
          res.sharedEntry &&
          typeof res.sharedEntry.value === 'number'
        ) {
          const textVal = String(Math.round(res.sharedEntry.value));
          if (form) {
            setFormInputValue(form, binding.fieldName, textVal);
          }
          const formatted =
            form?.elements.namedItem(binding.fieldName) instanceof
            HTMLInputElement
              ? (form.elements.namedItem(binding.fieldName) as HTMLInputElement)
                  .value
              : textVal;
          nextAutoFilled[binding.key] = res.sharedEntry.sourceTool;
          nextSession = recordAutoFilledField(nextSession, {
            toolId: TOOL_ID,
            fieldName: binding.fieldName,
            value: formatted,
            sourceTool: res.sharedEntry.sourceTool,
            appliedSeq: res.sharedEntry.seq,
          });
          sessionChanged = true;
        } else if (res.suggestion) {
          nextSuggestions[binding.key] = res.suggestion;
        }
      }

      const ageShared = nextSession.shared['policyLoan.applicantAge'];
      const agePolicy =
        ageShared &&
        hasSameCriterionDate(nextSession, ageShared.sourceTool, currentAppDate)
          ? 'auto'
          : 'suggest';
      const ageRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'applicant-age',
        sharedKey: 'policyLoan.applicantAge',
        policy: agePolicy,
      });
      if (ageRes.action === 'keep-draft') {
        if (
          ageRes.draftProvenance === 'auto-filled' &&
          ageRes.draftSourceTool
        ) {
          nextAutoFilled.age = ageRes.draftSourceTool;
        }
        if (ageRes.suggestion) {
          nextSuggestions.age = ageRes.suggestion;
        }
      } else if (
        ageRes.action === 'auto-fill' &&
        ageRes.sharedEntry &&
        typeof ageRes.sharedEntry.value === 'number'
      ) {
        const val = String(Math.round(ageRes.sharedEntry.value));
        if (form) setFormInputValue(form, 'applicant-age', val);
        nextAutoFilled.age = ageRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'applicant-age',
          value: val,
          sourceTool: ageRes.sharedEntry.sourceTool,
          appliedSeq: ageRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (ageRes.suggestion) {
        nextSuggestions.age = ageRes.suggestion;
      }

      const maritalShared = nextSession.shared['policyLoan.maritalStatus'];
      const maritalPolicy =
        maritalShared &&
        hasSameCriterionDate(
          nextSession,
          maritalShared.sourceTool,
          currentAppDate
        )
          ? 'auto'
          : 'suggest';
      const maritalRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'marital-status',
        sharedKey: 'policyLoan.maritalStatus',
        policy: maritalPolicy,
      });
      if (maritalRes.action === 'keep-draft') {
        if (
          maritalRes.draftProvenance === 'auto-filled' &&
          maritalRes.draftSourceTool
        ) {
          nextAutoFilled.marital = maritalRes.draftSourceTool;
        }
        if (maritalRes.suggestion) {
          nextSuggestions.marital = maritalRes.suggestion;
        }
      } else if (
        maritalRes.action === 'auto-fill' &&
        maritalRes.sharedEntry &&
        typeof maritalRes.sharedEntry.value === 'string' &&
        maritalOptions.some(([k]) => k === maritalRes.sharedEntry!.value)
      ) {
        const val = maritalRes.sharedEntry.value;
        nextSelectValues['marital-status'] = val;
        nextAutoFilled.marital = maritalRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'marital-status',
          value: val,
          sourceTool: maritalRes.sharedEntry.sourceTool,
          appliedSeq: maritalRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (maritalRes.suggestion) {
        nextSuggestions.marital = maritalRes.suggestion;
      }

      const childShared = nextSession.shared['policyLoan.childrenCount'];
      const childPolicy =
        childShared &&
        hasSameCriterionDate(
          nextSession,
          childShared.sourceTool,
          currentAppDate
        )
          ? 'auto'
          : 'suggest';
      const childRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'children',
        sharedKey: 'policyLoan.childrenCount',
        policy: childPolicy,
      });
      if (childRes.action === 'keep-draft') {
        if (
          childRes.draftProvenance === 'auto-filled' &&
          childRes.draftSourceTool
        ) {
          nextAutoFilled.children = childRes.draftSourceTool;
        }
        if (childRes.suggestion) {
          nextSuggestions.children = childRes.suggestion;
        }
      } else if (
        childRes.action === 'auto-fill' &&
        childRes.sharedEntry &&
        typeof childRes.sharedEntry.value === 'number'
      ) {
        const val = String(Math.round(childRes.sharedEntry.value));
        if (form) setFormInputValue(form, 'children', val);
        nextAutoFilled.children = childRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'children',
          value: val,
          sourceTool: childRes.sharedEntry.sourceTool,
          appliedSeq: childRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (childRes.suggestion) {
        nextSuggestions.children = childRes.suggestion;
      }

      if (sessionChanged) {
        updateCalculatorSession(() => nextSession, initialSession.generation);
      }

      setSelectValues(nextSelectValues);
      setAutoFilledFields(nextAutoFilled);
      setSuggestions(nextSuggestions);
    });

    return () => {
      active = false;
    };
  }, []);

  const persistInputsToDraft = useCallback(() => {
    const form = formRef.current;
    if (!form) return;

    updateCalculatorSession(current => {
      let next = current;
      for (const name of INPUT_FIELD_NAMES) {
        const el = form.elements.namedItem(name);
        if (!(el instanceof HTMLInputElement)) continue;

        let sharedKey: SharedFieldKey | undefined;
        let sharedValue: number | undefined;
        if (name === 'annual-income') {
          const parsed = parseWonAmount(el.value);
          if (parsed !== null && parsed >= 0) {
            sharedKey = 'policyLoan.householdIncomeWon';
            sharedValue = parsed;
          }
        } else if (name === 'applicant-income') {
          const parsed = parseWonAmount(el.value);
          if (parsed !== null && parsed >= 0) {
            sharedKey = 'policyLoan.applicantIncomeWon';
            sharedValue = parsed;
          }
        } else if (name === 'net-assets') {
          const parsed = parseWonAmount(el.value);
          if (parsed !== null && parsed >= 0) {
            sharedKey = 'policyLoan.netAssetsWon';
            sharedValue = parsed;
          }
        } else if (name === 'applicant-age' && el.value !== '') {
          const parsed = Number(el.value);
          if (Number.isFinite(parsed) && parsed >= 0) {
            sharedKey = 'policyLoan.applicantAge';
            sharedValue = Math.round(parsed);
          }
        } else if (name === 'children' && el.value !== '') {
          const parsed = Number(el.value);
          if (Number.isFinite(parsed) && parsed >= 0) {
            sharedKey = 'policyLoan.childrenCount';
            sharedValue = Math.round(parsed);
          }
        }

        if (el.value === '') {
          next = clearToolField(next, {
            toolId: TOOL_ID,
            fieldName: name,
            emptyValue: '',
            sharedKey,
          });
        } else {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: name,
            value: el.value,
            sharedKey,
            sharedValue,
          });
        }
      }
      return next;
    }, generationRef.current);
  }, []);

  const handleSelectChange = (
    name: string,
    value: string,
    sharedKey?: SharedFieldKey
  ) => {
    setSelectValues(prev => ({ ...prev, [name]: value }));
    if (name === 'marital-status') {
      setAutoFilledFields(prev => ({ ...prev, marital: undefined }));
      setSuggestions(prev => ({ ...prev, marital: undefined }));
    }
    updateCalculatorSession(current => {
      if (!value) {
        return clearToolField(current, {
          toolId: TOOL_ID,
          fieldName: name,
          emptyValue: '',
          sharedKey,
        });
      }
      return commitToolField(current, {
        toolId: TOOL_ID,
        fieldName: name,
        value,
        sharedKey,
        sharedValue: sharedKey ? value : undefined,
      });
    }, generationRef.current);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstHome = readChoice(data, 'first-home', yesNoOptions);
    const newborn = readChoice(data, 'newborn', newbornOptions);

    setReport(
      evaluatePurchasePolicyLoans({
        applicationDate: String(data.get('application-date') ?? ''),
        age: readNumber(data, 'applicant-age'),
        maritalStatus: readChoice(data, 'marital-status', maritalOptions),
        headType: readChoice(data, 'head-type', headOptions),
        childCount: readNumber(data, 'children'),
        firstHome: firstHome === null ? null : firstHome === 'yes',
        newborn:
          newborn === 'special-supply'
            ? 'special-supply'
            : newborn === null
              ? null
              : newborn === 'yes',
        annualIncome: parseWonAmount(data.get('annual-income')),
        applicantIncome: parseWonAmount(data.get('applicant-income')),
        netAssets: parseWonAmount(data.get('net-assets')),
        householdHomes: readNumber(data, 'household-homes'),
        coupleHomes: readNumber(data, 'couple-homes'),
        existingLoans: readChoice(data, 'existing-loans', debtOptions),
        location: readChoice(data, 'property-location', locationOptions),
        floorArea: readNumber(data, 'floor-area'),
        assessedPrice: parseWonAmount(data.get('assessed-price')),
        hfHighestPrice: parseWonAmount(data.get('hf-highest-price')),
      })
    );

    resultsRef.current?.focus();
  }

  const handleResetCurrent = () => {
    clearAllLocalState();
    updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );
  };

  const handleResetAll = () => {
    const latestSession = readCalculatorSession();
    generationRef.current = latestSession.generation;
    setSessionGeneration(latestSession.generation);
    clearAllLocalState();
  };

  const applySuggestionItem = useCallback(
    (
      key: keyof PurchaseSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      let storedValue: string = String(suggestion.value);

      if (key === 'marital' && typeof suggestion.value === 'string') {
        setSelectValues(prev => ({ ...prev, 'marital-status': storedValue }));
        setAutoFilledFields(prev => ({
          ...prev,
          marital: suggestion.sourceTool,
        }));
      } else if (typeof suggestion.value === 'number') {
        const el = document.getElementById(fieldName);
        if (el instanceof HTMLInputElement) {
          el.value = String(Math.round(suggestion.value));
          if (WON_FIELD_SET.has(fieldName)) {
            formatAndValidateWonInput(el, { min: 0, max: MAX_WON });
          }
          storedValue = el.value;
        }
        setAutoFilledFields(prev => ({
          ...prev,
          [key]: suggestion.sourceTool,
        }));
      }

      setReport(null);
      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            fieldName,
            value: storedValue,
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
      key: keyof PurchaseSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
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
    const items: SuggestionGroupItem[] = [];

    if (
      suggestions.annualIncome &&
      typeof suggestions.annualIncome.value === 'number'
    ) {
      const s = suggestions.annualIncome;
      const amount = s.value as number;
      items.push({
        id: 'purchase-annual-income',
        sourceTool: s.sourceTool,
        summaryText: `부부합산 연소득 ${formatCurrencyToKoreanUnits(amount)}이 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('annualIncome', s, 'annual-income'),
        onDismiss: () =>
          dismissSuggestionItem('annualIncome', s, 'annual-income'),
      });
    }

    if (
      suggestions.applicantIncome &&
      typeof suggestions.applicantIncome.value === 'number'
    ) {
      const s = suggestions.applicantIncome;
      const amount = s.value as number;
      items.push({
        id: 'purchase-applicant-income',
        sourceTool: s.sourceTool,
        summaryText: `신청인 연소득 ${formatCurrencyToKoreanUnits(amount)}이 있어요.`,
        actionLabel: '적용',
        onApply: () =>
          applySuggestionItem('applicantIncome', s, 'applicant-income'),
        onDismiss: () =>
          dismissSuggestionItem('applicantIncome', s, 'applicant-income'),
      });
    }

    if (
      suggestions.netAssets &&
      typeof suggestions.netAssets.value === 'number'
    ) {
      const s = suggestions.netAssets;
      const amount = s.value as number;
      items.push({
        id: 'purchase-net-assets',
        sourceTool: s.sourceTool,
        summaryText: `부부합산 순자산 ${formatCurrencyToKoreanUnits(amount)}이 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('netAssets', s, 'net-assets'),
        onDismiss: () => dismissSuggestionItem('netAssets', s, 'net-assets'),
      });
    }

    if (suggestions.age && typeof suggestions.age.value === 'number') {
      const s = suggestions.age;
      items.push({
        id: 'purchase-age',
        sourceTool: s.sourceTool,
        summaryText: `신청인 만 나이 ${s.value}세(신청 기준일 확인 필요)가 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('age', s, 'applicant-age'),
        onDismiss: () => dismissSuggestionItem('age', s, 'applicant-age'),
      });
    }

    if (suggestions.marital && typeof suggestions.marital.value === 'string') {
      const s = suggestions.marital;
      items.push({
        id: 'purchase-marital',
        sourceTool: s.sourceTool,
        summaryText: `혼인 상태(${getMaritalLabel(s.value)})가 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('marital', s, 'marital-status'),
        onDismiss: () => dismissSuggestionItem('marital', s, 'marital-status'),
      });
    }

    if (
      suggestions.children &&
      typeof suggestions.children.value === 'number'
    ) {
      const s = suggestions.children;
      items.push({
        id: 'purchase-children',
        sourceTool: s.sourceTool,
        summaryText: `미성년 자녀 수 ${s.value}명이 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('children', s, 'children'),
        onDismiss: () => dismissSuggestionItem('children', s, 'children'),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, suggestions]);

  const sharedHouseholdSource =
    autoFilledFields.annualIncome ??
    autoFilledFields.applicantIncome ??
    autoFilledFields.netAssets;
  const sharedApplicantSource =
    autoFilledFields.age ??
    autoFilledFields.marital ??
    autoFilledFields.children;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="주택구입 정책대출 확인"
        />
      </div>

      {suggestionItems.length > 0 ? (
        <SharedSuggestionBanner items={suggestionItems} />
      ) : null}

      <Card>
        <CardContent>
          <form
            key={formResetKey}
            ref={formRef}
            method="dialog"
            onSubmit={submit}
            onChange={() => {
              setReport(null);
              persistInputsToDraft();
            }}
          >
            <fieldset
              aria-label="주택구입 조건 입력"
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-7"
            >
              <Field className="max-w-60">
                <FieldLabel htmlFor="application-date">신청 기준일</FieldLabel>
                <Input
                  id="application-date"
                  name="application-date"
                  type="date"
                  required
                  defaultValue={today}
                />
              </Field>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  신청인과 가구
                </FieldLegend>
                {sharedApplicantSource ? (
                  <AutoFillProvenanceHint
                    sourceTool={sharedApplicantSource}
                    fieldLabel="신청인 나이·혼인·자녀 정보"
                  />
                ) : null}
                <FieldGroup className="grid min-w-0 gap-4 calculator-fields">
                  <NumberField name="applicant-age" label="신청인 만 나이" />
                  <ChoiceField
                    name="head-type"
                    label="신청인 세대주 유형"
                    value={selectValues['head-type'] ?? ''}
                    onChange={value => handleSelectChange('head-type', value)}
                    options={headOptions}
                    hint="미혼이며 직계존속·미성년 형제자매와 합가한 지 6개월 미만이면 단독세대주 제한이 적용될 수 있어요."
                  />
                  <ChoiceField
                    name="marital-status"
                    label="혼인 상태"
                    value={selectValues['marital-status'] ?? ''}
                    onChange={value =>
                      handleSelectChange(
                        'marital-status',
                        value,
                        'policyLoan.maritalStatus'
                      )
                    }
                    options={maritalOptions}
                  />
                  <NumberField name="children" label="미성년 자녀 수" />
                  <ChoiceField
                    name="first-home"
                    label="생애최초 주택구입"
                    value={selectValues['first-home'] ?? ''}
                    onChange={value => handleSelectChange('first-home', value)}
                    options={yesNoOptions}
                  />
                  <ChoiceField
                    name="newborn"
                    label="출산·입양 조건"
                    value={selectValues.newborn ?? ''}
                    onChange={value => handleSelectChange('newborn', value)}
                    options={newbornOptions}
                    hint="접수일 기준 2년 이내 출산·입양에 해당하면 선택하세요. 입양아는 접수일에 만 2세 미만이어야 해요."
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  소득과 주택 보유
                </FieldLegend>
                {sharedHouseholdSource ? (
                  <AutoFillProvenanceHint
                    sourceTool={sharedHouseholdSource}
                    fieldLabel="가구 소득·순자산"
                  />
                ) : null}
                <FieldGroup className="grid min-w-0 gap-4 calculator-fields">
                  <NumberField
                    name="annual-income"
                    label="부부합산 연소득 (원)"
                    type="won"
                    hint="미혼은 본인 소득을 입력하세요. 결혼 예정이면 배우자 예정자의 소득도 합산하세요."
                  />
                  <NumberField
                    name="applicant-income"
                    label="신청인 연소득 (원)"
                    type="won"
                    hint="신혼 소득 특례나 신생아 특례 맞벌이 요건을 확인할 때 입력하세요."
                  />
                  <NumberField
                    name="net-assets"
                    label="부부합산 순자산 (원)"
                    type="won"
                    hint="미혼은 본인의 순자산을 입력하세요."
                  />
                  <ChoiceField
                    name="existing-loans"
                    label="기존 기금 대출·주택담보대출"
                    value={selectValues['existing-loans'] ?? ''}
                    onChange={value =>
                      handleSelectChange('existing-loans', value)
                    }
                    options={debtOptions}
                    hint="세대원의 기금 대출이나 신청인·배우자의 다른 주택 담보대출을 확인하세요. 실행일까지 상환할 기금 전세대출이나 해지할 동일 주택 HF 보증은 두 번째 항목이에요."
                  />
                  <NumberField
                    name="household-homes"
                    label="세대 전체 보유 주택 수"
                    hint="디딤돌 기준입니다. 분양권·입주권도 포함해 주세요."
                  />
                  <NumberField
                    name="couple-homes"
                    label="본인·배우자 보유 주택 수"
                    hint="보금자리론 기준으로, 구매할 주택은 빼고 입력하세요."
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  구입할 주택
                </FieldLegend>
                <FieldGroup className="grid min-w-0 gap-4 calculator-fields">
                  <ChoiceField
                    name="property-location"
                    label="소재지 구분"
                    value={selectValues['property-location'] ?? ''}
                    onChange={value =>
                      handleSelectChange('property-location', value)
                    }
                    options={locationOptions}
                  />
                  <NumberField
                    name="floor-area"
                    label="주거 전용면적 (㎡)"
                    type="area"
                  />
                  <NumberField
                    name="assessed-price"
                    label="담보주택 평가액 (원)"
                    type="won"
                    hint="기금 디딤돌 대출에서 사용할 기준 금액이에요."
                  />
                  <NumberField
                    name="hf-highest-price"
                    label="시세·평가액·매매가 중 최고액 (원)"
                    type="won"
                    hint="보금자리론에서는 셋 중 하나라도 6억 원을 넘으면 미충족이에요."
                  />
                </FieldGroup>
              </FieldSet>
              <Button type="submit" className="min-h-11 self-stretch">
                상품별 조건 확인
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      <section
        ref={resultsRef}
        tabIndex={-1}
        aria-labelledby="purchase-policy-results"
        className="scroll-mt-24 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
      >
        <h2 id="purchase-policy-results" className="mb-4 text-xl font-semibold">
          상품별 판정
        </h2>
        <PurchasePolicyLoanResults
          report={report}
          relatedTools={relatedTools}
        />
      </section>
    </div>
  );
}
