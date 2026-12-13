'use client';

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from 'react';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import {
  CalculatorField,
  FieldSection,
  DateField,
  Choice,
  WonField,
} from '@/shared/ui/calculator-fields';
import { Input } from '@/shared/ui/input';
import {
  calculateHoldingTax,
  HOLDING_TAX_POLICY,
  type HoldingTaxResult,
} from '../public.ts';

const options = [
  ['yes', '예'],
  ['no', '아니요'],
] as const;

export function HoldingTaxForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [result, setResult] = useState<HoldingTaxResult | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const output = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result) {
      output.current?.focus({ preventScroll: true });
      output.current?.scrollIntoView({ block: 'start' });
    }
  }, [result]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '');
    const choice = (name: string) =>
      value(name) === 'yes' ? true : value(name) === 'no' ? false : null;
    setResult(
      calculateHoldingTax({
        assessmentDate:
          value('year') + HOLDING_TAX_POLICY.assessmentDate.slice(4),
        contractDate: value('contractDate') || undefined,
        closingDate: value('closingDate') || undefined,
        registrationDate: value('registrationDate') || undefined,
        property: showDetails
          ? {
              price: parseWonAmount(value('price')) ?? NaN,
              homes: Number(value('homes')),
              resident: choice('resident'),
              residenceMonths: Number(value('months')),
              age: Number(value('age')),
              share: Number(value('share')),
              regulated: choice('regulated'),
              priorTax:
                value('priorTax') === ''
                  ? undefined
                  : (parseWonAmount(value('priorTax')) ?? NaN),
            }
          : undefined,
      })
    );
  }
  return (
    <div className="grid min-w-0 gap-5">
      <Card className="min-w-0">
        <CardContent>
          <form
            method="dialog"
            autoComplete="off"
            onSubmit={submit}
            onChange={() => setResult(null)}
          >
            <fieldset
              disabled={!hydrated}
              aria-label="보유세 자료 입력"
              className="flex min-w-0 flex-col gap-6"
            >
              <p className="text-sm text-muted-foreground">
                2027년 주택분 납기와 납세자만 안내합니다. 세액은 계산하지
                않습니다. 법령 확인일은 {HOLDING_TAX_POLICY.checkedAt}입니다.
              </p>
              <FieldSection
                title="매매 일정"
                hint="일반 매매에만 해당합니다. 매매가 없으면 연도만 입력하세요."
              >
                <CalculatorField label="과세 연도" name="year">
                  <Input
                    type="number"
                    id="year"
                    name="year"
                    defaultValue={HOLDING_TAX_POLICY.assessmentDate.slice(0, 4)}
                    required
                    min={1000}
                    max={9999}
                  />
                </CalculatorField>
                <DateField
                  label="매매계약일"
                  name="contractDate"
                  required={false}
                />
                <DateField
                  label="잔금일"
                  name="closingDate"
                  required={false}
                  hint="실제로 잔금을 지급한 날입니다."
                />
                <DateField
                  label="소유권 이전 등기일"
                  name="registrationDate"
                  required={false}
                  hint="잔금보다 먼저 등기했다면 꼭 입력하세요. 비워 두면 선등기가 없다고 봅니다."
                />
              </FieldSection>
              <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={showDetails}
                  onChange={event => setShowDetails(event.target.checked)}
                  className="size-5"
                />
                주택 자료도 확인 (선택)
              </label>
              {showDetails && (
                <FieldSection
                  title="6월 1일 기준 자료"
                  hint="입력 형식과 나이·거주 기간을 확인합니다. 이 자료는 납세자나 납기 판정에 쓰지 않습니다."
                >
                  <WonField label="공시가격 (원)" name="price" min={1} />
                  <CalculatorField label="주택 수" name="homes">
                    <Input
                      type="number"
                      id="homes"
                      name="homes"
                      min={1}
                      required
                    />
                  </CalculatorField>
                  <Choice
                    label="실거주 여부"
                    name="resident"
                    options={options}
                    required
                  />
                  <CalculatorField
                    label="거주 기간 (개월)"
                    name="months"
                    hint="거주한 적이 없으면 0을 입력하세요."
                  >
                    <Input
                      type="number"
                      id="months"
                      name="months"
                      aria-describedby="months-hint"
                      min={0}
                      required
                    />
                  </CalculatorField>
                  <CalculatorField label="만 나이" name="age">
                    <Input type="number" id="age" name="age" min={0} required />
                  </CalculatorField>
                  <CalculatorField label="소유 지분 (%)" name="share">
                    <Input
                      type="number"
                      id="share"
                      name="share"
                      step="any"
                      min={0}
                      max={100}
                      required
                    />
                  </CalculatorField>
                  <Choice
                    label="조정대상지역 여부"
                    name="regulated"
                    options={options}
                    required
                  />
                  <WonField
                    label="전년도 세액 (원)"
                    name="priorTax"
                    required={false}
                    hint="선택 항목입니다. 모르면 비워 두세요."
                  />
                </FieldSection>
              )}
              <Button type="submit" className="min-h-11 sm:self-start">
                과세 기준과 납기 확인
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      <div
        ref={output}
        tabIndex={-1}
        role="region"
        aria-label="보유세 확인 결과"
        className="min-w-0 scroll-mt-24 rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
      >
        {result &&
          (result.kind === 'schedule' ? (
            <section
              aria-labelledby="holding-result"
              className="grid min-w-0 gap-3 rounded-xl border bg-surface p-4 text-sm"
            >
              <h2 id="holding-result" className="text-lg font-semibold">
                {result.assessmentDate} 과세기준일
              </h2>
              <p>
                {result.payer === 'unknown'
                  ? '재산세 납세자는 확인이 필요합니다. 6월 1일 당시 실제 소유자를 확인하세요.'
                  : result.payer === 'buyer'
                    ? '재산세 납세자 예상은 매수인입니다.'
                    : '재산세 납세자 예상은 매도인입니다.'}
              </p>
              <ul className="grid gap-1 tabular-nums">
                <li>주택분 재산세 7월분 기한 {result.deadlines[0]}</li>
                <li>주택분 재산세 9월분 기한 {result.deadlines[1]}</li>
                <li>종합부동산세 기한 {result.deadlines[2]}</li>
              </ul>
              <p>
                7월 말이 토요일이라 다음 월요일까지 낼 수 있습니다. 7월에
                한꺼번에 부과된 경우 9월분은 없습니다. 종합부동산세는 과세
                대상인 경우에만 냅니다. 실제 기한은 고지서를 확인하세요.
              </p>
              <h3 className="font-semibold">
                2027년 보유세는 아직 계산할 수 없습니다.
              </h3>
              {result.reasons.map(reason => (
                <p key={reason}>{reason}</p>
              ))}
              {children}
            </section>
          ) : (
            <p role="alert">{result.reason}</p>
          ))}
      </div>
    </div>
  );
}
