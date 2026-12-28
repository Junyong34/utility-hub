import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  describeBrokerageCalculation,
  describeMonthlyConversion,
  type BrokerageSummaryResult,
  type BrokerageTaxType,
} from '../public.ts';

interface BrokerageFeeResultViewProps {
  result: BrokerageSummaryResult;
}

const TAX_LABEL: Record<BrokerageTaxType, string> = {
  general: '일반과세자 (부가세 10%)',
  simplified: '간이과세자 (부가세 0%)',
  unknown: '과세 유형 미확인',
};

export function BrokerageFeeResultView({
  result,
}: BrokerageFeeResultViewProps) {
  if (result.status === 'invalid') {
    return (
      <div
        data-testid="brokerage-fee-result"
        aria-live="polite"
        className="rounded-lg border border-hairline-soft bg-surface px-5 py-5"
      >
        <p className="text-base text-muted-foreground">{result.message}</p>
      </div>
    );
  }

  const won = formatCurrencyToKoreanUnits;

  return (
    <div
      data-testid="brokerage-fee-result"
      aria-live="polite"
      className="space-y-4 rounded-lg border border-hairline-soft bg-surface px-5 py-5"
    >
      <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">
          {result.taxType === 'unknown'
            ? '중개보수 상한 (부가세 별도)'
            : `부가세 포함 총액 · ${TAX_LABEL[result.taxType]}`}
        </p>
        <p
          data-testid="brokerage-total-amount"
          className="text-3xl font-bold break-keep tabular-nums text-foreground"
        >
          {won(result.totalWithVat)}
        </p>
        {result.taxType === 'unknown' ? (
          <p className="text-sm font-medium text-primary-text">
            일반과세자라면 부가세 10%({won(result.vatMaxAmount)})가 추가돼 최대{' '}
            {won(result.maxTotalWithVat)}까지 나올 수 있어요.
          </p>
        ) : (
          <div className="space-y-1">
            <p className="text-sm tabular-nums text-muted-foreground">
              중개보수 상한 {won(result.fee)} + 부가세 {won(result.vatAmount)}
            </p>
            {result.taxType === 'simplified' ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                연 매출 4,800만원 미만 납부면제 간이과세자는 부가세 0원입니다.
                세금계산서 발급 가능 간이과세자는 업종별 부가가치율(40%) 구조로
                실질 약 4% 수준({won(Math.floor(result.fee * 0.04))})이 발생할
                수 있으며, 10% 청구는 부당합니다.
              </p>
            ) : null}
          </div>
        )}
      </div>

      <dl className="grid gap-3 rounded-lg border border-hairline-soft bg-canvas p-4 grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
        <div>
          <dt className="text-xs text-muted-foreground">중개보수 상한</dt>
          <dd
            data-testid="brokerage-fee-cap"
            className="mt-1 text-base font-bold tabular-nums text-foreground"
          >
            {won(result.fee)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">상한 요율</dt>
          <dd
            data-testid="brokerage-rate-percent"
            className="mt-1 text-base font-bold tabular-nums text-foreground"
          >
            {result.ratePercent}%
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">구간 한도액</dt>
          <dd
            data-testid="brokerage-rate-limit"
            className="mt-1 text-base font-bold tabular-nums text-foreground"
          >
            {result.limit !== null ? won(result.limit) : '한도 없음'}
          </dd>
        </div>
      </dl>

      {result.monthlyConversion !== null ? (
        <p
          data-testid="monthly-conversion-line"
          className="rounded-md border border-hairline-soft bg-cream-soft px-3.5 py-2.5 text-sm break-keep tabular-nums text-foreground"
        >
          {describeMonthlyConversion(result.monthlyConversion)}
        </p>
      ) : null}

      <p className="text-sm break-keep tabular-nums text-muted-foreground">
        계산식: {describeBrokerageCalculation(result)}
      </p>

      <div className="rounded-md border border-hairline-soft bg-canvas px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">
          이 금액은 법정 상한이며 계약 전에 협의할 수 있습니다.
        </p>
        <p className="mt-1">
          계약서에 도장을 찍기 전에 중개대상물 확인·설명 단계에서 요율과 부가세
          포함 여부를 미리 조율해 두는 것이 안전합니다.
        </p>
      </div>
    </div>
  );
}
