import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import {
  LEGAL_CAP_PERCENT,
  describeCalculation,
  type RentConversionResult,
  type RentConversionSuccess,
} from '../public.ts';

interface RentConversionResultViewProps {
  result: RentConversionResult;
}

function getHeadline(result: RentConversionSuccess) {
  if (result.mode === 'to-jeonse') {
    return {
      label: '전세로 바꾸면 보증금',
      amount: `약 ${formatCurrencyToKoreanUnits(result.depositAfter)}`,
      detail: '월세 0원',
    };
  }
  return {
    label: result.mode === 'to-rent' ? '월세로 바꾸면 매달' : '바뀌는 월세',
    amount: formatCurrencyToKoreanUnits(result.rentAfter),
    detail: `보증금 ${formatCurrencyToKoreanUnits(result.depositAfter)}`,
  };
}

function CapMessage({ result }: { result: RentConversionSuccess }) {
  if (result.cap.status === 'over') {
    return (
      <p className="text-sm font-medium text-destructive">
        법정 상한 연 {LEGAL_CAP_PERCENT}%를 넘었어요. 계약 기간 중 전환이라면
        월세는 {formatCurrencyToKoreanUnits(result.cap.rentAtCap)}까지예요.
      </p>
    );
  }
  if (result.cap.status === 'not-applicable') {
    return (
      <p className="text-sm text-muted-foreground">
        {result.ratePercent > LEGAL_CAP_PERCENT
          ? `보증금을 월세로 바꿀 때의 상한 연 ${LEGAL_CAP_PERCENT}%보다 높아요. `
          : null}
        월세를 보증금으로 바꿀 때는 정해진 상한이 없어 합의한 전환율을 써요.
      </p>
    );
  }
  return (
    <p className="text-sm text-muted-foreground">
      법정 상한 연 {LEGAL_CAP_PERCENT}% 이내예요.
    </p>
  );
}

export function RentConversionResultView({
  result,
}: RentConversionResultViewProps) {
  if (result.status === 'invalid') {
    return (
      <div
        data-testid="rent-conversion-result"
        aria-live="polite"
        className="rounded-lg border border-hairline-soft bg-surface px-5 py-5"
      >
        <p className="text-base text-muted-foreground">{result.message}</p>
      </div>
    );
  }

  const headline = getHeadline(result);

  return (
    <div
      data-testid="rent-conversion-result"
      aria-live="polite"
      className="space-y-3 rounded-lg border border-hairline-soft bg-surface px-5 py-5"
    >
      <p className="text-base text-muted-foreground">
        {headline.label}
        <span className="mt-1 block text-3xl font-bold break-keep tabular-nums text-foreground">
          {headline.amount}
        </span>
      </p>
      <p className="text-sm font-medium tabular-nums">
        {headline.detail} · 전환율 연 {result.ratePercent}%
      </p>
      <p className="text-sm break-keep tabular-nums text-muted-foreground">
        {describeCalculation(result)}
      </p>
      {result.rentFreeIncrease !== null ? (
        <p className="text-sm font-medium">
          보증금을 {formatCurrencyToKoreanUnits(result.rentFreeIncrease)}만
          올려도 월세가 0원이 돼요.
        </p>
      ) : null}
      <CapMessage result={result} />
    </div>
  );
}
