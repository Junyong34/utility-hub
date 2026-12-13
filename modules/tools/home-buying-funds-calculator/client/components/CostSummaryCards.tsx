'use client';

import { Card, CardContent } from '@/shared/ui/card';
import { cn } from '@/shared/ui/class-names';

interface CostSummaryCardsProps {
  housingCashAmount: number;
  extraCostsAmount: number;
  requiredCashAmount: number;
  totalPrice?: number;
  hasPaidAmount: boolean;
  isPresale: boolean;
}

interface StatItem {
  label: string;
  subLabel: string;
  value: number;
  highlighted?: boolean;
  percentLine?: string;
  interpretation?: string;
}

export function CostSummaryCards({
  housingCashAmount,
  extraCostsAmount,
  requiredCashAmount,
  totalPrice = 0,
  hasPaidAmount,
  isPresale,
}: CostSummaryCardsProps) {
  const dealLabel = isPresale ? '분양' : '매매';
  const extraCostsPercent =
    totalPrice > 0 ? ((extraCostsAmount / totalPrice) * 100).toFixed(1) : null;

  const stats: StatItem[] = [
    {
      label: hasPaidAmount ? `남은 ${dealLabel} 대금` : `${dealLabel} 현금`,
      subLabel: hasPaidAmount
        ? '대출·기납부 제외 잔액'
        : `${isPresale ? '총 분양가' : '매매가'}에서 대출 제외`,
      value: Math.max(0, housingCashAmount),
    },
    {
      label: '세금·부대비용',
      subLabel: isPresale
        ? '취득세·등기·실비용 (복비 0원)'
        : '취득세·중개·등기·실비용',
      value: Math.max(0, extraCostsAmount),
      ...(extraCostsPercent !== null
        ? {
            percentLine: `${isPresale ? '총 분양가' : '매매가'}의 약 ${extraCostsPercent}%`,
            interpretation:
              '1주택이면 대체로 2% 안팎, 다주택 중과면 크게 올라요.',
          }
        : {}),
    },
    {
      label: hasPaidAmount ? '앞으로 필요 현금' : '총 필요 현금',
      subLabel: hasPaidAmount
        ? '기납부 제외 준비할 현금 합계'
        : '대출 제외 준비할 현금 합계',
      value: Math.max(0, requiredCashAmount),
      highlighted: true,
    },
  ];

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3">
      {stats.map(stat => (
        <Card
          key={stat.label}
          className={cn(
            'shadow-subtle',
            stat.highlighted
              ? 'border-beige-deep bg-cream-soft/75 dark:border-hairline dark:bg-cream/30'
              : 'border-hairline-soft bg-card'
          )}
        >
          <CardContent className="space-y-1.5 px-4 py-4">
            <p className="text-xs font-semibold text-muted-foreground">
              {stat.label}
            </p>
            <p
              className={cn(
                'text-lg font-bold wrap-anywhere tabular-nums',
                stat.highlighted
                  ? 'text-primary-deep dark:text-primary'
                  : 'text-foreground'
              )}
            >
              {stat.value.toLocaleString('ko-KR')}
              <span className="ms-0.5 text-sm font-semibold">원</span>
            </p>
            {stat.percentLine ? (
              <p
                data-testid="extra-costs-ratio"
                className="text-xs font-semibold text-primary-deep tabular-nums dark:text-primary"
              >
                {stat.percentLine}
              </p>
            ) : null}
            <p className="text-xs leading-snug text-muted-foreground">
              {stat.subLabel}
            </p>
            {stat.interpretation ? (
              <p className="text-[11px] leading-snug text-muted-foreground">
                {stat.interpretation}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
