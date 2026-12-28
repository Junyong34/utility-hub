import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { splitMonths } from '@/shared/domain/duration';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { MonthlyScheduleItem, RepaymentMethod } from '../public.ts';
import { getNumberInput } from '../domain/numeric-input.ts';
import { currencyFormatter } from './display-formatting.ts';
import { REPAYMENT_METHODS } from './repayment-method-options.ts';

interface LoanResultCardProps {
  result: {
    months: number;
    monthlyPayment: number;
    totalInterest: number;
    totalPayment: number;
    schedule?: MonthlyScheduleItem[];
  };
  principal: string;
  annualRate: string;
  method: RepaymentMethod;
  action?: ReactNode;
}

const PAYMENT_LABELS: Record<RepaymentMethod, string> = {
  'equal-payment': '매월 상환금액',
  'equal-principal': '첫 달 상환금액',
  'lump-sum': '매월 이자',
};

export function LoanResultCard({
  result,
  principal,
  annualRate,
  method,
  action,
}: LoanResultCardProps) {
  const { years, months } = splitMonths(result.months);
  const paymentLabel = PAYMENT_LABELS[method];
  const lastPayment = result.schedule?.at(-1)?.monthlyPayment;
  const repaymentMethodLabel = REPAYMENT_METHODS.find(
    repaymentMethod => repaymentMethod.value === method
  )?.label;

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/12 via-primary/8 to-transparent shadow-lg shadow-primary/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">📊 계산 결과</CardTitle>
          {action}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm leading-relaxed">
            <span className="font-medium">
              {formatCurrencyToKoreanUnits(getNumberInput(principal))}
            </span>
            을 {years > 0 && <span className="font-medium">{years}년 </span>}
            {months > 0 && <span className="font-medium">{months}개월 </span>}
            동안
            <br />
            <span className="font-medium">{annualRate}%</span>{' '}
            <span className="font-medium text-primary-text">
              {repaymentMethodLabel}
            </span>
            으로 대출 받았을 때
          </p>
          <p className="text-base font-medium text-foreground">
            {method === 'equal-payment'
              ? '매월 '
              : method === 'equal-principal'
                ? '첫 달에 '
                : '매월 이자로 '}
            <span className="text-primary-text">
              {formatCurrencyToKoreanUnits(result.monthlyPayment)}
            </span>
            을 갚아야 합니다.
          </p>
        </div>

        <div className="border-t border-dashed"></div>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">대출원금</span>
            <span className="font-medium">
              {currencyFormatter.format(getNumberInput(principal))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">총대출이자</span>
            <span className="font-medium">
              {currencyFormatter.format(result.totalInterest)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">총상환금액</span>
            <span className="font-medium">
              {currencyFormatter.format(result.totalPayment)}
            </span>
          </div>
        </div>

        <div className="border-t border-dashed"></div>

        <div className="text-center space-y-2 py-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {paymentLabel}
          </p>
          <p className="text-4xl font-bold text-primary-text">
            {currencyFormatter.format(result.monthlyPayment)}
          </p>
          <p className="text-sm text-muted-foreground">
            {formatCurrencyToKoreanUnits(result.monthlyPayment)}
          </p>
          {method !== 'equal-payment' && lastPayment !== undefined ? (
            <p className="text-sm break-keep text-foreground">
              {method === 'equal-principal'
                ? `매달 조금씩 줄어 마지막 달에는 ${formatCurrencyToKoreanUnits(lastPayment)}을 갚아요.`
                : `만기에는 원금을 더해 ${formatCurrencyToKoreanUnits(lastPayment)}을 갚아요.`}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
