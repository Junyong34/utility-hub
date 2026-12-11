'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import { writeHandoff } from '@/shared/client/session-handoff';
import { useHydrated } from '@/shared/client/use-hydrated';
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
  children: ReactNode;
  onChange?: (value: string) => void;
  defaultValue?: string;
  value?: string;
  description?: string;
}

function SelectField({
  name,
  label,
  children,
  onChange,
  defaultValue,
  value,
  description,
}: SelectFieldProps) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <select
        id={name}
        name={name}
        required
        onChange={event => onChange?.(event.currentTarget.value)}
        defaultValue={defaultValue}
        value={value}
        aria-describedby={description ? `${name}-description` : undefined}
        className="min-h-11 min-w-0 rounded-md border border-input bg-canvas px-3 text-base focus-visible:ring-2 focus-visible:ring-ring/50 md:text-sm"
      >
        {children}
      </select>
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
  type?: 'number' | 'date';
  min?: number;
  description?: string;
  required?: boolean;
}

function InputField({
  name,
  label,
  type = 'number',
  min = 0,
  description,
  required,
}: InputFieldProps) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Input
        name={name}
        id={name}
        type={type}
        required={required}
        min={type === 'number' ? min : undefined}
        max={type === 'number' ? 999_999_999_999 : undefined}
        inputMode={type === 'number' ? 'numeric' : undefined}
        aria-describedby={description ? `${name}-description` : undefined}
      />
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

function optionalNumber(data: FormData, name: string): number | null {
  const value = fieldText(data, name);
  return value === '' ? null : Number(value);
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
          amount: Number(data.get('valuation')),
        },
        deposit: Number(data.get('deposit')),
        monthlyRent: Number(data.get('monthly-rent')),
        seniorLien: Number(data.get('senior-lien')),
        priorityTenantDeposits: optionalNumber(data, 'priority-tenants'),
        additionalTenantDeposits: optionalNumber(data, 'additional-tenants'),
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
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    name="region-sido"
                    label="시·도"
                    value={sido}
                    onChange={value => {
                      setSido(value);
                      setDistrict('');
                    }}
                  >
                    <option value="">시·도 선택</option>
                    {REGIONS.map(region => (
                      <option key={region.code} value={region.code}>
                        {region.name}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    name="region-district"
                    label="시·군·구"
                    value={district}
                    onChange={setDistrict}
                  >
                    <option value="">시·군·구 선택</option>
                    {districts.map(option => (
                      <option key={option.code} value={option.code}>
                        {option.name}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    name="housing-type"
                    label="주택 유형"
                    onChange={setHousing}
                    defaultValue=""
                  >
                    <option value="">주택 유형 선택</option>
                    {HOUSING_TYPES.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </SelectField>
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
                  >
                    <option value="market">HUG가 인정하는 시세</option>
                    <option value="assessed">시세가 없어 공시가격 사용</option>
                  </SelectField>
                  <InputField
                    name="valuation"
                    label="시세 또는 공시가격 (원)"
                    min={1}
                    required
                  />
                </FieldGroup>
                {housing === 'multi-house' ? (
                  <FieldGroup className="grid gap-4 sm:grid-cols-2">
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
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    name="contract-type"
                    label="보증 신청 유형"
                    onChange={setContractType}
                    defaultValue="new"
                  >
                    <option value="new">신규 보증</option>
                    <option value="renewal-increase">보증금 증액 갱신</option>
                    <option value="renewal-unchanged">
                      보증금이 늘지 않는 갱신
                    </option>
                  </SelectField>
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
                  description={
                    selectedDiscount && 'condition' in selectedDiscount
                      ? selectedDiscount.condition
                      : undefined
                  }
                >
                  <option value="none">적용 안 함</option>
                  {HUG_SOCIAL_DISCOUNTS.map(discount => (
                    <option key={discount.id} value={discount.id}>
                      {discount.label} · {discount.percent}%
                    </option>
                  ))}
                </SelectField>
                <p className="text-sm text-muted-foreground">
                  무주택 개인 임차인이 HUG 요건을 확인한 뒤 해당하는 할인 하나를
                  선택하세요.
                </p>
              </FieldSet>
              <Button
                type="submit"
                className="min-h-11 self-stretch sm:self-start"
              >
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
