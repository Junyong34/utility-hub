import Link from 'next/link';
import { MORTGAGE_RATES_PATH } from '@/modules/mortgage-rates/public';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { EditableNumberInput } from '@/shared/ui/editable-number-input';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { MissingFieldsHint } from '@/shared/ui/MissingFieldsHint';
import { TermInputField } from '@/shared/ui/TermInputField';
import { Button } from '@/shared/ui/button';
import { QuickActionButton } from '@/shared/ui/QuickActionButton';
import { FormSectionGroup, FormFieldGroup } from '@/shared/ui/FormSectionGroup';
import { Percent, Calendar, ChevronRight } from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { RepaymentMethod } from '../public.ts';
import { getNumberInput } from '../domain/numeric-input.ts';
import { REPAYMENT_METHODS } from './repayment-method-options.ts';

interface LoanInputFormProps {
  principal: string;
  principalDisplay: string;
  annualRate: string;
  termMode?: 'year' | 'month' | null;
  termValue: string;
  /** 연 단위에서 1년이 안 되는 나머지 개월 */
  termExtraMonths: number;
  method: RepaymentMethod;
  canCalculate: boolean;
  onPrincipalChange: (value: string) => void;
  onAnnualRateChange: (value: string) => void;
  onTermModeChange: (value: 'year' | 'month') => void;
  onTermValueChange: (value: string) => void;
  onMethodChange: (value: RepaymentMethod) => void;
  onReset: () => void;
  onCalculate: () => void;
  addToPrincipal: (amount: number) => void;
  addToRate: (amount: number) => void;
  addToTerm: (amount: number) => void;
}

export function LoanInputForm({
  principal,
  principalDisplay,
  annualRate,
  termMode,
  termValue,
  termExtraMonths,
  method,
  canCalculate,
  onPrincipalChange,
  onAnnualRateChange,
  onTermModeChange,
  onTermValueChange,
  onMethodChange,
  onReset,
  onCalculate,
  addToPrincipal,
  addToRate,
  addToTerm,
}: LoanInputFormProps) {
  const missingFields = [
    getNumberInput(principal) > 0 ? null : '대출 원금',
    termMode ? null : '상환 기간 단위(년·월)',
    getNumberInput(termValue) > 0 || termExtraMonths > 0 ? null : '상환 기간',
  ].filter(field => field !== null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>대출 정보 입력</CardTitle>
        <CardDescription>
          대출 조건을 입력하면 상환액을 계산해드립니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 대출 원금 */}
        <FormSectionGroup>
          <FormFieldGroup
            label="대출 원금"
            htmlFor="loan-principal"
            icon={
              <span className="flex w-4 h-4 items-center justify-center text-sm font-bold">
                ₩
              </span>
            }
            description="최대 1조원까지 입력 가능합니다"
          >
            <AmountInputField
              id="loan-principal"
              value={principalDisplay}
              onChange={onPrincipalChange}
              placeholder="대출 원금을 입력하세요"
              unitText="원"
              summaryText={
                principal && getNumberInput(principal) > 0
                  ? formatCurrencyToKoreanUnits(getNumberInput(principal))
                  : undefined
              }
              quickActions={[
                {
                  label: '+100만',
                  amount: 1000000,
                  onSelect: () => addToPrincipal(1000000),
                },
                {
                  label: '+500만',
                  amount: 5000000,
                  onSelect: () => addToPrincipal(5000000),
                },
                {
                  label: '+1000만',
                  amount: 10000000,
                  onSelect: () => addToPrincipal(10000000),
                },
                {
                  label: '+1억',
                  amount: 100000000,
                  onSelect: () => addToPrincipal(100000000),
                },
              ]}
            />
          </FormFieldGroup>
        </FormSectionGroup>

        {/* 연이율 & 상환 기간 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 연이율 */}
          <FormSectionGroup>
            <FormFieldGroup
              label="연 이자율"
              htmlFor="loan-rate"
              icon={<Percent className="w-4 h-4" />}
              description="0% ~ 100% 범위"
            >
              <div className="flex gap-2 items-center">
                <EditableNumberInput
                  id="loan-rate"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={annualRate}
                  onChange={event => onAnnualRateChange(event.target.value)}
                  placeholder="이자율을 입력하세요"
                  step="0.01"
                  className="text-base h-10 max-w-md"
                />
                <span className="text-base font-semibold text-foreground min-w-fit">
                  %
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <QuickActionButton
                  label="+0.01%"
                  onClick={() => addToRate(0.01)}
                />
                <QuickActionButton
                  label="+0.1%"
                  onClick={() => addToRate(0.1)}
                />
                <QuickActionButton label="+1%" onClick={() => addToRate(1)} />
              </div>
              <Link
                href={MORTGAGE_RATES_PATH}
                className="inline-flex min-h-8 items-center gap-1 text-sm font-medium text-primary-text underline underline-offset-4"
              >
                은행별 공시 금리 보기
                <ChevronRight aria-hidden="true" className="size-3.5" />
              </Link>
            </FormFieldGroup>
          </FormSectionGroup>

          {/* 상환 기간 */}
          <FormSectionGroup>
            <FormFieldGroup
              label="상환 기간"
              htmlFor="loan-term"
              icon={<Calendar className="w-4 h-4" />}
              description="년 또는 월 단위로 선택"
            >
              <TermInputField
                id="loan-term"
                name="상환 기간"
                unit={termMode}
                value={termValue}
                extraMonths={termExtraMonths}
                yearSteps={[1, 5, 10]}
                monthSteps={[1, 6, 12]}
                onUnitChange={onTermModeChange}
                onValueChange={onTermValueChange}
                onAdd={addToTerm}
              />
            </FormFieldGroup>
          </FormSectionGroup>
        </div>

        {/* 상환 방법 */}
        <FormSectionGroup className="mt-2">
          <FormFieldGroup
            label="상환 방법"
            description="원리금균등, 원금균등, 만기일시 중 선택"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REPAYMENT_METHODS.map(m => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={method === m.value}
                  onClick={() => onMethodChange(m.value as RepaymentMethod)}
                  className={`relative p-3 rounded-lg border-2 transition-all text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ${
                    method === m.value
                      ? 'border-primary bg-primary/8 shadow-sm shadow-primary/20'
                      : 'border-input bg-background hover:border-primary/30 hover:bg-primary/2'
                  }`}
                >
                  <div className="font-semibold text-sm text-foreground">
                    {m.label}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {m.description}
                  </div>
                  {method === m.value && (
                    <div className="absolute top-3 right-3 w-2.5 h-2.5 bg-primary rounded-full shadow-sm" />
                  )}
                </button>
              ))}
            </div>
          </FormFieldGroup>
        </FormSectionGroup>

        {/* 액션 버튼 */}
        <MissingFieldsHint id="loan-missing" fields={missingFields} />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3 pt-2">
          <Button
            variant="outline"
            onClick={onReset}
            className="h-auto min-h-11 py-2"
          >
            초기화
          </Button>
          <Button
            onClick={onCalculate}
            disabled={!canCalculate}
            aria-describedby={
              missingFields.length > 0 ? 'loan-missing' : undefined
            }
            className="gap-2 h-auto min-h-11 py-2"
          >
            계산하기
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
