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
  resetSingleTool,
  resolveFieldHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import { useHydrated } from '@/shared/client/use-hydrated';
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
  calculateRentTaxCredit,
  isRentTaxCreditYear,
  RENT_TAX_CREDIT_POLICY,
  type RentTaxCreditResult,
  type RentTaxHousehold,
  type RentTaxIncome,
} from '../public.ts';
import { RentTaxCreditResultView } from '../ui.ts';

const TOOL_ID: CalculatorToolId = 'rent-tax-credit-calculator';
const DEFAULT_YEAR = String(RENT_TAX_CREDIT_POLICY.defaultYear);

const NUMERIC_FIELD_NAMES = [
  'gross-salary',
  'combined-income',
  'monthly-rent',
  'paid-months',
  'income-tax',
  'head-rent',
  'area',
  'assessed-value',
] as const;

const WON_FIELD_SET = new Set<string>([
  'gross-salary',
  'combined-income',
  'monthly-rent',
  'income-tax',
  'head-rent',
  'assessed-value',
]);

interface NumericFieldProps {
  name: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  description?: string;
  won?: boolean;
}

function NumericField({
  name,
  label,
  min = 0,
  max,
  step = 1,
  description,
  won,
}: NumericFieldProps) {
  const inputProps = {
    id: name,
    name,
    min,
    max,
    'aria-describedby': description ? `${name}-description` : undefined,
  };
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {won ? (
        <WonInput {...inputProps} />
      ) : (
        <Input
          {...inputProps}
          type="number"
          inputMode={step === 1 ? 'numeric' : 'decimal'}
          step={step}
        />
      )}
      {description ? (
        <FieldDescription id={`${name}-description`}>
          {description}
        </FieldDescription>
      ) : null}
    </Field>
  );
}

interface ChoiceFieldProps {
  name: string;
  label: string;
  options: readonly (readonly [string, string])[];
  description?: string;
  value?: string;
  onChange?: (value: string) => void;
}

function ChoiceField({
  name,
  label,
  options,
  description,
  value,
  onChange,
}: ChoiceFieldProps) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <FormSelect
        id={name}
        name={name}
        value={value}
        options={options.map(([val, text]) => ({ value: val, label: text }))}
        onValueChange={onChange}
        ariaDescribedBy={description ? `${name}-description` : undefined}
        triggerClassName="text-base md:text-sm"
      />
      {description ? (
        <FieldDescription id={`${name}-description`}>
          {description}
        </FieldDescription>
      ) : null}
    </Field>
  );
}

const CONFIRMATION_OPTIONS = [
  ['', '선택해 주세요'],
  ['yes', '예'],
  ['no', '아니요'],
] as const;

function readNumber(data: FormData, name: string): number | null {
  const value = data.get(name);
  return typeof value === 'string' && value !== '' ? Number(value) : null;
}

function readConfirmation(data: FormData, name: string): boolean | null {
  const value = data.get(name);
  if (value === 'yes') return true;
  if (value === 'no') return false;
  return null;
}

function setFormFieldValue(
  form: HTMLFormElement,
  name: string,
  value: string,
  min = 0
): void {
  const el = form.elements.namedItem(name);
  if (!(el instanceof HTMLInputElement)) return;
  el.value = value;
  if (WON_FIELD_SET.has(name)) {
    formatAndValidateWonInput(el, { min, max: 999_999_999_999 });
  }
}

interface RentTaxSuggestionsState {
  monthlyRent?: FieldSuggestion<'lease.monthlyRentWon'>;
  area?: FieldSuggestion<'purchase.exclusiveAreaM2'>;
}

interface RentTaxCreditFormProps {
  relatedTools: readonly { href: string; label: string }[];
}

