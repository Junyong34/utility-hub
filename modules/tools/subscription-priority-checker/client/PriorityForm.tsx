'use client';
import { useState, type FormEvent, type ReactNode } from 'react';
import { listRegionOptions } from '@/modules/housing-region/public';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Card, CardContent } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { WonInput } from '@/shared/ui/won-input';
import {
  Choice,
  DateField,
  FieldSection,
  CalculatorField,
} from '@/shared/ui/calculator-fields';
import { checkPriority, type PriorityReport } from '../domain/calculation';
import { PRIORITY_POLICY } from '../domain/policies';
import { PriorityResults } from '../ui/PriorityResults';

const regions = listRegionOptions();
const accounts = [
  ['combined', '주택청약종합저축'],
  ['savings', '청약저축'],
  ['deposit', '청약예금'],
  ['installment', '청약부금'],
] as const;
const designations = [
  ['ordinary', '일반지역'],
  ['regulated', '투기과열·청약과열'],
  ['shrinking', '위축지역'],
] as const;
const yesNo = [
  ['yes', '예'],
  ['no', '아니요'],
] as const;

function RegionFields({ name, label }: { name: string; label: string }) {
  const [sido, setSido] = useState('');
  const districts = regions.find(r => r.code === sido)?.districts ?? [];
  return (
    <>
      <Choice
        required
        name={name + 'Sido'}
        label={label + ' 시·도'}
        options={regions.map(r => [r.code, r.name])}
        onSelect={setSido}
      />
      <Choice
        required
        key={sido}
        name={name}
        label={label + ' 시·군·구'}
        options={districts.map(r => [r.code, r.name])}
      />
    </>
  );
}

export function PriorityForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [report, setReport] = useState<PriorityReport | null>(null);
  const [account, setAccount] = useState('');
  const [sample, setSample] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '');
    const number = (key: string) =>
      read(key) === '' ? null : Number(read(key));
    const flag = (key: string) =>
      read(key) === '' ? null : read(key) === 'yes';
    const type = accounts.find(([id]) => id === read('account'))?.[0];
    if (!type) return;
    const amount = parseWonAmount(read('amount'));
    setReport(
      checkPriority({
        notice: read('notice'),
        account: type,
        joined: read('joined'),
        payments: number('payments'),
        nextPayment: read('nextPayment') || null,
        deposit: parseWonAmount(read('deposit')),
        address: read('address'),
        district: read('district'),
        designation:
          designations.find(([id]) => id === read('designation'))?.[0] ??
          'auto',
        area: number('area'),
        head: flag('head'),
        homes: number('homes'),
        won: flag('won'),
        installment: amount === null ? null : { amount, month: read('month') },
      })
    );
  }
  return (
    <>
      <Card>
        <CardContent>
          <form
            method="dialog"
            onSubmit={submit}
            onChange={() => setReport(null)}
          >
            <fieldset
              disabled={!hydrated}
              aria-label="1순위 조건 입력"
              className="flex min-w-0 flex-col gap-7"
            >
              <FieldSection
                title="공고일과 청약통장"
                hint="성인 일반분양 기준이에요. 통장을 전환했다면 유형별 인정 가입일을 은행에서 확인하세요."
              >
                <DateField
                  name="notice"
                  label="입주자모집공고일"
                  defaultValue={PRIORITY_POLICY.checkedAt}
                />
                <Choice
                  required
                  name="account"
                  label="통장 종류"
                  options={accounts}
                  onSelect={v => {
                    setAccount(v);
                    setSample(false);
                  }}
                />
                <DateField name="joined" label="통장 가입일" />
                {account !== 'savings' && (
                  <CalculatorField
                    name="deposit"
                    label="민영주택 예치금 잔액 (원)"
                  >
                    <WonInput name="deposit" id="deposit" />
                  </CalculatorField>
                )}
                {account !== 'deposit' && account !== 'installment' && (
                  <>
                    <CalculatorField
                      name="payments"
                      label="국민주택 납입 인정 횟수"
                      hint="은행에서 확인한 공고일 기준 횟수예요."
                    >
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        id="payments"
                        name="payments"
                        aria-describedby="payments-hint"
                      />
                    </CalculatorField>
                    <DateField
                      name="nextPayment"
                      label="다음 납입 인정일 (선택)"
                      required={false}
                      hint="횟수가 부족하면 공고일 이후 첫 인정일을 넣으세요."
                    />
                    <Choice
                      key={account}
                      name="sample"
                      label="한 회차의 인정액도 계산할까요?"
                      options={yesNo}
                      onSelect={v => setSample(v === 'yes')}
                    />
                    {sample && (
                      <>
                        <CalculatorField name="month" label="약정 납입월">
                          <Input
                            type="month"
                            name="month"
                            id="month"
                            required
                          />
                        </CalculatorField>
                        <CalculatorField
                          name="amount"
                          label="해당 회차 납입액 (원)"
                          hint="약정 회차 하나의 금액만 입력하세요."
                        >
                          <WonInput
                            id="amount"
                            name="amount"
                            aria-describedby="amount-hint"
                            min={PRIORITY_POLICY.minPayment}
                            required
                          />
                        </CalculatorField>
                      </>
                    )}
                  </>
                )}
              </FieldSection>
              <FieldSection
                title="주소지와 분양 단지"
                hint="예치금은 공고일에 주민등록이 된 주소지를 기준으로 계산해요."
              >
                <RegionFields name="address" label="신청자 주소지" />
                <RegionFields name="district" label="분양 단지" />
                <CalculatorField name="area" label="전용면적 (㎡)">
                  <Input
                    type="number"
                    id="area"
                    name="area"
                    min="0.0001"
                    step="any"
                    inputMode="decimal"
                    required
                  />
                </CalculatorField>
                <Choice
                  name="designation"
                  label="공고문 지역 구분"
                  options={designations}
                  hint="확인 전에는 단지 위치로 추정해요. 위축지역은 직접 선택하세요."
                />
              </FieldSection>
              <FieldSection title="세대 조건">
                <Choice
                  name="head"
                  label="본인의 세대주 여부"
                  options={yesNo}
                />
                <Choice
                  name="homes"
                  label="세대 주택 수"
                  options={[
                    ['0', '무주택'],
                    ['1', '1주택'],
                    ['2', '2주택 이상'],
                  ]}
                />
                <Choice
                  name="won"
                  label="세대원 중 최근 5년 이내 당첨자 있음"
                  options={yesNo}
                />
              </FieldSection>
              <Button size="lg" type="submit">
                1순위 조건 확인하기
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {report && (
        <section
          ref={node => {
            node?.focus();
          }}
          tabIndex={-1}
          className="scroll-mt-28 space-y-4 outline-none"
          aria-label="1순위 확인 결과"
        >
          <PriorityResults report={report} />
          {children}
        </section>
      )}
    </>
  );
}
