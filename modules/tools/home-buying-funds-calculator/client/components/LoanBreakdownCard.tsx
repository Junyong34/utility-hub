'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import type { PaidAmountsSummary, PurchasePriceSummary } from '../../public';

interface LoanBreakdownCardProps {
  priceSummary: PurchasePriceSummary;
  loanAmount: number;
  hasDefenseFund: boolean;
  defenseFundAmount: number;
  /** 실제 받는 대출금이 취득가액을 넘어 계산에서 뺀 금액 */
  loanExcessAmount: number;
  housingCash: number;
  totalTaxes: number;
  totalPracticalCosts: number;
  totalOtherCosts: number;
  /** 상단 결과 카드와 같은 값 */
  requiredCash: number;
  paidSummary: PaidAmountsSummary;
}

function formatWon(value: number) {
  return `${value.toLocaleString('ko-KR')}원`;
}

export function LoanBreakdownCard({
  priceSummary,
  loanAmount,
  hasDefenseFund,
  defenseFundAmount,
  loanExcessAmount,
  housingCash,
  totalTaxes,
  totalPracticalCosts,
  totalOtherCosts,
  requiredCash,
  paidSummary,
}: LoanBreakdownCardProps) {
  const [isOpen, setIsOpen] = useState(true);

  const actualLoanAmount = hasDefenseFund
    ? Math.max(0, loanAmount - defenseFundAmount)
    : loanAmount;
  const totalExtraCosts = totalTaxes + totalPracticalCosts + totalOtherCosts;
  const appliedLoanAmount = actualLoanAmount - loanExcessAmount;
  const totalFunding = appliedLoanAmount + housingCash + totalExtraCosts;

  const dealLabel = priceSummary.isPresale ? '분양' : '매매';

  const paidBreakdownRows = [
    paidSummary.paidDownPayment > 0
      ? { label: '계약금', amount: paidSummary.paidDownPayment }
      : null,
    paidSummary.paidOptionAmount > 0
      ? { label: '옵션', amount: paidSummary.paidOptionAmount }
      : null,
    ...paidSummary.paidInterimPayments.map((amount, index) =>
      amount > 0 ? { label: `중도금 ${index + 1}차`, amount } : null
    ),
  ].filter((row): row is { label: string; amount: number } => row !== null);

  const segments = [
    {
      id: 'loan',
      label: '대출금',
      amount: appliedLoanAmount,
      barClass: 'bg-charcoal dark:bg-stone',
      dotClass: 'bg-charcoal dark:bg-stone',
    },
    {
      id: 'housing-cash',
      label: `${dealLabel} 현금`,
      amount: housingCash,
      barClass: 'bg-primary',
      dotClass: 'bg-primary',
    },
    {
      id: 'extra-costs',
      label: '세금·부대비용',
      amount: totalExtraCosts,
      barClass: 'bg-sunshine-500',
      dotClass: 'bg-sunshine-500',
    },
  ].map(segment => ({
    ...segment,
    ratio:
      totalFunding > 0 ? Math.round((segment.amount / totalFunding) * 100) : 0,
    widthPercent: totalFunding > 0 ? (segment.amount / totalFunding) * 100 : 0,
  }));

  return (
    <Card className="border-hairline-soft shadow-subtle">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle role="heading" aria-level={2} className="text-base">
              자금 구성 한눈에 보기
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {priceSummary.isPresale ? '분양 대금' : '매매 대금'}, 대출,
              세금·부대비용을 그룹별로 나누어 정리했습니다.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(!isOpen)}
            className="h-8 shrink-0 px-2.5 text-xs font-medium text-muted-foreground"
            type="button"
          >
            {isOpen ? '접기' : '펼치기'}
          </Button>
        </div>
      </CardHeader>

      {isOpen ? (
        <CardContent className="space-y-5 pt-0">
          {/* 전체 매수 자금 비중 시각화 */}
          <div className="space-y-3 rounded-lg border border-hairline-soft bg-surface/60 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                전체 매수 자금 비중
              </span>
              <span className="text-sm font-bold wrap-anywhere text-foreground tabular-nums">
                총 {formatWon(totalFunding)}
              </span>
            </div>

            {/* 비례 스택 막대 */}
            <div
              aria-hidden="true"
              className="flex h-3 w-full overflow-hidden rounded-full bg-hairline-soft"
            >
              {segments.map(segment =>
                segment.widthPercent > 0 ? (
                  <div
                    key={segment.id}
                    className={`h-full first:rounded-l-full last:rounded-r-full ${segment.barClass}`}
                    style={{ width: `${segment.widthPercent}%` }}
                  />
                ) : null
              )}
            </div>

            {/* 그룹별 범례 + 비중 + 금액 */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {segments.map(segment => (
                <div
                  key={segment.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-hairline-soft bg-card px-3 py-2 sm:flex-col sm:items-start sm:gap-1"
                >
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 rounded-[3px] ${segment.dotClass}`}
                    />
                    <span>{segment.label}</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {segment.ratio}%
                    </span>
                  </div>
                  <span className="text-sm font-bold wrap-anywhere text-foreground tabular-nums">
                    {formatWon(segment.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 그룹 1 & 그룹 2: 데스크톱 2열, 모바일 1열 */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* 그룹 1: 매매가/분양가와 대출 */}
            <div className="flex flex-col justify-between space-y-3 rounded-lg border border-hairline-soft bg-card p-4">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-muted-foreground">
                  01 ·{' '}
                  {priceSummary.isPresale ? '분양가와 대출' : '매매가와 대출'}
                </p>

                {priceSummary.isPresale ? (
                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">
                        주택가격 (분양가)
                      </span>
                      <span className="wrap-anywhere text-foreground tabular-nums">
                        {formatWon(priceSummary.basePrice)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">
                        + 발코니 확장비
                      </span>
                      <span className="wrap-anywhere text-foreground tabular-nums">
                        {formatWon(priceSummary.balconyExtensionFee)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">+ 옵션비용</span>
                      <span className="wrap-anywhere text-foreground tabular-nums">
                        {formatWon(priceSummary.optionFee)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 border-t border-hairline-soft pt-1.5 font-bold text-foreground">
                      <span>총 분양가</span>
                      <span className="wrap-anywhere tabular-nums">
                        {formatWon(priceSummary.totalPrice)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-baseline justify-between gap-2 text-sm font-bold text-foreground">
                    <span>매매가</span>
                    <span className="wrap-anywhere tabular-nums">
                      {formatWon(priceSummary.totalPrice)}
                    </span>
                  </div>
                )}

                <div className="h-px bg-hairline-soft" />

                <div className="space-y-1.5 text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-muted-foreground">
                      − 대출금{hasDefenseFund ? ' (요청액)' : ''}
                    </span>
                    <span className="wrap-anywhere text-muted-foreground tabular-nums">
                      {formatWon(loanAmount)}
                    </span>
                  </div>

                  {hasDefenseFund ? (
                    <>
                      <div className="flex items-baseline justify-between gap-2 pl-3 text-xs">
                        <span className="text-destructive">
                          + 방공제 차감분
                        </span>
                        <span className="wrap-anywhere text-destructive tabular-nums">
                          {formatWon(defenseFundAmount)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="text-muted-foreground">
                          실제 대출 수령액
                        </span>
                        <span className="font-semibold wrap-anywhere text-foreground tabular-nums">
                          {formatWon(actualLoanAmount)}
                        </span>
                      </div>
                    </>
                  ) : null}

                  {loanExcessAmount > 0 ? (
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-destructive">
                        {priceSummary.isPresale ? '총 분양가' : '매매가'} 초과분
                        제외
                      </span>
                      <span className="wrap-anywhere text-destructive tabular-nums">
                        {formatWon(loanExcessAmount)}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="border-t border-hairline-soft pt-2.5">
                <div className="flex items-baseline justify-between gap-2 text-sm font-bold">
                  <span className="text-foreground">
                    = {dealLabel} 현금 (대출 제외)
                  </span>
                  <span className="wrap-anywhere text-primary-deep tabular-nums dark:text-primary">
                    {formatWon(housingCash)}
                  </span>
                </div>
              </div>
            </div>

            {/* 그룹 2: 세금 및 부대비용 */}
            <div className="flex flex-col justify-between space-y-3 rounded-lg border border-hairline-soft bg-card p-4">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-muted-foreground">
                  02 · 세금 및 부대비용
                </p>

                <div className="space-y-1.5 text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-muted-foreground">
                      세금·등기 (취득세·채권·인지세)
                    </span>
                    <span className="wrap-anywhere text-foreground tabular-nums">
                      {formatWon(totalTaxes)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-muted-foreground">
                      {priceSummary.isPresale
                        ? '법무·이사·실비용'
                        : '중개·법무·실비용'}
                    </span>
                    <span className="wrap-anywhere text-foreground tabular-nums">
                      {formatWon(totalPracticalCosts)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-muted-foreground">예비비·기타</span>
                    <span className="wrap-anywhere text-foreground tabular-nums">
                      {formatWon(totalOtherCosts)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-hairline-soft pt-2.5">
                <div className="flex items-baseline justify-between gap-2 text-sm font-bold">
                  <span className="text-foreground">= 부대비용 합계</span>
                  <span className="wrap-anywhere text-foreground tabular-nums">
                    {formatWon(totalExtraCosts)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 그룹 3: 최종 준비할 현금 합계 */}
          <div className="space-y-2.5 rounded-lg border border-beige-deep/80 bg-cream-soft/75 p-4 dark:border-hairline dark:bg-cream/25">
            <p className="text-xs font-semibold text-muted-foreground">
              03 · 준비할 현금 합계
            </p>

            <div className="space-y-1.5 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-muted-foreground">
                  {dealLabel} 현금 (대출 제외)
                </span>
                <span className="wrap-anywhere text-foreground tabular-nums">
                  {formatWon(housingCash)}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-muted-foreground">+ 세금·부대비용</span>
                <span className="wrap-anywhere text-foreground tabular-nums">
                  {formatWon(totalExtraCosts)}
                </span>
              </div>

              {paidSummary.hasAnyPaidAmount ? (
                <div className="space-y-1 border-t border-beige-deep/50 pt-2 dark:border-hairline">
                  <div className="flex items-baseline justify-between gap-2 font-semibold">
                    <span className="text-foreground">− 이미 납부한 금액</span>
                    <span className="wrap-anywhere text-foreground tabular-nums">
                      −{formatWon(paidSummary.totalPaidAmount)}
                    </span>
                  </div>
                  {paidBreakdownRows.map(row => (
                    <div
                      key={row.label}
                      className="flex items-baseline justify-between gap-2 pl-3 text-xs text-muted-foreground"
                    >
                      <span>{row.label}</span>
                      <span className="wrap-anywhere tabular-nums">
                        {formatWon(row.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="border-t border-beige-deep/70 pt-2.5 dark:border-hairline">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-foreground">
                  ={' '}
                  {paidSummary.hasAnyPaidAmount
                    ? '앞으로 필요한 현금'
                    : '총 필요 현금'}
                </span>
                <span className="text-lg font-bold wrap-anywhere text-primary-deep tabular-nums dark:text-primary">
                  {formatWon(requiredCash)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      ) : null}
    </Card>
  );
}
