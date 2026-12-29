import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import type { CostBreakdownItem } from '../../public';
import { STAGE_LABELS } from '../constants';

interface SpendingFlowChartProps {
  breakdown: CostBreakdownItem[];
  totalPaidAmount?: number;
  hasPaidDownPayment?: boolean;
}

const STAGE_ORDER = [
  'contract',
  'loan',
  'balance',
  'registration',
  'move',
] as const;

export function SpendingFlowChart({
  breakdown,
  totalPaidAmount = 0,
  hasPaidDownPayment = false,
}: SpendingFlowChartProps) {
  // 단계별로 그룹화 및 금액 합산
  const stageGroups = breakdown.reduce(
    (acc, item) => {
      if (!acc[item.stage]) {
        acc[item.stage] = {
          stage: item.stage,
          label: STAGE_LABELS[item.stage as keyof typeof STAGE_LABELS],
          amount: 0,
          items: [],
        };
      }
      acc[item.stage].amount += item.amount;
      acc[item.stage].items.push(item);
      return acc;
    },
    {} as Record<
      string,
      {
        stage: string;
        label: string;
        amount: number;
        items: CostBreakdownItem[];
      }
    >
  );

  const flowItems = STAGE_ORDER.map(stage => stageGroups[stage]).filter(
    Boolean
  );

  // 이미 납부한 금액을 전체 합계에서 제외
  const totalAmount = breakdown.reduce((sum, item) => sum + item.amount, 0);
  const displayTotalAmount = Math.max(0, totalAmount - totalPaidAmount);

  return (
    <Card className="border-hairline-soft shadow-subtle">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">지출 순서 흐름도</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="relative">
          {flowItems.map((item, index) => {
            const isLast = index === flowItems.length - 1;
            const sharePercent =
              totalAmount > 0
                ? Math.round((item.amount / totalAmount) * 100)
                : 0;

            return (
              <div key={item.stage} className="flex gap-3.5">
                {/* 좌측: 번호 원형 + 연결선 */}
                <div className="flex shrink-0 flex-col items-center">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-beige-deep bg-cream text-xs font-bold text-ink tabular-nums dark:border-hairline dark:bg-cream/50 dark:text-foreground">
                    {index + 1}
                  </div>
                  {!isLast ? (
                    <div className="mt-1 min-h-[2.5rem] w-px flex-1 bg-hairline" />
                  ) : null}
                </div>

                {/* 우측: 단계 콘텐츠 */}
                <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-5'}`}>
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-sm font-bold text-foreground">
                        {item.label}
                      </h3>
                      {sharePercent > 0 ? (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {sharePercent}%
                        </span>
                      ) : null}
                    </div>
                    <span className="min-w-0 text-end text-sm font-bold wrap-anywhere text-foreground tabular-nums">
                      {item.amount.toLocaleString('ko-KR')}원
                    </span>
                  </div>

                  {/* 항목 목록 */}
                  {item.items.length > 0 ? (
                    <div className="space-y-1.5 rounded-lg border border-hairline-soft bg-surface/65 px-3.5 py-2.5">
                      {item.items.map(subItem => (
                        <div
                          key={subItem.id}
                          className="flex items-baseline justify-between gap-2 text-xs"
                        >
                          <span className="text-muted-foreground">
                            {subItem.label}
                            {subItem.id === 'down-payment' &&
                              hasPaidDownPayment &&
                              ' (기납부 반영)'}
                            {subItem.confidence === 'review' &&
                              ' (조건 확인 필요)'}
                          </span>
                          <span className="min-w-0 text-end font-semibold wrap-anywhere text-foreground tabular-nums">
                            {subItem.amount.toLocaleString('ko-KR')}원
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* 총계 */}
        <div className="mt-5 rounded-lg border border-beige-deep/80 bg-cream-soft/75 px-4 py-3.5 dark:border-hairline dark:bg-cream/25">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-foreground">전체 합계</span>
            <span className="text-2xl font-bold wrap-anywhere text-primary-text tabular-nums">
              {displayTotalAmount.toLocaleString('ko-KR')}
              <span className="ml-0.5 text-base font-semibold">원</span>
            </span>
          </div>
          {totalPaidAmount > 0 ? (
            <p className="mt-1.5 text-right text-xs text-muted-foreground">
              이미 납부한 금액({totalPaidAmount.toLocaleString('ko-KR')}원) 제외
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
