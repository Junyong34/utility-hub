'use client';

import { useState, type FormEvent } from 'react';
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
import { WonInput } from '@/shared/ui/won-input';
import {
  calculateRentTaxCredit,
  RENT_TAX_CREDIT_POLICY,
  type RentTaxCreditResult,
  type RentTaxHousehold,
  type RentTaxIncome,
} from '../public.ts';
import { RentTaxCreditResultView } from '../ui.ts';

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
  defaultValue?: string;
  onChange?: (value: string) => void;
}

function ChoiceField({
  name,
  label,
  options,
  description,
  defaultValue = '',
  onChange,
}: ChoiceFieldProps) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        onChange={event => onChange?.(event.currentTarget.value)}
        aria-describedby={description ? `${name}-description` : undefined}
        className="min-h-11 min-w-0 rounded-md border border-input bg-canvas px-3 text-base focus-visible:ring-2 focus-visible:ring-ring/50 md:text-sm"
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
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
const POLICY_YEAR = String(RENT_TAX_CREDIT_POLICY.year);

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

interface RentTaxCreditFormProps {
  relatedTools: readonly { href: string; label: string }[];
}

export function RentTaxCreditForm({ relatedTools }: RentTaxCreditFormProps) {
  const hydrated = useHydrated();
  const [year, setYear] = useState(POLICY_YEAR);
  const [incomeType, setIncomeType] = useState('');
  const [householdType, setHouseholdType] = useState('');
  const [result, setResult] = useState<RentTaxCreditResult | null>(null);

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

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent>
          {/* 자바스크립트가 실행되기 전에도 입력값을 서버로 제출하지 않는다. */}
          <form
            method="dialog"
            onSubmit={calculate}
            onChange={() => setResult(null)}
          >
            <fieldset
              aria-label="월세 세액공제 계산 입력"
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
            >
              <ChoiceField
                name="payment-year"
                label="월세를 낸 연도"
                defaultValue={POLICY_YEAR}
                onChange={setYear}
                options={[
                  [POLICY_YEAR, `${POLICY_YEAR}년`],
                  ['2027', '2027년'],
                  ['other', '그 밖의 연도'],
                ]}
              />
              {year !== POLICY_YEAR ? (
                <p role="status" className="rounded-md bg-surface p-4 text-sm">
                  아직 지원하지 않는 기간입니다. 2026년에 낸 월세만 계산할 수
                  있어요.
                </p>
              ) : null}
              <fieldset
                disabled={year !== POLICY_YEAR}
                className={
                  year === POLICY_YEAR
                    ? 'flex min-w-0 flex-col gap-6'
                    : 'hidden'
                }
              >
                <FieldSet>
                  <FieldLegend className="text-base font-semibold">
                    소득과 월세
                  </FieldLegend>
                  <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
                    <NumericField
                      name="gross-salary"
                      label="총급여 (원)"
                      won
                      description="비과세 급여를 제외한 연간 총급여를 입력하세요."
                    />
                    <ChoiceField
                      name="income-type"
                      label="합산할 다른 종합소득"
                      onChange={setIncomeType}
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
                      onChange={setHouseholdType}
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
                    <div className="grid min-w-0 gap-4 sm:grid-cols-2">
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
                      options={CONFIRMATION_OPTIONS}
                      description="수도권 밖 비도시 읍·면 주택이거나, 기본공제 대상 자녀·손자녀가 3명 이상이면 ‘예’를 선택하세요."
                    />
                    <ChoiceField
                      name="address-match"
                      label="주민등록과 임대차계약서 주소가 같나요?"
                      options={CONFIRMATION_OPTIONS}
                    />
                    <ChoiceField
                      name="eligible-name"
                      label="본인 또는 기본공제 대상자가 계약했나요?"
                      options={CONFIRMATION_OPTIONS}
                    />
                  </FieldGroup>
                </FieldSet>
                <Button
                  type="submit"
                  className="min-h-11 self-stretch sm:self-start"
                >
                  예상 공제액 계산
                </Button>
              </fieldset>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {year === POLICY_YEAR ? (
        <RentTaxCreditResultView result={result} relatedTools={relatedTools} />
      ) : null}
    </div>
  );
}
