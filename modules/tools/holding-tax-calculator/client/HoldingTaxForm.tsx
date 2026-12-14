'use client';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { FormSelect } from '@/shared/ui/select';
import { Card, CardContent } from '@/shared/ui/card';
import {
  CalculatorField,
  Choice,
  DateField,
  FieldSection,
  WonField,
} from '@/shared/ui/calculator-fields';
import { Input } from '@/shared/ui/input';
import { calculateHoldingTax, type HoldingTaxResult } from '../public';
import { HoldingTaxResults } from '../ui/HoldingTaxResults';

function PropertyFields({
  index,
  multiple,
}: {
  index: number;
  multiple: boolean;
}) {
  const prefix = 'unit-' + index + '-';
  return (
    <FieldSection title={multiple ? '주택 ' + (index + 1) : '주택 정보'}>
      <WonField
        name={prefix + 'price'}
        label="공시가격 (원)"
        min={1}
        hint="2026년 공동주택가격 또는 개별주택가격을 입력하세요."
      />
      <Choice
        name={prefix + 'urban'}
        label="도시지역분 적용"
        required
        options={[
          ['yes', '적용'],
          ['no', '미적용'],
        ]}
        hint="재산세 고지서에서 도시지역분 부과 여부를 확인하세요."
      />
      <WonField
        name={prefix + 'previous'}
        label="2025년 공시가격 (원, 선택)"
        min={1}
        required={false}
        hint="비워 두면 이 주택의 과세표준 상한을 적용하지 않아요."
      />
    </FieldSection>
  );
}

