'use client';

import { Card, CardContent } from '@/shared/ui/card';
import { cn } from '@/shared/ui/class-names';

interface FinalCashHeroCardProps {
  requiredCash: number;
  currentCash: number;
  totalPaidAmount: number;
}

function formatWon(value: number) {
  return `${Math.max(0, value).toLocaleString('ko-KR')}원`;
}

export function FinalCashHeroCard({
  requiredCash,
  currentCash,
  totalPaidAmount,
}: FinalCashHeroCardProps) {
  const hasPaidAmount = totalPaidAmount > 0;
  const cashGap = currentCash - requiredCash;
  const isSufficient = cashGap >= 0;
  const isExact = cashGap === 0;
  const progressPercent =
    requiredCash > 0
      ? Math.min(100, Math.round((currentCash / requiredCash) * 100))
      : 100;

  const title = isExact
    ? '필요 현금 충족'
    : isSufficient
      ? '남는 현금'
      : '부족한 현금';

  const statusLabel = isExact
    ? '금액 일치'
    : isSufficient
      ? '자금 충분'
      : '자금 부족';

  const headlineAmount = Math.abs(cashGap);

  const requiredLabel = hasPaidAmount ? '앞으로 필요한 현금' : '필요한 현금';
  const currentLabel = hasPaidAmount ? '현재 남은 현금' : '현재 보유 현금';

  return (
    <Card
      className={cn(
        'border bg-card shadow-subtle transition-colors duration-150',
        isSufficient ? 'border-hairline' : 'border-destructive/40'
      )}
    >
      <CardContent className="space-y-5 p-5 sm:p-6">
        {/* 제목 + 상태 배지 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-muted-foreground">
              {title}
            </p>
            {hasPaidAmount ? (
              <p className="text-xs text-muted-foreground">
                이미 납부한 금액 {formatWon(totalPaidAmount)} 제외 기준
              </p>
            ) : null}
          </div>

          <span
            className={cn(
              'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors duration-150',
              isExact
                ? 'border-hairline bg-surface text-foreground'
                : isSufficient
                  ? 'border-schedule-cleaning/30 bg-schedule-cleaning/10 text-schedule-cleaning'
                  : 'border-destructive/30 bg-destructive/10 text-destructive'
            )}
          >
            {statusLabel}
          </span>
        </div>

        {/* 핵심 강조 금액 (즉시 표시) */}
        <div className="space-y-1.5">
          <p
            className={cn(
              'text-3xl font-bold tracking-tight whitespace-nowrap tabular-nums transition-colors duration-150 sm:text-4xl',
              isExact
                ? 'text-foreground'
                : isSufficient
                  ? 'text-schedule-cleaning'
                  : 'text-destructive'
            )}
          >
            {headlineAmount.toLocaleString('ko-KR')}
            <span className="ml-1 text-xl font-semibold sm:text-2xl">원</span>
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {isExact
              ? '보유 현금과 예상 필요 현금이 정확히 일치합니다.'
              : isSufficient
                ? '예상 비용을 모두 치른 뒤 남는 여유 금액입니다.'
                : '추가 현금 마련이나 대출 한도 조정이 필요합니다.'}
          </p>
        </div>

        {/* 필요 현금 vs 보유 현금 대조 표 */}
        <dl className="grid grid-cols-1 divide-y divide-hairline-soft rounded-lg border border-hairline-soft bg-surface/75 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="space-y-1 px-4 py-3">
            <dt className="text-xs font-medium text-muted-foreground">
              {requiredLabel}
            </dt>
            <dd className="text-lg font-bold whitespace-nowrap text-foreground tabular-nums">
              {formatWon(requiredCash)}
            </dd>
          </div>
          <div className="space-y-1 px-4 py-3">
            <dt className="text-xs font-medium text-muted-foreground">
              {currentLabel}
            </dt>
            <dd className="text-lg font-bold whitespace-nowrap text-foreground tabular-nums">
              {formatWon(currentCash)}
            </dd>
          </div>
        </dl>

        {/* 현금 충족률 막대 (즉시 반영, 색 전환만 150ms) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">현금 충족률</span>
            <span className="font-semibold text-foreground tabular-nums">
              {progressPercent}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="현금 충족률"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-hairline-soft"
          >
            <div
              className={cn(
                'h-full rounded-full transition-colors duration-150',
                isSufficient ? 'bg-schedule-cleaning' : 'bg-destructive'
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
