'use client';

import { Card, CardContent } from '@/shared/ui/card';
import { cn } from '@/shared/ui/class-names';
import type { CashJudgement } from '../../public';

interface FinalCashHeroCardProps {
  judgement: CashJudgement;
  requiredCash: number;
  currentCash: number;
  totalPaidAmount: number;
  priceLabel: string;
}

type Tone = 'neutral' | 'positive' | 'negative';

interface HeroContent {
  tone: Tone;
  title: string;
  statusLabel: string;
  /** 숫자면 금액으로, 문자열이면 안내 문장으로 크게 보여 준다. */
  headline: number | string;
  description: string;
}

const BADGE_CLASS: Record<Tone, string> = {
  neutral: 'border-hairline bg-surface text-foreground',
  positive:
    'border-schedule-cleaning/30 bg-schedule-cleaning/10 text-schedule-cleaning',
  negative: 'border-destructive/30 bg-destructive/10 text-destructive',
};

const HEADLINE_CLASS: Record<Tone, string> = {
  neutral: 'text-foreground',
  positive: 'text-schedule-cleaning',
  negative: 'text-destructive',
};

function formatWon(value: number) {
  return `${Math.max(0, value).toLocaleString('ko-KR')}원`;
}

function getHeroContent(
  judgement: CashJudgement,
  requiredCash: number,
  requiredLabel: string,
  priceLabel: string
): HeroContent {
  switch (judgement.status) {
    case 'awaiting-price':
      return {
        tone: 'neutral',
        title: requiredLabel,
        statusLabel: '입력 전',
        headline: `${priceLabel}를 입력해 주세요`,
        description: `${priceLabel}와 대출금을 넣으면 세금·부대비용까지 더한 필요한 현금을 계산합니다.`,
      };
    case 'loan-exceeds-price':
      return {
        tone: 'negative',
        title: '입력 조건 확인',
        statusLabel: '판정 보류',
        headline: `대출금이 ${priceLabel}보다 많아요`,
        description: `아래 금액은 대출금을 ${priceLabel}만큼만 반영했습니다. 대출금을 고치면 부족·여유를 알려 드려요.`,
      };
    case 'awaiting-cash':
      return {
        tone: 'neutral',
        title: requiredLabel,
        statusLabel: '보유 현금 입력 전',
        headline: requiredCash,
        description: '보유 현금을 입력하면 부족한지, 남는지 알려 드려요.',
      };
    case 'exact':
      return {
        tone: 'neutral',
        title: '필요 현금 충족',
        statusLabel: '금액 일치',
        headline: 0,
        description: '보유 현금과 예상 필요 현금이 정확히 일치합니다.',
      };
    case 'surplus':
      return {
        tone: 'positive',
        title: '남는 현금',
        statusLabel: '자금 충분',
        headline: judgement.amount,
        description: '예상 비용을 모두 치른 뒤 남는 여유 금액입니다.',
      };
    case 'shortage':
      return {
        tone: 'negative',
        title: '부족한 현금',
        statusLabel: '자금 부족',
        headline: judgement.amount,
        description: '추가 현금 마련이나 대출 한도 조정이 필요합니다.',
      };
  }
}

export function FinalCashHeroCard({
  judgement,
  requiredCash,
  currentCash,
  totalPaidAmount,
  priceLabel,
}: FinalCashHeroCardProps) {
  const hasPaidAmount = totalPaidAmount > 0;
  const requiredLabel = hasPaidAmount ? '앞으로 필요한 현금' : '필요한 현금';
  const currentLabel = hasPaidAmount ? '현재 남은 현금' : '현재 보유 현금';
  const { tone, title, statusLabel, headline, description } = getHeroContent(
    judgement,
    requiredCash,
    requiredLabel,
    priceLabel
  );

  const isJudged =
    judgement.status === 'exact' ||
    judgement.status === 'surplus' ||
    judgement.status === 'shortage';
  const showsComparison = isJudged || judgement.status === 'loan-exceeds-price';
  const progressPercent =
    requiredCash > 0
      ? // 1원이라도 부족하면 100%로 올림하지 않는다.
        Math.min(100, Math.floor((currentCash / requiredCash) * 100))
      : 100;

  return (
    <Card
      data-testid="home-buying-cash-result"
      data-status={judgement.status}
      className={cn(
        'border bg-card shadow-subtle transition-colors duration-150',
        tone === 'negative' ? 'border-destructive/40' : 'border-hairline'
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
              BADGE_CLASS[tone]
            )}
          >
            {statusLabel}
          </span>
        </div>

        {/* 핵심 강조 금액 또는 다음에 할 일 */}
        <div className="space-y-1.5">
          {typeof headline === 'number' ? (
            <p
              className={cn(
                'text-3xl font-bold tracking-tight wrap-anywhere tabular-nums transition-colors duration-150 sm:text-4xl',
                HEADLINE_CLASS[tone]
              )}
            >
              {headline.toLocaleString('ko-KR')}
              <span className="ms-1 text-xl font-semibold sm:text-2xl">원</span>
            </p>
          ) : (
            <p
              className={cn(
                'text-xl font-bold break-keep sm:text-2xl',
                HEADLINE_CLASS[tone]
              )}
            >
              {headline}
            </p>
          )}
          <p className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        {/* 필요 현금 vs 보유 현금 대조 표 */}
        {showsComparison ? (
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2 rounded-lg border border-hairline-soft bg-surface/75">
            <div className="space-y-1 px-4 py-3">
              <dt className="text-xs font-medium text-muted-foreground">
                {requiredLabel}
              </dt>
              <dd className="text-lg font-bold wrap-anywhere text-foreground tabular-nums">
                {formatWon(requiredCash)}
              </dd>
            </div>
            <div className="space-y-1 px-4 py-3">
              <dt className="text-xs font-medium text-muted-foreground">
                {currentLabel}
              </dt>
              <dd className="text-lg font-bold wrap-anywhere text-foreground tabular-nums">
                {formatWon(currentCash)}
              </dd>
            </div>
          </dl>
        ) : null}

        {/* 현금 충족률 막대 (즉시 반영, 색 전환만 150ms) */}
        {isJudged ? (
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
                  tone === 'negative'
                    ? 'bg-destructive'
                    : 'bg-schedule-cleaning'
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
