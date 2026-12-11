import Link from 'next/link';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { RentalYieldResult } from '../public.ts';

const percent = new Intl.NumberFormat('ko-KR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function won(amount: number): string {
  return formatCurrencyToKoreanUnits(Math.round(amount));
}

interface RentalYieldResultViewProps {
  result: RentalYieldResult | null;
  purchaseCostsHref: string | null;
}

export function RentalYieldResultView({
  result,
  purchaseCostsHref,
}: RentalYieldResultViewProps) {
  return (
    <section
      aria-labelledby="rental-yield-result"
      aria-live="polite"
      className="flex min-w-0 flex-col gap-5 rounded-xl border border-hairline-soft bg-surface p-4 sm:p-5"
    >
      <h2 id="rental-yield-result" className="text-xl font-semibold">
        임대수익률 결과
      </h2>
      {result === null ? (
        <p className="text-sm text-muted-foreground">
          매매가와 임대 조건을 넣으면 수익률과 연 현금흐름을 볼 수 있어요.
        </p>
      ) : result.kind === 'invalid' ? (
        <p>{result.message}</p>
      ) : (
        <>
          <dl className="grid gap-5 text-sm sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-muted-foreground">총수익률</dt>
              <dd className="mt-1 text-2xl font-semibold wrap-anywhere tabular-nums">
                {percent.format(result.grossYieldPercent)}%
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">순수익률</dt>
              <dd className="mt-1 text-2xl font-semibold wrap-anywhere tabular-nums">
                {percent.format(result.netYieldPercent)}%
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">자기자본수익률</dt>
              <dd className="mt-1 text-2xl font-semibold wrap-anywhere tabular-nums">
                {result.equityYield.kind === 'calculated'
                  ? `${percent.format(result.equityYield.percent)}%`
                  : '계산 불가'}
              </dd>
              {result.equityYield.kind === 'unavailable' ? (
                <p className="mt-1 text-muted-foreground">
                  {result.equityYield.reason}
                </p>
              ) : null}
            </div>
          </dl>
          <dl className="grid gap-3 border-t border-hairline-soft pt-4 text-sm sm:grid-cols-2">
            {[
              ['총 매입비', result.acquisitionTotal],
              ['투입한 자기자본', result.equity],
              ['공실 반영 연 월세', result.annualEffectiveRent],
              ['연 운영비', result.annualOperatingCost],
              ['이자 차감 전 연 순수익', result.annualNetIncome],
              ['연 대출 이자', result.annualInterest],
              ['이자 차감 후 연 현금흐름', result.annualCashFlow],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium wrap-anywhere tabular-nums">
                  {typeof value === 'number' ? won(value) : value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            보유세, 임대소득세, 수리비와 대출 원금 상환액은 반영하지 않았어요.
          </p>
          {purchaseCostsHref ? (
            <Link
              href={purchaseCostsHref}
              className="self-start text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
            >
              주택 구입 비용 다시 계산
            </Link>
          ) : null}
        </>
      )}
    </section>
  );
}
