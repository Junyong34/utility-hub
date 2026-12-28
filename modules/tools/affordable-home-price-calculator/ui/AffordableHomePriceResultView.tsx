import type { ReactNode } from 'react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type {
  AffordableHomePriceResult,
  AffordablePriceTier,
  LoanLimitReason,
} from '../public.ts';

const LIMIT_REASONS: Record<LoanLimitReason, string> = {
  ltv: '담보로 인정되는 집값의 비율(LTV)이 대출 한도를 정해요.',
  'price-cap': '이 지역과 집값에 적용되는 대출 총액 상한에 닿았어요.',
  dsr: '연소득과 기존 대출로 계산한 상환 한도(DSR)에 닿았어요.',
  dti: '소득 대비 상환 한도(DTI)에 닿았어요.',
  'monthly-budget': '생활비와 기존 대출을 내고 남는 돈에 맞춰 대출을 줄였어요.',
  owner: '대출 없이 가진 현금으로만 계산했어요.',
};

/** 만 원 아래는 버려 읽기 쉽게 보여준다. */
function won(amount: number): string {
  return formatCurrencyToKoreanUnits(Math.trunc(amount / 10_000) * 10_000);
}

function price(tier: AffordablePriceTier): string {
  return tier.priceWon > 0
    ? formatCurrencyToKoreanUnits(tier.priceWon)
    : '없음';
}

export interface AffordableHomePriceResultViewProps {
  result: AffordableHomePriceResult | null;
  regionLabel: string;
  hasDebt: boolean;
  /** 결과 아래에 붙이는 다음 행동 */
  action: ReactNode;
}

export function AffordableHomePriceResultView({
  result,
  regionLabel,
  hasDebt,
  action,
}: AffordableHomePriceResultViewProps) {
  return (
    <section
      aria-labelledby="affordable-price-result"
      aria-live="polite"
      className="flex min-w-0 flex-col gap-5 rounded-xl border border-hairline-soft bg-surface p-4 sm:p-5"
    >
      <h2 id="affordable-price-result" className="text-xl font-semibold">
        살 수 있는 집값
      </h2>
      {result && !result.safe ? (
        <p className="text-sm">
          대출 기준을 확인 중이라 예상 집값을 표시할 수 없어요. 연소득을 0원으로
          바꾸면 현금만으로 계산할 수 있어요.{' '}
          <a
            href="/tools/loan-calculator"
            className="underline text-primary-text"
          >
            대출액을 직접 입력해 월 상환액 보기
          </a>
        </p>
      ) : result ? (
        <ResultBody
          result={result}
          regionLabel={regionLabel}
          hasDebt={hasDebt}
          action={action}
        />
      ) : (
        <p className="text-sm text-muted-foreground break-keep">
          조건을 넣고 계산하면 안전한 집값부터 보여드려요.
        </p>
      )}
    </section>
  );
}

