'use client';

import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import type { Confidence, CostBreakdownItem } from '../../public';
import { CATEGORY_LABELS, STAGE_LABELS } from '../../ui';
import { NationalHousingBondInfoDialog } from './NationalHousingBondInfoDialog';

interface CostBreakdownTableProps {
  breakdown: CostBreakdownItem[];
  totalPaidAmount?: number;
  hasPaidDownPayment?: boolean;
  bondPurchaseAmount?: number;
  bondDiscountRatePercent?: number;
  manualNationalHousingBond?: number;
  onManualBondLossChange?: (value: number | undefined) => void;
}

const STAGE_ORDER = [
  'contract',
  'loan',
  'balance',
  'registration',
  'move',
] as const;

const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: '정확',
  medium: '추정',
  low: '참고',
  review: '확인 필요',
};

function ConfidenceTag({ confidence }: { confidence: Confidence }) {
  return (
    <span
      className={cn(
        'text-xs',
        confidence === 'review'
          ? 'font-semibold text-destructive'
          : 'text-muted-foreground'
      )}
    >
      {CONFIDENCE_LABELS[confidence]}
    </span>
  );
}

export function CostBreakdownTable({
  breakdown,
  totalPaidAmount = 0,
  hasPaidDownPayment = false,
  bondPurchaseAmount = 0,
  bondDiscountRatePercent = 14,
  manualNationalHousingBond,
  onManualBondLossChange,
}: CostBreakdownTableProps) {
  const groupedByStage = breakdown.reduce(
    (acc, item) => {
      if (!acc[item.stage]) acc[item.stage] = [];
      acc[item.stage].push(item);
      return acc;
    },
    {} as Record<string, CostBreakdownItem[]>
  );

  // 이미 납부한 금액을 총 비용에서 제외
  const totalAmount = breakdown.reduce((sum, item) => sum + item.amount, 0);
  const displayTotalAmount = Math.max(0, totalAmount - totalPaidAmount);

  const shouldShowNationalHousingBondInfo = (item: CostBreakdownItem) =>
    item.id === 'national-housing-bond';

  return (
    <Card className="border-hairline-soft shadow-subtle">
      <CardHeader className="pb-3">
        <CardTitle role="heading" aria-level={2} className="text-base">
          단계별 필요한 지출
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-6">
          {STAGE_ORDER.filter(stage => groupedByStage[stage]).map(
            (stage, stageIndex) => {
              const items = groupedByStage[stage];
              const stageTotal = items.reduce((s, i) => s + i.amount, 0);

              return (
                <div key={stage} className="space-y-2">
                  {/* 단계 헤더 */}
                  <div className="flex items-baseline justify-between gap-2 border-b border-hairline-soft pb-1.5">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-primary-text tabular-nums">
                        {String(stageIndex + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-sm font-bold text-foreground">
                        {STAGE_LABELS[stage as keyof typeof STAGE_LABELS]}
                      </h3>
                    </div>
                    <span className="text-sm font-bold wrap-anywhere text-foreground tabular-nums">
                      {stageTotal.toLocaleString('ko-KR')}원
                    </span>
                  </div>

                  {/* 항목 목록 */}
                  <ul className="divide-y divide-hairline-soft rounded-lg border border-hairline-soft bg-card">
                    {items.map(item => (
                      <li
                        key={item.id}
                        className="flex flex-col gap-1 px-3.5 py-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-medium text-foreground">
                                {item.label}
                              </span>
                              {item.id === 'down-payment' &&
                              hasPaidDownPayment ? (
                                <span className="rounded bg-surface px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                                  기납부 반영
                                </span>
                              ) : null}
                              {shouldShowNationalHousingBondInfo(item) ? (
                                <NationalHousingBondInfoDialog />
                              ) : null}
                              {item.calculationMode === 'manual' ? (
                                <span className="rounded border border-hairline-soft bg-surface px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                                  직접입력
                                </span>
                              ) : null}
                            </div>
                            {item.note ? (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {item.note}
                              </p>
                            ) : null}
                            {item.formula ? (
                              <p className="mt-0.5 text-caption text-muted-foreground">
                                {item.formula}
                              </p>
                            ) : null}
                            {shouldShowNationalHousingBondInfo(item) ? (
                              <div className="mt-2 space-y-1.5 rounded-md border border-hairline-soft bg-surface/65 px-3 py-2 text-xs">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="text-muted-foreground">
                                    채권 매입액
                                  </span>
                                  <span className="font-semibold text-foreground tabular-nums">
                                    {bondPurchaseAmount.toLocaleString('ko-KR')}
                                    원
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-muted-foreground">
                                    예상 할인 손실
                                  </span>
                                  {onManualBondLossChange ? (
                                    <div className="flex items-center gap-1.5">
                                      <Input
                                        type="text"
                                        inputMode="numeric"
                                        aria-label="상세표 국민주택채권 예상 할인 손실"
                                        value={item.amount.toLocaleString(
                                          'ko-KR'
                                        )}
                                        onChange={e => {
                                          const numericValue =
                                            e.target.value.replace(
                                              /[^\d]/g,
                                              ''
                                            );
                                          onManualBondLossChange(
                                            numericValue === ''
                                              ? undefined
                                              : parseInt(numericValue, 10)
                                          );
                                        }}
                                        className="h-7 w-28 bg-card px-2 text-right text-xs tabular-nums"
                                      />
                                      <span className="font-medium text-foreground">
                                        원
                                      </span>
                                      {manualNationalHousingBond !==
                                      undefined ? (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="xs"
                                          onClick={() =>
                                            onManualBondLossChange(undefined)
                                          }
                                          className="h-7 px-1.5 text-xs text-primary-text"
                                        >
                                          자동({bondDiscountRatePercent}%)
                                        </Button>
                                      ) : null}
                                    </div>
                                  ) : (
                                    <span className="font-semibold text-foreground tabular-nums">
                                      {item.amount.toLocaleString('ko-KR')}원
                                    </span>
                                  )}
                                </div>
                                <p className="text-caption text-muted-foreground">
                                  할인율은 매일 바뀌므로 그날 은행·법무사에
                                  확인하세요.
                                </p>
                              </div>
                            ) : null}
                          </div>
                          <p className="shrink-0 text-sm font-bold wrap-anywhere text-foreground tabular-nums">
                            {item.amount.toLocaleString('ko-KR')}원
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span>
                            {
                              CATEGORY_LABELS[
                                item.category as keyof typeof CATEGORY_LABELS
                              ]
                            }
                          </span>
                          <span aria-hidden="true">·</span>
                          <ConfidenceTag confidence={item.confidence} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            }
          )}
        </div>

        {/* 총계 */}
        <div className="mt-6 rounded-lg border border-beige-deep/80 bg-cream-soft/75 px-4 py-3.5 dark:border-hairline dark:bg-cream/25">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-foreground">총 비용</span>
            <span className="text-2xl font-bold wrap-anywhere text-primary-text tabular-nums">
              {displayTotalAmount.toLocaleString('ko-KR')}
              <span className="ms-0.5 text-base font-semibold">원</span>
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
