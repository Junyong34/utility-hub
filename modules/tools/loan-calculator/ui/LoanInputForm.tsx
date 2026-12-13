import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { EditableNumberInput } from '@/shared/ui/editable-number-input';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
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
            icon={
              <span className="flex w-4 h-4 items-center justify-center text-sm font-bold">
                ₩
              </span>
            }
            description="최대 1조원까지 입력 가능합니다"
          >
            <AmountInputField
              id="loan-principal"
              label=""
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
            </FormFieldGroup>
          </FormSectionGroup>

          {/* 상환 기간 */}
          <FormSectionGroup>
            <FormFieldGroup
              label="상환 기간"
              icon={<Calendar className="w-4 h-4" />}
              description="년 또는 월 단위로 선택"
            >
              <div className="space-y-3">
                <ToggleGroup
                  type="single"
                  value={termMode ?? undefined}
                  onValueChange={value => {
                    if (value) onTermModeChange(value as 'year' | 'month');
                  }}
                  className="justify-start gap-2"
                >
                  <ToggleGroupItem
                    value="year"
                    variant="outline"
                    aria-label="년"
                  >
                    년
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="month"
                    variant="outline"
                    aria-label="월"
                  >
                    월
                  </ToggleGroupItem>
                </ToggleGroup>
                <div className="flex gap-2 items-center">
                  <div className="flex-1">
                    <EditableNumberInput
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={termMode === 'year' ? 50 : 600}
                      value={termValue}
                      onChange={event => onTermValueChange(event.target.value)}
                      placeholder={
                        termMode
                          ? '상환 기간을 입력하세요'
                          : '년/월 단위를 먼저 선택하세요'
                      }
                      disabled={!termMode}
                      className="text-base h-10 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>
                  {termMode ? (
                    <span className="text-base font-semibold text-foreground min-w-fit">
                      {termMode === 'year' ? '년' : '월'}
                    </span>
                  ) : null}
                </div>
                {termMode ? (
                  <>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {termMode === 'year' ? (
                        <>
                          <QuickActionButton
                            label="+1년"
                            onClick={() => addToTerm(1)}
                          />
                          <QuickActionButton
                            label="+5년"
                            onClick={() => addToTerm(5)}
                          />
                          <QuickActionButton
                            label="+10년"
                            onClick={() => addToTerm(10)}
                          />
                        </>
                      ) : (
                        <>
                          <QuickActionButton
                            label="+1개월"
                            onClick={() => addToTerm(1)}
                          />
                          <QuickActionButton
                            label="+6개월"
                            onClick={() => addToTerm(6)}
                          />
                          <QuickActionButton
                            label="+12개월"
                            onClick={() => addToTerm(12)}
                          />
                        </>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground pt-1">
                      {termMode === 'year'
                        ? '⚠️ 월 단위에서 년 변환 시 11개월 이하는 버려집니다'
                        : '💡 년 단위 입력 시 자동으로 월 단위로 변환됩니다'}
                    </div>
                  </>
                ) : null}
              </div>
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
                  onClick={() => onMethodChange(m.value as RepaymentMethod)}
                  className={`relative p-3 rounded-lg border-2 transition-all text-left ${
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
