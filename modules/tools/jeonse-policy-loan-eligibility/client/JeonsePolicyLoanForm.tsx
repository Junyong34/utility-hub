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
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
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
  evaluateJeonsePolicyLoans,
  type JeonseEligibilityReport,
} from '../domain/calculation';
import {
  JeonsePolicyLoanResults,
  type JeonseRelatedTool,
} from '../ui/JeonsePolicyLoanResults';

const TOOL_ID: CalculatorToolId = 'jeonse-policy-loan-eligibility';
const MAX_WON = 999_999_999_999;
const regions = listRegionOptions();

const INPUT_FIELD_NAMES = [
  'application-date',
  'age',
  'children',
  'household-homes',
  'annual-income',
  'net-assets',
  'applicant-income',
  'floor-area',
  'deposit',
  'balance-date',
  'move-in-date',
  'renewal-date',
] as const;

const WON_FIELD_SET = new Set<string>([
  'annual-income',
  'net-assets',
  'applicant-income',
  'deposit',
]);

const SELECT_FIELD_NAMES = [
  'head',
  'marital',
  'recent-child',
  'existing-loans',
  'applicant-is-tenant',
  'relocation',
  'rural-housing',
  'lease-paid',
] as const;

const choices = {
  marital: [
    ['unmarried', '미혼'],
    ['married', '혼인 7년 초과'],
    ['newlywed', '혼인 7년 이내'],
    ['marriage-planned', '3개월 이내 결혼 예정'],
  ],
  head: [
    ['single-head', '단독세대주'],
    ['head', '그 외 세대주'],
    ['planned-head', '인정되는 세대주 예정자'],
    ['not-head', '해당 없음'],
  ],
  confirm: [
    ['yes', '해당'],
    ['no', '해당 없음'],
  ],
  loan: [
    ['none', '해당 대출 없음'],
    ['existing', '대출 이용 중'],
    ['possible-exception', '예외 가능성 있음'],
  ],
  lease: [
    ['new', '신규 계약'],
    ['renewal', '갱신 또는 월세에서 전세 전환'],
  ],
} as const;

function readChoice<T extends string>(
  data: FormData,
  name: string,
  options: readonly (readonly [T, string])[]
): T | null {
  return options.find(([value]) => value === data.get(name))?.[0] ?? null;
}

function readConfirmation(data: FormData, name: string): boolean | null {
  const value = readChoice(data, name, choices.confirm);
  return value === null ? null : value === 'yes';
}

function readText(data: FormData, name: string): string | null {
  const value = data.get(name);
  return typeof value === 'string' && value !== '' ? value : null;
}

function readNumber(data: FormData, name: string): number | null {
  const value = readText(data, name);
  return value !== null && Number.isFinite(Number(value))
    ? Number(value)
    : null;
}

function findSidoForDistrict(districtCode: string): string {
  return (
    regions.find(r => r.districts.some(d => d.code === districtCode))?.code ??
    ''
  );
}

function getDistrictDisplayLabel(districtCode: string): string {
  for (const sido of regions) {
    const found = sido.districts.find(d => d.code === districtCode);
    if (found) return `${sido.name} ${found.name}`;
  }
  return districtCode;
}

