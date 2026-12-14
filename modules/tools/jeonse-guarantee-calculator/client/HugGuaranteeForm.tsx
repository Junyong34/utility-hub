'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useRouter } from 'next/navigation';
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
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import { writeHandoff } from '@/shared/client/session-handoff';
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
import { FormSelect, type FormSelectOption } from '@/shared/ui/select';
import { formatAndValidateWonInput, WonInput } from '@/shared/ui/won-input';
import {
  evaluateHugGuarantee,
  HUG_SOCIAL_DISCOUNTS,
  type HugContract,
  type HugGuaranteeResult,
  type HugHousingType,
} from '../public.ts';
import { HugGuaranteeResultView } from '../ui.ts';

const TOOL_ID: CalculatorToolId = 'jeonse-guarantee-calculator';
const REGIONS = listRegionOptions();
const MAX_WON = 999_999_999_999;

const TEXT_INPUT_FIELDS = [
  'deposit',
  'monthly-rent',
  'senior-lien',
  'valuation',
  'priority-tenants',
  'additional-tenants',
  'application-date',
  'start-date',
  'end-date',
  'balance-date',
  'move-in-date',
  'signed-date',
] as const;

const WON_INPUT_SET = new Set<string>([
  'deposit',
  'monthly-rent',
  'senior-lien',
  'valuation',
  'priority-tenants',
  'additional-tenants',
]);

const HOUSING_TYPES = [
  ['apartment', '아파트'],
  ['multi-unit', '연립·다세대주택'],
  ['multi-house', '단독·다중·다가구주택'],
  ['officetel', '주거용 오피스텔'],
  ['elderly', '노인복지주택'],
  ['ineligible', '그 밖의 주택·시설'],
] as const satisfies readonly (readonly [HugHousingType, string])[];
const PLANNER_SCHEDULE = '/tools/move-in-planner/schedule';

interface SelectFieldProps {
  name: string;
  label: string;
  options: readonly FormSelectOption[];
  placeholder?: string;
  onChange?: (value: string) => void;
  value?: string;
  description?: string;
}

function SelectField({
  name,
  label,
  options,
  placeholder,
  onChange,
  value,
  description,
}: SelectFieldProps) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <FormSelect
        id={name}
        name={name}
        required
        options={options}
        placeholder={placeholder}
        onValueChange={onChange}
        value={value}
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

interface InputFieldProps {
  name: string;
  label: string;
  type?: 'won' | 'date';
  min?: number;
  description?: string;
  required?: boolean;
}

function InputField({
  name,
  label,
  type = 'won',
  min = 0,
  description,
  required,
}: InputFieldProps) {
  const inputProps = {
    id: name,
    name,
    required,
    'aria-describedby': description ? `${name}-description` : undefined,
  };
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {type === 'won' ? (
        <WonInput {...inputProps} min={min} max={MAX_WON} />
      ) : (
        <Input {...inputProps} type="date" />
      )}
      {description ? (
        <FieldDescription id={`${name}-description`}>
          {description}
        </FieldDescription>
      ) : null}
    </Field>
  );
}

function fieldText(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
}

function findSidoForDistrict(districtCode: string): string {
  return (
    REGIONS.find(region => region.districts.some(d => d.code === districtCode))
      ?.code ?? ''
  );
}

function getDistrictDisplayLabel(districtCode: string): string {
  for (const sido of REGIONS) {
    const found = sido.districts.find(d => d.code === districtCode);
    if (found) return `${sido.name} ${found.name}`;
  }
  return districtCode;
}

function setFormWonOrDateValue(
  form: HTMLFormElement,
  name: string,
  value: string,
  min = 0
): void {
  const el = form.elements.namedItem(name);
  if (!(el instanceof HTMLInputElement)) return;
  el.value = value;
  if (WON_INPUT_SET.has(name)) {
    formatAndValidateWonInput(el, { min, max: MAX_WON });
  }
}

