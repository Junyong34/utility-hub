'use client';

import { Card, CardContent } from '@/shared/ui/card';
import { cn } from '@/shared/ui/class-names';

interface CostSummaryCardsProps {
  housingCashAmount: number;
  extraCostsAmount: number;
  requiredCashAmount: number;
  hasPaidAmount: boolean;
  isPresale: boolean;
}

interface StatItem {
  label: string;
  subLabel: string;
  value: number;
  highlighted?: boolean;
}

export function CostSummaryCards({
  housingCashAmount,
  extraCostsAmount,
  requiredCashAmount,
  hasPaidAmount,
  isPresale,
}: CostSummaryCardsProps) {
  const dealLabel = isPresale ? '분양' : '매매';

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
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                'text-lg font-bold whitespace-nowrap tabular-nums',
                stat.highlighted
                  ? 'text-primary-deep dark:text-primary'
                  : 'text-foreground'
              )}
            >
              {stat.value.toLocaleString('ko-KR')}
              <span className="ml-0.5 text-sm font-semibold">원</span>
            </p>
            <p className="text-xs leading-snug text-muted-foreground">
              {stat.subLabel}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
