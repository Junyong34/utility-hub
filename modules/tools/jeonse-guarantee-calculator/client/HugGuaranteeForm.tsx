'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import { writeHandoff } from '@/shared/client/session-handoff';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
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
import { WonInput } from '@/shared/ui/won-input';
import {
  evaluateHugGuarantee,
  HUG_SOCIAL_DISCOUNTS,
  type HugContract,
  type HugGuaranteeResult,
  type HugHousingType,
} from '../public.ts';
import { HugGuaranteeResultView } from '../ui.ts';

const REGIONS = listRegionOptions();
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
  defaultValue?: string;
  value?: string;
  description?: string;
}

function SelectField({
  name,
  label,
  options,
  placeholder,
  onChange,
  defaultValue,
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
        defaultValue={defaultValue}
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
        <WonInput {...inputProps} min={min} max={999_999_999_999} />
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

export function HugGuaranteeForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [sido, setSido] = useState('');
  const [district, setDistrict] = useState('');
  const [housing, setHousing] = useState('');
  const [contractType, setContractType] = useState('new');
  const [discountType, setDiscountType] = useState('none');
  const [result, setResult] = useState<HugGuaranteeResult | null>(null);
  const [handoffFailed, setHandoffFailed] = useState(false);
  const districts =
    REGIONS.find(region => region.code === sido)?.districts ?? [];
  const selectedDiscount = HUG_SOCIAL_DISCOUNTS.find(
    discount => discount.id === discountType
  );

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

  const deadline =
    result?.kind === 'evaluated' ? result.applicationDeadline : null;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent>
          <form
            method="dialog"
            onSubmit={calculate}
            onChange={() => {
              setResult(null);
              setHandoffFailed(false);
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
                    onChange={setDistrict}
                  />
                  <SelectField
                    name="housing-type"
                    label="주택 유형"
                    placeholder="주택 유형 선택"
                    onChange={setHousing}
                    defaultValue=""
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
                    defaultValue="market"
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
                    onChange={setContractType}
                    defaultValue="new"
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
                  onChange={setDiscountType}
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
