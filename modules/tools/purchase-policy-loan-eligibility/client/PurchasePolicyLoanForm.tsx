'use client';

import { useRef, useState, type FormEvent } from 'react';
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
  evaluatePurchasePolicyLoans,
  type PurchaseEligibilityReport,
} from '../domain/calculation';
import { PURCHASE_POLICY } from '../domain/policies';
import {
  PurchasePolicyLoanResults,
  type PurchaseRelatedTool,
} from '../ui/PurchasePolicyLoanResults';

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
}: FormFieldProps & { options: readonly Choice[] }) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <select
        id={name}
        name={name}
        aria-describedby={hint ? `${name}-hint` : undefined}
        className="min-h-11 min-w-0 rounded-md border border-input bg-canvas px-3 text-base focus-visible:ring-2 focus-visible:ring-ring/50 md:text-sm"
      >
        <option value="">선택 안 함</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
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

export function PurchasePolicyLoanForm({
  relatedTools,
}: {
  relatedTools: readonly PurchaseRelatedTool[];
}) {
  const hydrated = useHydrated();
  const [report, setReport] = useState<PurchaseEligibilityReport | null>(null);
  const resultsRef = useRef<HTMLElement>(null);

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

  return (
    <div className="flex flex-col gap-8">
      <Card>
        <CardContent>
          <form
            method="dialog"
            onSubmit={submit}
            onChange={() => setReport(null)}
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
                  defaultValue={PURCHASE_POLICY.checkedAt}
                />
              </Field>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  신청인과 가구
                </FieldLegend>
                <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <NumberField name="applicant-age" label="신청인 만 나이" />
                  <ChoiceField
                    name="head-type"
                    label="신청인 세대주 유형"
                    options={headOptions}
                    hint="미혼이며 직계존속·미성년 형제자매와 합가한 지 6개월 미만이면 단독세대주 제한이 적용될 수 있어요."
                  />
                  <ChoiceField
                    name="marital-status"
                    label="혼인 상태"
                    options={maritalOptions}
                  />
                  <NumberField name="children" label="미성년 자녀 수" />
                  <ChoiceField
                    name="first-home"
                    label="생애최초 주택구입"
                    options={yesNoOptions}
                  />
                  <ChoiceField
                    name="newborn"
                    label="출산·입양 조건"
                    options={newbornOptions}
                    hint="접수일 기준 2년 이내 출산·입양에 해당하면 선택하세요. 입양아는 접수일에 만 2세 미만이어야 해요."
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  소득과 주택 보유
                </FieldLegend>
                <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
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
                <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <ChoiceField
                    name="property-location"
                    label="소재지 구분"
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
              <Button
                type="submit"
                className="min-h-11 self-stretch sm:self-start"
              >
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
