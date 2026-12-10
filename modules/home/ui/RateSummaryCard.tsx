import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';

import {
  MORTGAGE_RATES_PATH,
  formatChangeBp,
  formatIsoDateDots,
  formatRatePercent,
  type MortgageRateSummary,
} from '@/modules/mortgage-rates/public';
import { StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import { UpdateStatus } from '@/shared/ui/update-status';

export interface RateSummaryCardProps {
  summary: MortgageRateSummary;
}

/** 홈 "오늘의 금리 지표": 금융채 두 만기 최신 값과 기준일·출처·갱신 상태 */
export function RateSummaryCard({ summary }: RateSummaryCardProps) {
  return (
    <section
      aria-labelledby="home-rate-summary-title"
      className="space-y-3 rounded-lg border border-hairline-soft bg-card px-4 py-4 shadow-subtle"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="home-rate-summary-title" className="text-lg font-bold">
          오늘의 금리 지표
        </h2>
        {summary.isSampleData ? (
          <StatusBadge tone="warning">예시 데이터</StatusBadge>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {summary.items.map(item => (
          <StatTile
            key={item.maturity}
            href={MORTGAGE_RATES_PATH}
            label={item.label}
            value={formatRatePercent(item.value, 3)}
            hint={
              item.asOf === null ? '관측값 없음' : formatChangeBp(item.changeBp)
            }
          />
        ))}
      </div>

      <UpdateStatus
        freshness={summary.freshness}
        asOfLabel={
          summary.asOf ? `${formatIsoDateDots(summary.asOf)} 기준` : undefined
        }
        source={summary.sourceName}
        note={
          summary.isSampleData
            ? '금리 공급처 연결 전이라 화면 확인용 예시 숫자입니다. 실제 금리가 아닙니다.'
            : undefined
        }
      />

      <Link
        href={MORTGAGE_RATES_PATH}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        추이와 은행별 공시 금리 보기
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