function ResultBody({
  result,
  regionLabel,
  hasDebt,
  action,
}: AffordableHomePriceResultViewProps & {
  result: Extract<AffordableHomePriceResult, { safe: AffordablePriceTier }>;
}) {
  const { safe, tight, max } = result;
  const samePrice =
    safe.priceWon === max.priceWon && tight.priceWon === max.priceWon;
  const tiers = [
    {
      name: '안전',
      hint: '금리 +1%p, 소득 −10%, 생활비 +10%여도 적자 없음',
      tier: safe,
    },
    { name: '빠듯', hint: '입력한 조건 그대로면 적자 없음', tier: tight },
    { name: '최대', hint: '생활비를 따지지 않은 규제상 한도', tier: max },
  ];

  if (max.priceWon === 0) {
    return (
      <p className="text-sm break-keep">
        비상금을 뺀 현금 {won(result.usableCashWon)}으로는 {regionLabel}에서 살
        수 있는 집값이 나오지 않아요. 비상금을 줄이거나 다른 지역을 골라 보세요.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-1.5">
        <p className="text-sm text-muted-foreground">
          {regionLabel}에서 안전한 집값
        </p>
        <p
          data-testid="affordable-safe-price"
          className="text-3xl font-bold wrap-anywhere tabular-nums"
        >
          {price(safe)}
        </p>
        <p className="text-sm leading-relaxed break-keep">
          {safe.loanWon > 0
            ? LIMIT_REASONS[safe.loanLimitedBy]
            : '대출 없이 쓸 수 있는 현금으로 계산했어요.'}
        </p>
        {samePrice ? (
          <p className="text-sm leading-relaxed text-muted-foreground break-keep">
            소득이 줄거나 금리가 올라도 살 수 있는 집값은 같아요.
          </p>
        ) : null}
      </div>

      {tight.monthlySurplusWon < 0 ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 p-3 text-sm leading-relaxed break-keep"
        >
          지금도 매달 {won(-tight.monthlySurplusWon)}이 부족해요. 안전·빠듯
          금액은 대출 없이 현금으로만 살 때의 집값이에요. 생활비와 기존 대출부터
          확인해 주세요.
        </p>
      ) : safe.monthlySurplusWon < 0 ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 p-3 text-sm leading-relaxed break-keep"
        >
          소득이 줄고 생활비가 늘면 대출이 없어도 매달{' '}
          {won(-safe.monthlySurplusWon)}이 부족해요. 안전 금액은 대출 없이
          현금으로만 살 때의 집값이에요.
        </p>
      ) : null}

      <ul className="grid gap-3 md:grid-cols-3">
        {tiers.map(({ name, hint, tier }) => (
          <li
            key={name}
            className="min-w-0 rounded-lg border border-hairline-soft bg-card p-4"
          >
            <h3 className="text-sm font-semibold">{name}</h3>
            <p className="mt-1 text-xl font-semibold wrap-anywhere tabular-nums">
              {price(tier)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground break-keep md:min-h-10">
              {hint}
              <span className="mt-1 block text-foreground">
                {tier.priceWon === 0
                  ? '조건에 맞는 가격 없음'
                  : tier.loanWon === 0
                    ? '현금만 사용'
                    : LIMIT_REASONS[tier.loanLimitedBy]}
              </span>
            </p>
            <dl className="mt-3 space-y-1.5 border-t border-hairline-soft pt-3 text-sm">
              {[
                ['필요한 현금', won(tier.requiredCashWon)],
                ['대출', tier.loanWon > 0 ? won(tier.loanWon) : '없음'],
                [
                  `월 상환액 (${Number(tier.annualRatePercent.toFixed(2))}%)`,
                  won(tier.monthlyPaymentWon),
                ],
                ['매달 남는 돈', won(tier.monthlySurplusWon)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-wrap justify-between gap-x-2"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {hasDebt ? (
        <p
          data-testid="affordable-debt-effect"
          className="rounded-lg bg-cream-soft p-3 text-sm leading-relaxed break-keep dark:bg-primary/10"
        >
          {result.safePriceLostToDebtWon > 0
            ? `지금 갚는 대출이 없다면 안전한 집값이 ${won(result.safePriceLostToDebtWon)} 올라가요.`
            : '지금 갚는 대출 때문에 안전한 집값이 줄지는 않았어요.'}
        </p>
      ) : null}

      {action}

      <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground break-keep">
        <li>
          취득세·중개보수·등기 비용·이사비를 포함하고, 예비비는 안전 10%, 나머지
          5%로 잡았어요. 전용 85㎡ 이하 기준이고 인테리어 비용은 뺐어요.
        </li>
        <li>
          은행 심사 전 추정 금액이에요. 소액임차보증금만큼 대출이 줄어드는
          방공제를 반영했고, 정책대출은 넣지 않았어요.
        </li>
        {hasDebt ? (
          <li>
            기존 대출은 한도를 구할 때 금리 4.5%, 남은 기간 5년인 신용대출로
            가정했어요. 실제 조건에 따라 한도가 달라질 수 있어요.
          </li>
        ) : null}
        {result.loanHeldForOwner ? (
          <li>
            수도권에서 집이 있으면 대출 조건이 달라져 대출 없이 계산했어요.
          </li>
        ) : null}
      </ul>
    </>
  );
}
