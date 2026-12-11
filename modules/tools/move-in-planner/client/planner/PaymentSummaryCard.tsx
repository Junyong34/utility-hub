'use client';

import Link from 'next/link';
import { PrinterIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import {
  calculatePaymentShares,
  type BalanceSummary,
  type PaymentSummary,
} from '../../public';
import { formatWon, formatWonShort } from '../../ui/planner/format';
import { PLANNER_BASE_PATH } from '../../ui/planner/navigation';
import { ProgressBar } from '../../ui/planner/ProgressBar';
import { PAYMENT_SERIES_COLOR } from '../../ui/planner/series-colors';

/** 납부 내역 요약: 합계 · 대출금/내 돈 비율 · 상환 확인 진행률 */
export function PaymentSummaryCard({
  summary,
  balance,
}: {
  summary: PaymentSummary;
  balance: BalanceSummary;
}) {
  const shares = calculatePaymentShares(summary);
  const cashNeeded = Math.max(balance.cashNeeded, 0);
  const sources = [
    {
      id: 'loan',
      label: '대출금에서',
      amount: summary.loanAmount,
      percent: shares.loanPercent,
      color: PAYMENT_SERIES_COLOR.loan,
    },
    {
      id: 'self',
      label: '내 돈으로',
      amount: summary.selfAmount,
      percent: shares.selfPercent,
      color: PAYMENT_SERIES_COLOR.cash,
    },
  ];

  return (
    <section
      aria-labelledby="payment-summary-title"
      className="overflow-hidden rounded-xl border border-hairline bg-card"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 bg-cream-soft px-4 py-4 sm:px-5">
        <div>
          <h2
            id="payment-summary-title"
            className="text-sm font-medium text-muted-foreground"
          >
            납부 합계
          </h2>
          <p
            className="mt-1 text-3xl font-bold whitespace-nowrap tabular-nums"
            data-testid="payment-total"
          >
            {formatWon(summary.totalAmount)}
          </p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {formatWonShort(summary.totalAmount)}
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="bg-card">
          <Link href={`${PLANNER_BASE_PATH}/print`}>
            <PrinterIcon aria-hidden="true" />
            확인표 인쇄
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-5 px-4 py-4 sm:px-5">
        <div>
          <div
            aria-hidden="true"
            className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-surface"
          >
            {sources
              .filter(source => source.amount > 0)
              .map(source => (
                <div
                  key={source.id}
                  style={{
                    flex: `${source.amount} 0 0%`,
                    background: source.color,
                  }}
                />
              ))}
          </div>
          <dl className="mt-3 flex flex-col gap-2 text-sm">
            {sources.map(source => (
              <div
                key={source.id}
                className="flex items-baseline justify-between gap-3"
              >
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-sm"
                    style={{ background: source.color }}
                  />
                  {source.label}
                  <span className="tabular-nums">{source.percent}%</span>
                </dt>
                <dd
                  className="text-base font-semibold whitespace-nowrap tabular-nums"
                  data-testid={`payment-${source.id}`}
                >
                  {formatWon(source.amount)}
                </dd>
              </div>
            ))}
          </dl>
          {balance.hasInput && cashNeeded !== summary.selfAmount ? (
            <p className="mt-2 text-xs text-muted-foreground">
              잔금 계산의 필요 현금(③−④)은{' '}
              <span className="whitespace-nowrap tabular-nums">
                {formatWon(cashNeeded)}
              </span>
              으로, 내 돈으로 낼 금액과 달라요.
            </p>
          ) : null}
        </div>

        <div className="border-t border-hairline-soft pt-4">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-muted-foreground">상환 확인</span>
            <span className="font-semibold tabular-nums">
              {summary.confirmedCount} / {summary.totalCount}건
            </span>
          </div>
          <ProgressBar
            percent={shares.confirmedPercent}
            label="상환 확인 진행률"
            className="mt-2"
          />
        </div>
      </div>
    </section>
  );
}