interface HugSuggestionsState {
  regionCode?: FieldSuggestion<'lease.regionCode'>;
  deposit?:
    | FieldSuggestion<'lease.jeonseDepositWon'>
    | FieldSuggestion<'lease.monthlyDepositWon'>;
  monthlyRent?: FieldSuggestion<'lease.monthlyRentWon'>;
  balanceDate?: FieldSuggestion<'lease.balanceDate'>;
}

export function HugGuaranteeForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const formRef = useRef<HTMLFormElement>(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [sido, setSido] = useState('');
  const [district, setDistrict] = useState('');
  const [housing, setHousing] = useState('');
  const [valuationType, setValuationType] = useState('market');
  const [contractType, setContractType] = useState('new');
  const [discountType, setDiscountType] = useState('none');
  const [result, setResult] = useState<HugGuaranteeResult | null>(null);
  const [handoffFailed, setHandoffFailed] = useState(false);
  const [suggestions, setSuggestions] = useState<HugSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const districts =
    REGIONS.find(region => region.code === sido)?.districts ?? [];
  const selectedDiscount = HUG_SOCIAL_DISCOUNTS.find(
    discount => discount.id === discountType
  );

  const clearAllLocalState = useCallback(() => {
    setSido('');
    setDistrict('');
    setHousing('');
    setValuationType('market');
    setContractType('new');
    setDiscountType('none');
    setResult(null);
    setHandoffFailed(false);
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

      if (typeof draftValues.sido === 'string') setSido(draftValues.sido);
      if (typeof draftValues.district === 'string') {
        if (!draftValues.sido) {
          const derived = findSidoForDistrict(draftValues.district);
          if (derived) setSido(derived);
        }
        setDistrict(draftValues.district);
      }
      if (typeof draftValues.housing === 'string') {
        setHousing(draftValues.housing);
      }
      if (
        draftValues.valuationType === 'market' ||
        draftValues.valuationType === 'assessed'
      ) {
        setValuationType(draftValues.valuationType);
      }
      if (
        draftValues.contractType === 'new' ||
        draftValues.contractType === 'renewal-increase' ||
        draftValues.contractType === 'renewal-unchanged'
      ) {
        setContractType(draftValues.contractType);
      }
      if (typeof draftValues.discountType === 'string') {
        setDiscountType(draftValues.discountType);
      }

      if (form) {
        for (const name of TEXT_INPUT_FIELDS) {
          const val = draftValues[name];
          if (typeof val === 'string' && val !== '') {
            setFormWonOrDateValue(
              form,
              name,
              val,
              name === 'deposit' || name === 'valuation' ? 1 : 0
            );
          }
        }
        if (typeof draftValues['verified-contracts'] === 'boolean') {
          const checkbox = form.elements.namedItem('verified-contracts');
          if (checkbox instanceof HTMLInputElement) {
            checkbox.checked = draftValues['verified-contracts'];
          }
        }
      }

      const nextSuggestions: HugSuggestionsState = {};
      const regionRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'district',
        sharedKey: 'lease.regionCode',
        policy: 'suggest',
      });
      if (regionRes.suggestion) {
        nextSuggestions.regionCode = regionRes.suggestion;
      }

      const jeonseRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'deposit',
        sharedKey: 'lease.jeonseDepositWon',
        policy: 'suggest',
      });
      const monthlyDepositRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'deposit',
        sharedKey: 'lease.monthlyDepositWon',
        policy: 'suggest',
      });
      if (jeonseRes.suggestion && monthlyDepositRes.suggestion) {
        nextSuggestions.deposit =
          jeonseRes.suggestion.seq >= monthlyDepositRes.suggestion.seq
            ? jeonseRes.suggestion
            : monthlyDepositRes.suggestion;
      } else if (jeonseRes.suggestion) {
        nextSuggestions.deposit = jeonseRes.suggestion;
      } else if (monthlyDepositRes.suggestion) {
        nextSuggestions.deposit = monthlyDepositRes.suggestion;
      }

      const monthlyRentRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'monthly-rent',
        sharedKey: 'lease.monthlyRentWon',
        policy: 'suggest',
      });
      if (monthlyRentRes.suggestion) {
        nextSuggestions.monthlyRent = monthlyRentRes.suggestion;
      }

      const resolvedContractType =
        typeof draftValues.contractType === 'string'
          ? draftValues.contractType
          : 'new';
      if (resolvedContractType === 'new') {
        const balanceDateRes = resolveFieldHydration(initialSession, {
          toolId: TOOL_ID,
          fieldName: 'balance-date',
          sharedKey: 'lease.balanceDate',
          policy: 'suggest',
        });
        if (balanceDateRes.suggestion) {
          nextSuggestions.balanceDate = balanceDateRes.suggestion;
        }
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

    const depositEl = form.elements.namedItem('deposit');
    const rentEl = form.elements.namedItem('monthly-rent');
    const depositVal =
      depositEl instanceof HTMLInputElement
        ? parseWonAmount(depositEl.value)
        : null;
    const rentVal =
      rentEl instanceof HTMLInputElement ? parseWonAmount(rentEl.value) : null;

    updateCalculatorSession(current => {
      let next = current;
      for (const name of TEXT_INPUT_FIELDS) {
        const el = form.elements.namedItem(name);
        if (!(el instanceof HTMLInputElement)) continue;

        let sharedKey: SharedFieldKey | undefined;
        let sharedValue: string | number | undefined;
        if (name === 'deposit' && depositVal !== null && depositVal > 0) {
          sharedKey =
            rentVal !== null && rentVal > 0
              ? 'lease.monthlyDepositWon'
              : 'lease.jeonseDepositWon';
          sharedValue = depositVal;
        } else if (
          name === 'monthly-rent' &&
          rentVal !== null &&
          rentVal >= 0
        ) {
          sharedKey = 'lease.monthlyRentWon';
          sharedValue = rentVal;
        } else if (
          name === 'balance-date' &&
          contractType === 'new' &&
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

      const checkbox = form.elements.namedItem('verified-contracts');
      if (checkbox instanceof HTMLInputElement) {
        next = commitToolField(next, {
          toolId: TOOL_ID,
          fieldName: 'verified-contracts',
          value: checkbox.checked,
        });
      }
      return next;
    }, generationRef.current);
  }, [contractType]);

  const handleSelectCommit = (
    fieldName: string,
    value: string,
    sharedKey?: SharedFieldKey
  ) => {
    updateCalculatorSession(current => {
      if (!value) {
        return clearToolField(current, {
          toolId: TOOL_ID,
          fieldName,
          emptyValue: '',
          sharedKey,
        });
      }
      return commitToolField(current, {
        toolId: TOOL_ID,
        fieldName,
        value,
        sharedKey,
        sharedValue: sharedKey ? value : undefined,
      });
    }, generationRef.current);
  };

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const region = resolveHousingRegion(district);
    const housingType = HOUSING_TYPES.find(([key]) => key === housing)?.[0];
    if (!region || !housingType) {
      setResult({
        kind: 'incomplete',
        message: '소재지와 주택 유형을 선택해 주세요.',
      });
      return;
    }

    const contract: HugContract =
      contractType === 'renewal-increase'
        ? { kind: 'renewal-increase' }
        : contractType === 'renewal-unchanged'
          ? { kind: 'renewal-unchanged' }
          : {
              kind: 'new',
              balanceDate: fieldText(data, 'balance-date'),
              moveInDate: fieldText(data, 'move-in-date'),
              signedDate: fieldText(data, 'signed-date'),
            };

    setResult(
      evaluateHugGuarantee({
        isCapitalArea: region.isCapitalArea,
        housingType,
        contract,
        valuation: {
          kind:
            data.get('valuation-type') === 'assessed' ? 'assessed' : 'market',
          amount: parseWonAmount(data.get('valuation')) ?? 0,
        },
        deposit: parseWonAmount(data.get('deposit')) ?? 0,
        monthlyRent: parseWonAmount(data.get('monthly-rent')) ?? 0,
        seniorLien: parseWonAmount(data.get('senior-lien')) ?? 0,
        priorityTenantDeposits: parseWonAmount(data.get('priority-tenants')),
        additionalTenantDeposits: parseWonAmount(
          data.get('additional-tenants')
        ),
        otherContractsVerified: data.get('verified-contracts') === 'on',
        startDate: fieldText(data, 'start-date'),
        endDate: fieldText(data, 'end-date'),
        applicationDate: fieldText(data, 'application-date'),
        socialDiscount: selectedDiscount?.id ?? 'none',
      })
    );
  }

  function addDeadline(dueDate: string) {
    const saved = writeHandoff('zento:planner-handoff:v1', {
      costs: [],
      schedule: {
        title: 'HUG 전세보증 신청 기한',
        dueDate,
        memo: '신청 기한 추정일입니다. HUG에서 접수 기한을 확인하세요.',
      },
    });
    if (saved) router.push(PLANNER_SCHEDULE);
    else setHandoffFailed(true);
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
      key: keyof HugSuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      if (key === 'regionCode' && typeof suggestion.value === 'string') {
        if (resolveHousingRegion(suggestion.value)) {
          const derivedSido = findSidoForDistrict(suggestion.value);
          if (derivedSido) setSido(derivedSido);
          setDistrict(suggestion.value);
        }
      } else if (key === 'deposit' && typeof suggestion.value === 'number') {
        const el = document.getElementById('deposit');
        if (el instanceof HTMLInputElement) {
          el.value = String(suggestion.value);
          formatAndValidateWonInput(el, { min: 1, max: MAX_WON });
        }
      } else if (
        key === 'monthlyRent' &&
        typeof suggestion.value === 'number'
      ) {
        const el = document.getElementById('monthly-rent');
        if (el instanceof HTMLInputElement) {
          el.value = String(suggestion.value);
          formatAndValidateWonInput(el, { min: 0, max: MAX_WON });
        }
      } else if (
        key === 'balanceDate' &&
        typeof suggestion.value === 'string'
      ) {
        const el = document.getElementById('balance-date');
        if (el instanceof HTMLInputElement) {
          el.value = suggestion.value;
        }
      }

      setResult(null);
      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            fieldName,
            value:
              typeof suggestion.value === 'number'
                ? formatCurrencyToKoreanUnits(suggestion.value)
                : suggestion.value,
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
      key: keyof HugSuggestionsState,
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
      suggestions.regionCode &&
      typeof suggestions.regionCode.value === 'string'
    ) {
      const s = suggestions.regionCode;
      items.push({
        id: 'hug-region',
        sourceTool: s.sourceTool,
        summaryText: `임차 주택 소재지 ${getDistrictDisplayLabel(s.value)}가 있어요.`,
        actionLabel: '지역 적용',
        onApply: () => applySuggestionItem('regionCode', s, 'district'),
        onDismiss: () => dismissSuggestionItem('regionCode', s, 'district'),
      });
    }

    if (suggestions.deposit && typeof suggestions.deposit.value === 'number') {
      const s = suggestions.deposit;
      items.push({
        id: 'hug-deposit',
        sourceTool: s.sourceTool,
        summaryText: `보증금 ${formatCurrencyToKoreanUnits(s.value)}이 있어요.`,
        actionLabel: '보증금 적용',
        onApply: () => applySuggestionItem('deposit', s, 'deposit'),
        onDismiss: () => dismissSuggestionItem('deposit', s, 'deposit'),
      });
    }

    if (
      suggestions.monthlyRent &&
      typeof suggestions.monthlyRent.value === 'number'
    ) {
      const s = suggestions.monthlyRent;
      items.push({
        id: 'hug-monthly-rent',
        sourceTool: s.sourceTool,
        summaryText: `월세 ${formatCurrencyToKoreanUnits(s.value)}이 있어요.`,
        actionLabel: '월세 적용',
        onApply: () => applySuggestionItem('monthlyRent', s, 'monthly-rent'),
        onDismiss: () =>
          dismissSuggestionItem('monthlyRent', s, 'monthly-rent'),
      });
    }

    if (
      suggestions.balanceDate &&
      typeof suggestions.balanceDate.value === 'string' &&
      contractType === 'new'
    ) {
      const s = suggestions.balanceDate;
      items.push({
        id: 'hug-balance-date',
        sourceTool: s.sourceTool,
        summaryText: `신규 계약 잔금지급일 ${s.value}이 있어요.`,
        actionLabel: '날짜 적용',
        onApply: () => applySuggestionItem('balanceDate', s, 'balance-date'),
        onDismiss: () =>
          dismissSuggestionItem('balanceDate', s, 'balance-date'),
      });
    }

    return items;
  }, [applySuggestionItem, contractType, dismissSuggestionItem, suggestions]);

  const deadline =
    result?.kind === 'evaluated' ? result.applicationDeadline : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="전세보증보험 계산기"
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
            onSubmit={calculate}
            onChange={() => {
              setResult(null);
              setHandoffFailed(false);
              persistFormInputsToDraft();
            }}
          >
            <fieldset
              aria-label="HUG 전세보증 계산 입력"
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
            >
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  주택과 보증금
                </FieldLegend>
                <FieldGroup className="grid gap-4 calculator-fields">
                  <SelectField
                    name="region-sido"
                    label="시·도"
                    placeholder="시·도 선택"
                    value={sido}
                    options={REGIONS.map(region => ({
                      value: region.code,
                      label: region.name,
                    }))}
                    onChange={value => {
                      setSido(value);
                      setDistrict('');
                      handleSelectCommit('sido', value);
                      handleSelectCommit('district', '', 'lease.regionCode');
                    }}
                  />
                  <SelectField
                    name="region-district"
                    label="시·군·구"
                    placeholder="시·군·구 선택"
                    value={district}
                    options={districts.map(option => ({
                      value: option.code,
                      label: option.name,
                    }))}
                    onChange={value => {
                      setDistrict(value);
                      setSuggestions(prev => ({
                        ...prev,
                        regionCode: undefined,
                      }));
                      handleSelectCommit(
                        'district',
                        value,
                        resolveHousingRegion(value)
                          ? 'lease.regionCode'
                          : undefined
                      );
                    }}
                  />
                  <SelectField
                    name="housing-type"
                    label="주택 유형"
                    placeholder="주택 유형 선택"
                    onChange={value => {
                      setHousing(value);
                      handleSelectCommit('housing', value);
                    }}
                    value={housing}
                    options={HOUSING_TYPES.map(([key, label]) => ({
                      value: key,
                      label,
                    }))}
                  />
                  <InputField
                    name="deposit"
                    label="보증금 (원)"
                    min={1}
                    required
                  />
                  <InputField name="monthly-rent" label="월세 (원, 선택)" />
                  <InputField
                    name="senior-lien"
                    label="선순위채권 (원)"
                    required
                    description="등기부 을구의 선순위 채권최고액을 더하세요. 선순위채권이 없으면 0원을 입력하세요."
                  />
                  <SelectField
                    name="valuation-type"
                    label="주택가격 기준"
                    value={valuationType}
                    onChange={value => {
                      setValuationType(value);
                      handleSelectCommit('valuationType', value);
                    }}
                    options={[
                      { value: 'market', label: 'HUG가 인정하는 시세' },
                      {
                        value: 'assessed',
                        label: '시세가 없어 공시가격 사용',
                      },
                    ]}
                  />
                  <InputField
                    name="valuation"
                    label="시세 또는 공시가격 (원)"
                    min={1}
                    required
                  />
                </FieldGroup>
                {housing === 'multi-house' ? (
                  <FieldGroup className="grid gap-4 calculator-fields">
                    <InputField
                      name="priority-tenants"
                      label="다른 세입자의 우선변제 보증금 (원)"
                      description="나보다 우선하는 보증금과 최우선변제금 합계입니다. 없으면 0원을 입력하세요."
                    />
                    <InputField
                      name="additional-tenants"
                      label="80% 심사에 추가되는 보증금 (원)"
                      description="앞의 칸에 넣지 않은 후순위·공실 최우선변제금을 입력하세요. 없으면 0원을 입력하세요."
                    />
                    <label className="flex items-start gap-2 text-sm sm:col-span-2">
                      <input
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                        type="checkbox"
                        name="verified-contracts"
                      />{' '}
                      타 전세계약 체결내역 확인서를 제출할 수 있어요.
                    </label>
                  </FieldGroup>
                ) : null}
              </FieldSet>
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  계약과 신청 날짜
                </FieldLegend>
                <FieldGroup className="grid gap-4 calculator-fields">
                  <SelectField
                    name="contract-type"
                    label="보증 신청 유형"
                    onChange={value => {
                      setContractType(value);
                      handleSelectCommit('contractType', value);
                    }}
                    value={contractType}
                    options={[
                      { value: 'new', label: '신규 보증' },
                      { value: 'renewal-increase', label: '보증금 증액 갱신' },
                      {
                        value: 'renewal-unchanged',
                        label: '보증금이 늘지 않는 갱신',
                      },
                    ]}
                  />
                  <InputField
                    name="application-date"
                    label="신청일 또는 예정일"
                    type="date"
                    required
                  />
                  <InputField
                    name="start-date"
                    label="계약 시작일"
                    type="date"
                    required
                  />
                  <InputField
                    name="end-date"
                    label="계약 종료일"
                    type="date"
                    required
                  />
                  {contractType === 'new' ? (
                    <>
                      <InputField
                        name="balance-date"
                        label="잔금지급일"
                        type="date"
                        required
                      />
                      <InputField
                        name="move-in-date"
                        label="전입신고일"
                        type="date"
                        required
                      />
                      <InputField
                        name="signed-date"
                        label="계약 체결일 (사전심사 확인용)"
                        type="date"
                      />
                    </>
                  ) : null}
                </FieldGroup>
              </FieldSet>
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  보증료 할인
                </FieldLegend>
                <SelectField
                  name="discount"
                  label="사회배려 할인 (선택)"
                  value={discountType}
                  onChange={value => {
                    setDiscountType(value);
                    handleSelectCommit('discountType', value);
                  }}
                  options={[
                    { value: 'none', label: '적용 안 함' },
                    ...HUG_SOCIAL_DISCOUNTS.map(discount => ({
                      value: discount.id,
                      label: `${discount.label} · ${discount.percent}%`,
                    })),
                  ]}
                  description={
                    selectedDiscount && 'condition' in selectedDiscount
                      ? selectedDiscount.condition
                      : undefined
                  }
                />
                <p className="text-sm text-muted-foreground">
                  무주택 개인 임차인이 HUG 요건을 확인한 뒤 해당하는 할인 하나를
                  선택하세요.
                </p>
              </FieldSet>
              <Button type="submit" className="min-h-11 self-stretch">
                보증 조건 확인
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      <HugGuaranteeResultView
        result={result}
        deadlineAction={
          deadline ? (
            <div className="flex flex-col items-start gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => addDeadline(deadline)}
                className="min-h-11 max-w-full whitespace-normal text-start"
              >
                이사 플래너에 신청 기한 추가
              </Button>
              {handoffFailed ? (
                <p role="alert" className="text-sm text-destructive">
                  브라우저 저장소를 쓸 수 없어 일정을 보내지 못했어요.
                </p>
              ) : null}
            </div>
          ) : null
        }
      />
    </div>
  );
}