function getMaritalLabel(code: string): string {
  return choices.marital.find(([key]) => key === code)?.[1] ?? code;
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

interface FieldProps {
  name: string;
  label: string;
  hint?: string;
}

function SelectField({
  name,
  label,
  hint,
  options,
  value,
  onChange,
}: FieldProps & {
  options: readonly (readonly [string, string])[];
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
        placeholder="선택 안 함"
        emptyOptionLabel="선택 안 함"
        options={options.map(([val, text]) => ({ value: val, label: text }))}
        onValueChange={onChange}
        ariaDescribedBy={hint ? `${name}-hint` : undefined}
        triggerClassName="text-base md:text-sm"
      />
      {hint ? (
        <FieldDescription id={`${name}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}

function InputField({
  name,
  label,
  hint,
  kind = 'integer',
}: FieldProps & { kind?: 'integer' | 'won' | 'area' | 'date' }) {
  const props = {
    id: name,
    name,
    'aria-describedby': hint ? `${name}-hint` : undefined,
  };
  const area = kind === 'area';
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {kind === 'won' ? (
        <WonInput {...props} />
      ) : kind === 'date' ? (
        <Input {...props} type="date" />
      ) : (
        <Input
          {...props}
          type="number"
          min={area ? '0.01' : '0'}
          step={area ? '0.01' : '1'}
          inputMode={area ? 'decimal' : 'numeric'}
        />
      )}
      {hint ? (
        <FieldDescription id={`${name}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}

type JeonseAutoFillKey =
  | 'annualIncome'
  | 'applicantIncome'
  | 'netAssets'
  | 'age'
  | 'marital'
  | 'children';

type JeonseAutoFilledFields = Partial<
  Record<JeonseAutoFillKey, CalculatorToolId>
>;

interface JeonseSuggestionsState {
  annualIncome?: FieldSuggestion;
  applicantIncome?: FieldSuggestion;
  netAssets?: FieldSuggestion;
  age?: FieldSuggestion<'policyLoan.applicantAge'>;
  marital?: FieldSuggestion<'policyLoan.maritalStatus'>;
  children?: FieldSuggestion<'policyLoan.childrenCount'>;
  district?: FieldSuggestion<'lease.regionCode'>;
  deposit?: FieldSuggestion<'lease.jeonseDepositWon'>;
  balanceDate?: FieldSuggestion<'lease.balanceDate'>;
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

export function JeonsePolicyLoanForm({
  relatedTools,
}: {
  relatedTools: readonly JeonseRelatedTool[];
}) {
  const hydrated = useHydrated();
  const today = useKstDate();
  const [report, setReport] = useState<JeonseEligibilityReport | null>(null);
  const [sido, setSido] = useState('');
  const [district, setDistrict] = useState('');
  const [leaseKind, setLeaseKind] = useState('');
  const [selectValues, setSelectValues] = useState<Record<string, string>>({});
  const [formResetKey, setFormResetKey] = useState(0);
  const [autoFilledFields, setAutoFilledFields] =
    useState<JeonseAutoFilledFields>({});
  const [suggestions, setSuggestions] = useState<JeonseSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const districts =
    regions.find(region => region.code === sido)?.districts ?? [];

  const clearAllLocalState = useCallback(() => {
    setSido('');
    setDistrict('');
    setLeaseKind('');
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
      if (typeof draftValues.sido === 'string') setSido(draftValues.sido);
      if (typeof draftValues.district === 'string') {
        if (!draftValues.sido) {
          const derived = findSidoForDistrict(draftValues.district);
          if (derived) setSido(derived);
        }
        setDistrict(draftValues.district);
      }
      const restoredLeaseKind =
        typeof draftValues['lease-kind'] === 'string'
          ? draftValues['lease-kind']
          : '';
      if (restoredLeaseKind) {
        setLeaseKind(restoredLeaseKind);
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

      const nextAutoFilled: JeonseAutoFilledFields = {};
      const nextSuggestions: JeonseSuggestionsState = {};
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
        fieldName: 'age',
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
        if (form) setFormInputValue(form, 'age', val);
        nextAutoFilled.age = ageRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'age',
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
        fieldName: 'marital',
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
        choices.marital.some(([k]) => k === maritalRes.sharedEntry!.value)
      ) {
        const val = maritalRes.sharedEntry.value;
        nextSelectValues.marital = val;
        nextAutoFilled.marital = maritalRes.sharedEntry.sourceTool;
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'marital',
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

      const districtRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'district',
        sharedKey: 'lease.regionCode',
        policy: 'suggest',
      });
      if (districtRes.suggestion) {
        nextSuggestions.district = districtRes.suggestion;
      }

      const depositRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'deposit',
        sharedKey: 'lease.jeonseDepositWon',
        policy: 'suggest',
      });
      if (depositRes.suggestion) {
        nextSuggestions.deposit = depositRes.suggestion;
      }

      const balanceDateRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'balance-date',
        sharedKey: 'lease.balanceDate',
        policy: 'suggest',
      });
      if (balanceDateRes.suggestion) {
        nextSuggestions.balanceDate = balanceDateRes.suggestion;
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
        let sharedValue: string | number | undefined;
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
        } else if (name === 'age' && el.value !== '') {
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
        } else if (name === 'deposit') {
          const parsed = parseWonAmount(el.value);
          if (parsed !== null && parsed > 0) {
            sharedKey = 'lease.jeonseDepositWon';
            sharedValue = parsed;
          }
        } else if (
          name === 'balance-date' &&
          leaseKind === 'new' &&
          el.value !== ''
        ) {
          sharedKey = 'lease.balanceDate';
          sharedValue = el.value;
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
  }, [leaseKind]);

  const handleSelectChange = (
    name: string,
    value: string,
    sharedKey?: SharedFieldKey
  ) => {
    setSelectValues(prev => ({ ...prev, [name]: value }));
    if (name === 'marital') {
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
    const form = new FormData(event.currentTarget);
    const districtCode = readText(form, 'district') ?? district;
    const region =
      districtCode === null || districtCode === ''
        ? null
        : resolveHousingRegion(districtCode);
    const contract = readChoice(form, 'lease-kind', choices.lease);
    setReport(
      evaluateJeonsePolicyLoans({
        applicationDate: readText(form, 'application-date') ?? '',
        age: readNumber(form, 'age'),
        headType: readChoice(form, 'head', choices.head),
        maritalStatus: readChoice(form, 'marital', choices.marital),
        childCount: readNumber(form, 'children'),
        recentChild: readConfirmation(form, 'recent-child'),
        relocationSupport: readConfirmation(form, 'relocation'),
        annualIncome: parseWonAmount(form.get('annual-income')),
        applicantIncome: parseWonAmount(form.get('applicant-income')),
        applicantIsTenant: readConfirmation(form, 'applicant-is-tenant'),
        netAssets: parseWonAmount(form.get('net-assets')),
        householdHomes: readNumber(form, 'household-homes'),
        existingLoans: readChoice(form, 'existing-loans', choices.loan),
        region: region
          ? region.isCapitalArea
            ? 'capital'
            : 'noncapital'
          : null,
        ruralHousing: readConfirmation(form, 'rural-housing'),
        floorArea: readNumber(form, 'floor-area'),
        deposit: parseWonAmount(form.get('deposit')),
        leasePaid: readConfirmation(form, 'lease-paid'),
        lease:
          contract === 'new'
            ? {
                kind: contract,
                balanceDate: readText(form, 'balance-date'),
                moveInDate: readText(form, 'move-in-date'),
              }
            : contract === 'renewal'
              ? {
                  kind: contract,
                  renewalDate: readText(form, 'renewal-date'),
                }
              : null,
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
      key: keyof JeonseSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      let storedValue: string = String(suggestion.value);

      if (key === 'marital' && typeof suggestion.value === 'string') {
        setSelectValues(prev => ({ ...prev, marital: storedValue }));
        setAutoFilledFields(prev => ({
          ...prev,
          marital: suggestion.sourceTool,
        }));
      } else if (key === 'district' && typeof suggestion.value === 'string') {
        if (resolveHousingRegion(suggestion.value)) {
          const derivedSido = findSidoForDistrict(suggestion.value);
          if (derivedSido) setSido(derivedSido);
          setDistrict(suggestion.value);
        }
      } else if (
        key === 'balanceDate' &&
        typeof suggestion.value === 'string'
      ) {
        if (leaseKind !== 'new') {
          setLeaseKind('new');
        }
        const el = document.getElementById('balance-date');
        if (el instanceof HTMLInputElement) {
          el.value = suggestion.value;
        } else {
          window.requestAnimationFrame(() => {
            const target = document.getElementById('balance-date');
            if (target instanceof HTMLInputElement) {
              target.value = String(suggestion.value);
            }
          });
        }
      } else if (typeof suggestion.value === 'number') {
        const el = document.getElementById(fieldName);
        if (el instanceof HTMLInputElement) {
          el.value = String(Math.round(suggestion.value));
          if (WON_FIELD_SET.has(fieldName)) {
            formatAndValidateWonInput(el, { min: 0, max: MAX_WON });
          }
          storedValue = el.value;
        }
        if (
          key === 'annualIncome' ||
          key === 'applicantIncome' ||
          key === 'netAssets' ||
          key === 'age' ||
          key === 'children'
        ) {
          setAutoFilledFields(prev => ({
            ...prev,
            [key]: suggestion.sourceTool,
          }));
        }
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
    [leaseKind, sessionGeneration]
  );

  const dismissSuggestionItem = useCallback(
    (
      key: keyof JeonseSuggestionsState,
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
        id: 'jeonse-annual-income',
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
        id: 'jeonse-applicant-income',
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
        id: 'jeonse-net-assets',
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
        id: 'jeonse-age',
        sourceTool: s.sourceTool,
        summaryText: `신청인 만 나이 ${s.value}세(신청 기준일 확인 필요)가 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('age', s, 'age'),
        onDismiss: () => dismissSuggestionItem('age', s, 'age'),
      });
    }

    if (suggestions.marital && typeof suggestions.marital.value === 'string') {
      const s = suggestions.marital;
      items.push({
        id: 'jeonse-marital',
        sourceTool: s.sourceTool,
        summaryText: `혼인 상태(${getMaritalLabel(s.value)})가 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('marital', s, 'marital'),
        onDismiss: () => dismissSuggestionItem('marital', s, 'marital'),
      });
    }

    if (
      suggestions.children &&
      typeof suggestions.children.value === 'number'
    ) {
      const s = suggestions.children;
      items.push({
        id: 'jeonse-children',
        sourceTool: s.sourceTool,
        summaryText: `미성년 자녀 수 ${s.value}명이 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('children', s, 'children'),
        onDismiss: () => dismissSuggestionItem('children', s, 'children'),
      });
    }

    if (
      suggestions.district &&
      typeof suggestions.district.value === 'string'
    ) {
      const s = suggestions.district;
      items.push({
        id: 'jeonse-district',
        sourceTool: s.sourceTool,
        summaryText: `임차 주택 소재지 ${getDistrictDisplayLabel(s.value)}가 있어요.`,
        actionLabel: '지역 적용',
        onApply: () => applySuggestionItem('district', s, 'district'),
        onDismiss: () => dismissSuggestionItem('district', s, 'district'),
      });
    }

    if (suggestions.deposit && typeof suggestions.deposit.value === 'number') {
      const s = suggestions.deposit;
      items.push({
        id: 'jeonse-deposit',
        sourceTool: s.sourceTool,
        summaryText: `임차보증금 ${formatCurrencyToKoreanUnits(s.value)}이 있어요.`,
        actionLabel: '보증금 적용',
        onApply: () => applySuggestionItem('deposit', s, 'deposit'),
        onDismiss: () => dismissSuggestionItem('deposit', s, 'deposit'),
      });
    }

    if (
      suggestions.balanceDate &&
      typeof suggestions.balanceDate.value === 'string'
    ) {
      const s = suggestions.balanceDate;
      items.push({
        id: 'jeonse-balance-date',
        sourceTool: s.sourceTool,
        summaryText: `신규 계약 잔금지급일 ${s.value}이 있어요.`,
        actionLabel: '날짜 적용',
        onApply: () => applySuggestionItem('balanceDate', s, 'balance-date'),
        onDismiss: () =>
          dismissSuggestionItem('balanceDate', s, 'balance-date'),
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
          scopeLabel="전세 정책대출 확인"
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
              aria-label="전세자금대출 조건 입력"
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
                  <InputField name="age" label="신청인 만 나이" />
                  <SelectField
                    name="head"
                    label="신청인 세대주 유형"
                    value={selectValues.head ?? ''}
                    onChange={value => handleSelectChange('head', value)}
                    options={choices.head}
                    hint="세대주로 인정되는 배우자와 세대 분가·합가 예정 여부는 기금 안내를 확인하세요."
                  />
                  <SelectField
                    name="marital"
                    label="혼인 상태"
                    value={selectValues.marital ?? ''}
                    onChange={value =>
                      handleSelectChange(
                        'marital',
                        value,
                        'policyLoan.maritalStatus'
                      )
                    }
                    options={choices.marital}
                  />
                  <InputField name="children" label="미성년 자녀 수" />
                  <SelectField
                    name="recent-child"
                    label="접수일 기준 2년 내 출산·입양"
                    value={selectValues['recent-child'] ?? ''}
                    onChange={value =>
                      handleSelectChange('recent-child', value)
                    }
                    options={choices.confirm}
                    hint="임신 중인 태아는 제외해요. 입양아는 신청 접수일에 만 2세 미만이어야 해요."
                  />
                  <InputField
                    name="household-homes"
                    label="세대 전체 보유 주택 수"
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  소득·자산과 기존 대출
                </FieldLegend>
                {sharedHouseholdSource ? (
                  <AutoFillProvenanceHint
                    sourceTool={sharedHouseholdSource}
                    fieldLabel="가구 소득·순자산"
                  />
                ) : null}
                <FieldGroup className="grid min-w-0 gap-4 calculator-fields">
                  <InputField
                    name="annual-income"
                    label="부부합산 연소득 (원)"
                    kind="won"
                    hint="미혼은 본인, 결혼 예정은 배우자 예정자의 소득까지 합산하세요."
                  />
                  <InputField
                    name="net-assets"
                    label="부부합산 순자산 (원)"
                    kind="won"
                    hint="미혼은 본인 순자산을 입력하세요."
                  />
                  <SelectField
                    name="existing-loans"
                    label="중복 심사 대상 대출"
                    value={selectValues['existing-loans'] ?? ''}
                    onChange={value =>
                      handleSelectChange('existing-loans', value)
                    }
                    options={choices.loan}
                    hint="성년 세대원의 기금대출, 신청인과 배우자의 전세대출·주택담보대출을 확인하세요."
                  />
                </FieldGroup>
                <details className="rounded-md border border-hairline-soft p-3">
                  <summary className="cursor-pointer text-sm font-medium">
                    신혼·맞벌이·이주지원 소득 특례
                  </summary>
                  <FieldGroup className="mt-4 grid min-w-0 gap-4 calculator-fields">
                    <InputField
                      name="applicant-income"
                      label="신청인 연소득 (원)"
                      kind="won"
                    />
                    <SelectField
                      name="applicant-is-tenant"
                      label="신청인이 계약서상 임차인"
                      value={selectValues['applicant-is-tenant'] ?? ''}
                      onChange={value =>
                        handleSelectChange('applicant-is-tenant', value)
                      }
                      options={choices.confirm}
                    />
                    <SelectField
                      name="relocation"
                      label="이주지원 소득 특례"
                      value={selectValues.relocation ?? ''}
                      onChange={value =>
                        handleSelectChange('relocation', value)
                      }
                      options={choices.confirm}
                      hint="혁신도시 이전 공공기관 종사자, 재개발 구역 이주 세입자, 위험건축물 이주지원 대상자는 상품별 안내를 확인하세요."
                    />
                  </FieldGroup>
                </details>
              </FieldSet>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  임차할 주택
                </FieldLegend>
                <FieldGroup className="grid min-w-0 gap-4 calculator-fields">
                  <SelectField
                    name="sido"
                    label="임차 주택 시·도"
                    value={sido}
                    options={regions.map(item => [item.code, item.name])}
                    onChange={value => {
                      setSido(value);
                      setDistrict('');
                      updateCalculatorSession(current => {
                        let next = commitToolField(current, {
                          toolId: TOOL_ID,
                          fieldName: 'sido',
                          value,
                        });
                        next = clearToolField(next, {
                          toolId: TOOL_ID,
                          fieldName: 'district',
                          emptyValue: '',
                          sharedKey: 'lease.regionCode',
                        });
                        return next;
                      }, generationRef.current);
                    }}
                  />
                  <SelectField
                    key={sido}
                    name="district"
                    label="임차 주택 시·군·구"
                    value={district}
                    onChange={value => {
                      setDistrict(value);
                      setSuggestions(prev => ({
                        ...prev,
                        district: undefined,
                      }));
                      updateCalculatorSession(current => {
                        if (!value) {
                          return clearToolField(current, {
                            toolId: TOOL_ID,
                            fieldName: 'district',
                            emptyValue: '',
                            sharedKey: 'lease.regionCode',
                          });
                        }
                        return commitToolField(current, {
                          toolId: TOOL_ID,
                          fieldName: 'district',
                          value,
                          sharedKey: resolveHousingRegion(value)
                            ? 'lease.regionCode'
                            : undefined,
                          sharedValue: resolveHousingRegion(value)
                            ? value
                            : undefined,
                        });
                      }, generationRef.current);
                    }}
                    options={districts.map(item => [item.code, item.name])}
                  />
                  <InputField
                    name="floor-area"
                    label="임차 전용면적 (㎡)"
                    kind="area"
                  />
                  <InputField
                    name="deposit"
                    label="임차보증금 (원)"
                    kind="won"
                  />
                  <SelectField
                    name="rural-housing"
                    label="비수도권 비도시 읍·면 주택"
                    value={selectValues['rural-housing'] ?? ''}
                    onChange={value =>
                      handleSelectChange('rural-housing', value)
                    }
                    options={choices.confirm}
                    hint="수도권이거나 주거용 오피스텔이면 ‘해당 없음’을 선택하세요."
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  임대차계약과 날짜
                </FieldLegend>
                <FieldGroup className="grid min-w-0 gap-4 calculator-fields">
                  <SelectField
                    name="lease-kind"
                    label="계약 유형"
                    value={leaseKind}
                    options={choices.lease}
                    onChange={value => {
                      setLeaseKind(value);
                      updateCalculatorSession(
                        current =>
                          commitToolField(current, {
                            toolId: TOOL_ID,
                            fieldName: 'lease-kind',
                            value,
                          }),
                        generationRef.current
                      );
                    }}
                  />
                  {leaseKind === 'new' ? (
                    <>
                      <InputField
                        name="balance-date"
                        label="잔금지급일 (선택)"
                        kind="date"
                      />
                      <InputField
                        name="move-in-date"
                        label="전입일 (선택)"
                        kind="date"
                      />
                    </>
                  ) : leaseKind === 'renewal' ? (
                    <InputField
                      name="renewal-date"
                      label="갱신일 또는 전환일 (선택)"
                      kind="date"
                    />
                  ) : null}
                  <SelectField
                    name="lease-paid"
                    label="계약 체결 및 보증금 5% 이상 납부"
                    value={selectValues['lease-paid'] ?? ''}
                    onChange={value => handleSelectChange('lease-paid', value)}
                    options={choices.confirm}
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
        aria-labelledby="jeonse-policy-loan-results"
        className="flex min-w-0 scroll-mt-24 flex-col gap-4 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <h2 id="jeonse-policy-loan-results" className="text-xl font-semibold">
          상품별 판정
        </h2>
        <JeonsePolicyLoanResults report={report} relatedTools={relatedTools} />
      </section>
    </div>
  );
}