export function RentTaxCreditForm({ relatedTools }: RentTaxCreditFormProps) {
  const hydrated = useHydrated();
  const formRef = useRef<HTMLFormElement>(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [year, setYear] = useState(DEFAULT_YEAR);
  const yearSupported = isRentTaxCreditYear(Number(year));
  const [incomeType, setIncomeType] = useState('');
  const [householdType, setHouseholdType] = useState('');
  const [expandedArea, setExpandedArea] = useState('');
  const [addressMatch, setAddressMatch] = useState('');
  const [eligibleName, setEligibleName] = useState('');
  const [result, setResult] = useState<RentTaxCreditResult | null>(null);
  const [suggestions, setSuggestions] = useState<RentTaxSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const clearAllLocalState = useCallback(() => {
    setYear(DEFAULT_YEAR);
    setIncomeType('');
    setHouseholdType('');
    setExpandedArea('');
    setAddressMatch('');
    setEligibleName('');
    setResult(null);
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
      if (typeof draftValues.year === 'string') setYear(draftValues.year);
      if (typeof draftValues.incomeType === 'string') {
        setIncomeType(draftValues.incomeType);
      }
      if (typeof draftValues.householdType === 'string') {
        setHouseholdType(draftValues.householdType);
      }
      if (typeof draftValues.expandedArea === 'string') {
        setExpandedArea(draftValues.expandedArea);
      }
      if (typeof draftValues.addressMatch === 'string') {
        setAddressMatch(draftValues.addressMatch);
      }
      if (typeof draftValues.eligibleName === 'string') {
        setEligibleName(draftValues.eligibleName);
      }

      const form = formRef.current;
      if (form) {
        for (const name of NUMERIC_FIELD_NAMES) {
          const val = draftValues[name];
          if (typeof val === 'string' && val !== '') {
            setFormFieldValue(
              form,
              name,
              val,
              name === 'monthly-rent' || name === 'head-rent' ? 1 : 0
            );
          }
        }
      }

      const nextSuggestions: RentTaxSuggestionsState = {};
      const rentRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'monthly-rent',
        sharedKey: 'lease.monthlyRentWon',
        policy: 'suggest',
      });
      if (rentRes.suggestion) {
        nextSuggestions.monthlyRent = rentRes.suggestion;
      }

      const areaRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'area',
        sharedKey: 'purchase.exclusiveAreaM2',
        policy: 'suggest',
      });
      if (areaRes.suggestion) {
        nextSuggestions.area = areaRes.suggestion;
      }

      setSuggestions(nextSuggestions);
    });

    return () => {
      active = false;
    };
  }, []);

  const persistFormInputsToDraft = useCallback(() => {
    const form = formRef.current;
    if (!form) return;

    updateCalculatorSession(current => {
      let next = current;
      for (const name of NUMERIC_FIELD_NAMES) {
        const el = form.elements.namedItem(name);
        if (!(el instanceof HTMLInputElement)) continue;

        let sharedKey: SharedFieldKey | undefined;
        let sharedValue: number | undefined;
        if (name === 'monthly-rent' && yearSupported) {
          const parsedRent = parseWonAmount(el.value);
          if (parsedRent !== null && parsedRent > 0) {
            sharedKey = 'lease.monthlyRentWon';
            sharedValue = parsedRent;
          }
        } else if (name === 'area') {
          const parsedArea = el.value === '' ? null : Number(el.value);
          if (
            parsedArea !== null &&
            Number.isFinite(parsedArea) &&
            parsedArea > 0
          ) {
            sharedKey = 'purchase.exclusiveAreaM2';
            sharedValue = parsedArea;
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
  }, [yearSupported]);

  const handleSelectCommit = (fieldName: string, value: string) => {
    updateCalculatorSession(
      current =>
        commitToolField(current, {
          toolId: TOOL_ID,
          fieldName,
          value,
        }),
      generationRef.current
    );
  };

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    let income: RentTaxIncome | null = null;
    if (incomeType === 'wages-only') income = { kind: 'wages-only' };
    if (incomeType === 'combined')
      income = {
        kind: 'combined',
        amount: parseWonAmount(data.get('combined-income')),
      };
    let household: RentTaxHousehold | null = null;
    if (householdType === 'standard') household = { kind: 'standard' };
    if (householdType === 'spouse')
      household = {
        kind: 'spouse',
        headRent: parseWonAmount(data.get('head-rent')),
      };
    if (householdType === 'unmet') household = { kind: 'unmet' };

    setResult(
      calculateRentTaxCredit({
        year: Number(year),
        income,
        household,
        grossSalary: parseWonAmount(data.get('gross-salary')),
        monthlyRent: parseWonAmount(data.get('monthly-rent')),
        paidMonths: readNumber(data, 'paid-months'),
        remainingIncomeTax: parseWonAmount(data.get('income-tax')),
        area: readNumber(data, 'area'),
        assessedValue: parseWonAmount(data.get('assessed-value')),
        expandedAreaLimit: readConfirmation(data, 'expanded-area'),
        addressMatches: readConfirmation(data, 'address-match'),
        eligibleLeaseName: readConfirmation(data, 'eligible-name'),
      })
    );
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
      key: keyof RentTaxSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      if (key === 'monthlyRent' && typeof suggestion.value === 'number') {
        const el = document.getElementById('monthly-rent');
        if (el instanceof HTMLInputElement) {
          el.value = String(suggestion.value);
          formatAndValidateWonInput(el, { min: 1, max: 999_999_999_999 });
        }
      } else if (key === 'area' && typeof suggestion.value === 'number') {
        const el = document.getElementById('area');
        if (el instanceof HTMLInputElement) {
          el.value = String(suggestion.value);
        }
      }

      setResult(null);
      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            fieldName,
            value: String(suggestion.value),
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
      key: keyof RentTaxSuggestionsState,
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
      suggestions.monthlyRent &&
      typeof suggestions.monthlyRent.value === 'number'
    ) {
      const s = suggestions.monthlyRent;
      items.push({
        id: 'rent-tax-monthly-rent',
        sourceTool: s.sourceTool,
        summaryText: `월세 ${formatCurrencyToKoreanUnits(s.value)}이 있어요.`,
        actionLabel: '월세 적용',
        onApply: () => applySuggestionItem('monthlyRent', s, 'monthly-rent'),
        onDismiss: () =>
          dismissSuggestionItem('monthlyRent', s, 'monthly-rent'),
      });
    }

    if (suggestions.area && typeof suggestions.area.value === 'number') {
      const s = suggestions.area;
      items.push({
        id: 'rent-tax-area',
        sourceTool: s.sourceTool,
        summaryText: `전용면적 ${s.value}㎡가 있어요.`,
        actionLabel: '면적 적용',
        onApply: () => applySuggestionItem('area', s, 'area'),
        onDismiss: () => dismissSuggestionItem('area', s, 'area'),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, suggestions]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="월세 세액공제 계산기"
        />
      </div>

      {suggestionItems.length > 0 ? (
        <SharedSuggestionBanner items={suggestionItems} />
      ) : null}

      <Card>
        <CardContent>
          {/* 자바스크립트가 실행되기 전에도 입력값을 서버로 제출하지 않는다. */}
          <form
            key={formResetKey}
            ref={formRef}
            method="dialog"
            onSubmit={calculate}
            onChange={() => {
              setResult(null);
              persistFormInputsToDraft();
            }}
          >
            <fieldset
              aria-label="월세 세액공제 계산 입력"
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
            >
              <ChoiceField
                name="payment-year"
                label="월세를 낸 연도"
                value={year}
                onChange={value => {
                  setYear(value);
                  handleSelectCommit('year', value);
                }}
                options={[
                  ...Object.keys(RENT_TAX_CREDIT_POLICY.years).map(
                    value => [value, `${value}년`] as const
                  ),
                  ['other', '그 밖의 연도'],
                ]}
                description={
                  yearSupported
                    ? `${year}년에 낸 월세는 ${Number(year) + 1}년 초 연말정산에서 공제받아요.`
                    : undefined
                }
              />
              {!yearSupported ? (
                <p role="status" className="rounded-md bg-surface p-4 text-sm">
                  아직 지원하지 않는 기간이에요. 2026년과 2027년에 낸 월세만
                  계산할 수 있어요.
                </p>
              ) : null}
              <fieldset
                disabled={!yearSupported}
                className={
                  yearSupported ? 'flex min-w-0 flex-col gap-6' : 'hidden'
                }
              >
                <FieldSet>
                  <FieldLegend className="text-base font-semibold">
                    소득과 월세
                  </FieldLegend>
                  <FieldGroup className="grid min-w-0 gap-4 calculator-fields">
                    <NumericField
                      name="gross-salary"
                      label="총급여 (원)"
                      won
                      description="비과세 급여를 제외한 연간 총급여를 입력하세요."
                    />
                    <ChoiceField
                      name="income-type"
                      label="합산할 다른 종합소득"
                      value={incomeType}
                      onChange={value => {
                        setIncomeType(value);
                        handleSelectCommit('incomeType', value);
                      }}
                      options={[
                        ['', '선택해 주세요'],
                        ['wages-only', '근로소득만 있음'],
                        ['combined', '다른 종합소득도 있음'],
                      ]}
                    />
                    {incomeType === 'combined' ? (
                      <NumericField
                        name="combined-income"
                        label="합산 종합소득금액 (원)"
                        won
                      />
                    ) : null}
                    <NumericField
                      name="monthly-rent"
                      label="월세 (원)"
                      won
                      min={1}
                    />
                    <NumericField
                      name="paid-months"
                      label="낸 개월 수"
                      min={1}
                      max={12}
                    />
                    <NumericField
                      name="income-tax"
                      label="공제 전 소득세액 (원, 선택)"
                      won
                      description="다른 공제 적용 후, 월세 공제 전 남은 결정세액을 넣으면 얼마나 줄어드는지 볼 수 있어요."
                    />
                  </FieldGroup>
                </FieldSet>
                <FieldSet>
                  <FieldLegend className="text-base font-semibold">
                    공제 요건
                  </FieldLegend>
                  <FieldGroup>
                    <ChoiceField
                      name="household-type"
                      label="연말 무주택 세대 요건"
                      value={householdType}
                      onChange={value => {
                        setHouseholdType(value);
                        handleSelectCommit('householdType', value);
                      }}
                      options={[
                        ['', '선택해 주세요'],
                        ['standard', '세대주·공제 대상 세대원'],
                        ['spouse', '별거 배우자 요건 충족'],
                        ['unmet', '해당 없음'],
                      ]}
                      description="세대원은 세대주가 주택 관련 공제를 받지 않아야 합니다. 별거 배우자는 세대주가 월세 공제를 받고, 서로 다른 시·군·자치구에 살며, 같은 주소에 사는 법정 가족이 무주택이어야 합니다."
                    />
                    {householdType === 'spouse' ? (
                      <NumericField
                        name="head-rent"
                        label="세대주가 공제에 적용한 월세액 (원)"
                        won
                        min={1}
                        description="세대주의 세액공제액이 아닌, 공제 대상으로 신고한 1년 치 월세입니다."
                      />
                    ) : null}
                    <div className="grid min-w-0 gap-4 calculator-fields">
                      <NumericField
                        name="area"
                        label="전용면적 (㎡)"
                        min={0.01}
                        step={0.01}
                      />
                      <NumericField
                        name="assessed-value"
                        label="기준시가 (원)"
                        won
                        min={1}
                      />
                    </div>
                    <ChoiceField
                      name="expanded-area"
                      label="100㎡ 면적 기준 적용 대상인가요?"
                      value={expandedArea}
                      onChange={value => {
                        setExpandedArea(value);
                        handleSelectCommit('expandedArea', value);
                      }}
                      options={CONFIRMATION_OPTIONS}
                      description="수도권 밖 비도시 읍·면 주택이거나, 기본공제 대상 자녀·손자녀가 3명 이상이면 ‘예’를 선택하세요."
                    />
                    <ChoiceField
                      name="address-match"
                      label="주민등록과 임대차계약서 주소가 같나요?"
                      value={addressMatch}
                      onChange={value => {
                        setAddressMatch(value);
                        handleSelectCommit('addressMatch', value);
                      }}
                      options={CONFIRMATION_OPTIONS}
                    />
                    <ChoiceField
                      name="eligible-name"
                      label="본인 또는 기본공제 대상자가 계약했나요?"
                      value={eligibleName}
                      onChange={value => {
                        setEligibleName(value);
                        handleSelectCommit('eligibleName', value);
                      }}
                      options={CONFIRMATION_OPTIONS}
                    />
                  </FieldGroup>
                </FieldSet>
                <Button type="submit" className="min-h-11 self-stretch">
                  예상 공제액 계산
                </Button>
              </fieldset>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {yearSupported ? (
        <RentTaxCreditResultView result={result} relatedTools={relatedTools} />
      ) : null}
    </div>
  );
}