export function HoldingTaxForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [year, setYear] = useState('2026');
  const [owner, setOwner] = useState('');
  const [household, setHousehold] = useState('');
  const [count, setCount] = useState(1);
  const [report, setReport] = useState<HoldingTaxResult | null>(null);
  const calculate = year === '2026';
  const single = household === 'single';
  const blocked = calculate && owner === 'other';
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked || (calculate && (!owner || !household))) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '');
    const won = (key: string) =>
      read(key) === '' ? undefined : (parseWonAmount(read(key)) ?? NaN);
    const units = Array.from({ length: count }, (_, index) => {
      const prefix = 'unit-' + index + '-';
      const urban = read(prefix + 'urban');
      return {
        price: won(prefix + 'price') ?? NaN,
        share: 100,
        urban: urban === '' ? null : urban === 'yes',
        previousPrice: won(prefix + 'previous'),
      };
    });
    setReport(
      calculateHoldingTax({
        assessmentDate: year + '-06-01',
        contractDate: read('contract') || undefined,
        closingDate: read('closing') || undefined,
        registrationDate: read('registration') || undefined,
        property: calculate
          ? {
              units,
              singleHousehold: single,
              age: single ? Number(read('age')) : 0,
              holdingYears: single ? Number(read('years')) : 0,
              priorTax: won('priorTax'),
            }
          : undefined,
      })
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Card>
        <CardContent>
          <form
            autoComplete="off"
            method="dialog"
            onChange={() => setReport(null)}
            onSubmit={submit}
          >
            <fieldset
              disabled={!hydrated}
              aria-label="보유세 입력"
              className="flex min-w-0 flex-col gap-8"
            >
              <FieldSection
                title="과세 기준"
                hint="매년 6월 1일 기준이에요. 2027년은 납세자와 납기만 확인할 수 있어요."
              >
                <CalculatorField name="year" label="과세 연도">
                  <FormSelect
                    id="year"
                    name="year"
                    value={year}
                    options={[
                      { value: '2026', label: '2026년 · 예상 세액' },
                      { value: '2027', label: '2027년 · 납기만 확인' },
                    ]}
                    onValueChange={nextYear => {
                      setYear(nextYear);
                      setOwner('');
                      setHousehold('');
                      setCount(1);
                    }}
                    triggerClassName="text-base md:text-sm"
                  />
                </CalculatorField>
                {calculate && (
                  <Choice
                    required
                    name="owner"
                    label="소유 형태"
                    options={[
                      ['sole', '개인 단독명의'],
                      ['other', '공동명의·법인·특례'],
                    ]}
                    onSelect={v => {
                      setOwner(v);
                      if (v === 'other') {
                        setHousehold('');
                        setCount(1);
                      }
                    }}
                    hint="합산배제·감면 및 특례 주택은 별도 확인이 필요해요."
                  />
                )}
                {calculate && !blocked && (
                  <Choice
                    required
                    name="household"
                    label="세대 구분"
                    options={[
                      ['single', '1세대 1주택'],
                      ['general', '그 외 일반 과세'],
                    ]}
                    onSelect={v => {
                      setHousehold(v);
                      setCount(1);
                    }}
                    hint="세대 전체에 주택이 한 채이고 본인이 단독 소유하면 1세대 1주택을 선택하세요."
                  />
                )}
              </FieldSection>
              {blocked ? (
                <p role="status" className="rounded-lg bg-muted p-4">
                  공동명의·법인·특례 주택은 지분과 공제 요건이 달라 이
                  계산기에서 지원하지 않아요.
                </p>
              ) : (
                <>
                  {calculate && (
                    <>
                      {single && (
                        <FieldSection
                          title="1주택 공제"
                          hint="6월 1일 기준 나이와 실제 보유한 기간을 입력하세요."
                        >
                          <CalculatorField name="age" label="만 나이">
                            <Input
                              id="age"
                              name="age"
                              type="number"
                              inputMode="numeric"
                              required
                              min={0}
                            />
                          </CalculatorField>
                          <CalculatorField name="years" label="보유 기간 (년)">
                            <Input
                              id="years"
                              name="years"
                              type="number"
                              inputMode="numeric"
                              required
                              min={0}
                            />
                          </CalculatorField>
                        </FieldSection>
                      )}
                      {Array.from({ length: count }, (_, index) => (
                        <PropertyFields
                          key={index}
                          index={index}
                          multiple={household === 'general'}
                        />
                      ))}
                      {household === 'general' && (
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            본인이 소유한 주택만 한 채씩 추가하세요. 세대원의
                            주택은 합산하지 않아요.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setCount(count + 1);
                                setReport(null);
                              }}
                            >
                              주택 추가
                            </Button>
                            {count > 1 && (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setCount(count - 1);
                                  setReport(null);
                                }}
                              >
                                마지막 주택 삭제
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                      <WonField
                        name="priorTax"
                        label="전년도 총세액 상당액 (원, 선택)"
                        required={false}
                        hint="올해 보유한 주택 기준으로 계산한 전년도 재산세와 종부세 상당액의 합계예요. 작년에 실제 낸 금액과 다를 수 있어요. 모르면 비워 두세요."
                      />
                    </>
                  )}
                  <details
                    key={year}
                    open={!calculate}
                    className="rounded-lg bg-surface p-4"
                  >
                    <summary className="cursor-pointer font-semibold">
                      매매 일정으로 납세자 확인 {calculate ? '(선택)' : ''}
                    </summary>
                    <div className="mt-4 grid min-w-0 gap-4 calculator-fields">
                      <DateField
                        label="매매계약일"
                        name="contract"
                        required={false}
                      />
                      <DateField
                        label="잔금일"
                        name="closing"
                        required={false}
                      />
                      <DateField
                        label="소유권 이전 등기일"
                        name="registration"
                        required={false}
                        hint="잔금을 내기 전에 등기했다면 입력하세요."
                      />
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">
                      매매일은 납세자 확인에만 사용해요. 6월 1일에 소유한 주택만
                      위의 계산에 포함하세요.
                    </p>
                  </details>
                  <Button type="submit" size="lg">
                    {calculate ? '보유세 계산하기' : '과세 기준과 납기 확인'}
                  </Button>
                </>
              )}
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {report && (
        <section
          tabIndex={-1}
          ref={node => {
            node?.focus();
          }}
          aria-label="보유세 확인 결과"
          className="min-w-0 space-y-5 rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
        >
          <HoldingTaxResults report={report} />
          {children}
        </section>
      )}
    </div>
  );
}
