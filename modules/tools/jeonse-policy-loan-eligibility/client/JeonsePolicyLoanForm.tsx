'use client';

import { useRef, useState, type FormEvent } from 'react';
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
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
  evaluateJeonsePolicyLoans,
  type JeonseEligibilityReport,
} from '../domain/calculation';
import { JEONSE_POLICY } from '../domain/policies';
import {
  JeonsePolicyLoanResults,
  type JeonseRelatedTool,
} from '../ui/JeonsePolicyLoanResults';

const regions = listRegionOptions();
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
  onChange,
}: FieldProps & {
  options: readonly (readonly [string, string])[];
  onChange?: (value: string) => void;
}) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <select
        id={name}
        name={name}
        aria-describedby={hint ? `${name}-hint` : undefined}
        className="min-h-11 min-w-0 rounded-md border border-input bg-canvas px-3 text-base focus-visible:ring-2 focus-visible:ring-ring/50 md:text-sm"
        onChange={onChange ? event => onChange(event.target.value) : undefined}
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

export function JeonsePolicyLoanForm({
  relatedTools,
}: {
  relatedTools: readonly JeonseRelatedTool[];
}) {
  const hydrated = useHydrated();
  const [report, setReport] = useState<JeonseEligibilityReport | null>(null);
  const [sido, setSido] = useState('');
  const [leaseKind, setLeaseKind] = useState('');
  const resultsRef = useRef<HTMLElement>(null);
  const districts =
    regions.find(region => region.code === sido)?.districts ?? [];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const district = readText(form, 'district');
    const region = district === null ? null : resolveHousingRegion(district);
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
                  defaultValue={JEONSE_POLICY.checkedAt}
                />
              </Field>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  신청인과 가구
                </FieldLegend>
                <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <InputField name="age" label="신청인 만 나이" />
                  <SelectField
                    name="head"
                    label="신청인 세대주 유형"
                    options={choices.head}
                    hint="세대주로 인정되는 배우자와 세대 분가·합가 예정 여부는 기금 안내를 확인하세요."
                  />
                  <SelectField
                    name="marital"
                    label="혼인 상태"
                    options={choices.marital}
                  />
                  <InputField name="children" label="미성년 자녀 수" />
                  <SelectField
                    name="recent-child"
                    label="접수일 기준 2년 내 출산·입양"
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
                <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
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
                    options={choices.loan}
                    hint="성년 세대원의 기금대출, 신청인과 배우자의 전세대출·주택담보대출을 확인하세요."
                  />
                </FieldGroup>
                <details className="rounded-md border border-hairline-soft p-3">
                  <summary className="cursor-pointer text-sm font-medium">
                    신혼·맞벌이·이주지원 소득 특례
                  </summary>
                  <FieldGroup className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
                    <InputField
                      name="applicant-income"
                      label="신청인 연소득 (원)"
                      kind="won"
                    />
                    <SelectField
                      name="applicant-is-tenant"
                      label="신청인이 계약서상 임차인"
                      options={choices.confirm}
                    />
                    <SelectField
                      name="relocation"
                      label="이주지원 소득 특례"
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
                <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <SelectField
                    name="sido"
                    label="임차 주택 시·도"
                    options={regions.map(item => [item.code, item.name])}
                    onChange={setSido}
                  />
                  <SelectField
                    key={sido}
                    name="district"
                    label="임차 주택 시·군·구"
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
                    options={choices.confirm}
                    hint="수도권이거나 주거용 오피스텔이면 ‘해당 없음’을 선택하세요."
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend className="text-base font-semibold">
                  임대차계약과 날짜
                </FieldLegend>
                <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <SelectField
                    name="lease-kind"
                    label="계약 유형"
                    options={choices.lease}
                    onChange={setLeaseKind}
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
                    options={choices.confirm}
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
        aria-labelledby="jeonse-policy-loan-results"
        tabIndex={-1}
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
