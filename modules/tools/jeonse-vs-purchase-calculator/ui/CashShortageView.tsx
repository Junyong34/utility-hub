import {
  JEONSE_LOAN_LIMIT_RATIO,
  type FundingPlan,
  type JeonseVsPurchaseInput,
} from '../public.ts';
import { formatWon } from './format.ts';

const LINK =
  'font-medium text-primary-deep underline underline-offset-4 dark:text-primary';

/** 한도까지 빌려도 현금이 모자라면 비교 대신 얼마가 부족한지 보여 준다. */
export function CashShortageView({
  input,
  plan,
}: {
  input: JeonseVsPurchaseInput;
  plan: FundingPlan;
}) {
  const isPurchase = plan.purchase.shortageWon > 0;
  const side = isPurchase ? plan.purchase : plan.jeonse;
  const rows = [
    [
      isPurchase ? '매매가' : '전세 보증금',
      isPurchase ? input.priceWon : input.depositWon,
    ],
    [
      isPurchase ? '세금·중개보수 등 살 때 비용' : '중개보수',
      side.entryCostWon,
    ],
    ['쓸 수 있는 현금', -input.cashWon],
    [isPurchase ? '주택담보대출 한도' : '전세대출 한도', -side.loanWon],
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="space-y-1.5">
        <h3 className="text-xl font-bold break-keep">
          {isPurchase ? '이 집을 사려면' : '이 전세에 들어가려면'} 현금이{' '}
          <span className="tabular-nums">{formatWon(side.shortageWon)}</span> 더
          필요해요
        </h3>
        <p className="text-sm leading-relaxed break-keep text-muted-foreground">
          한도까지 빌려도 돈이 모자라 두 비용을 비교하지 않았어요.
        </p>
      </div>
      <dl className="flex flex-col gap-2 rounded-lg bg-surface p-4 text-sm">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground break-keep">{label}</dt>
            <dd className="shrink-0 font-medium tabular-nums">
              {amount < 0 ? '−' : ''}
              {formatWon(amount)}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 border-t border-hairline pt-2 font-semibold">
          <dt>부족한 현금</dt>
          <dd className="shrink-0 tabular-nums">
            {formatWon(side.shortageWon)}
          </dd>
        </div>
      </dl>
      <p className="text-sm leading-relaxed break-keep">
        {isPurchase ? (
          <>
            매매가나 현금, 지역 조건을 바꿔 다시 비교해 보세요. 소득에 따라 대출
            한도가 더 줄 수 있으니{' '}
            <a href="/tools/mortgage-limit-calculator" className={LINK}>
              주담대 한도
            </a>
            도 확인해 보세요. 지금 가진 돈에 맞는 가격은{' '}
            <a href="/tools/affordable-home-price-calculator" className={LINK}>
              살 수 있는 집값 계산기
            </a>
            에서 볼 수 있어요.
          </>
        ) : (
          <>
            전세대출은 보증금의 {JEONSE_LOAN_LIMIT_RATIO * 100}%까지로 봤어요.
            보증금이나 현금을 바꿔 다시 비교해 보세요.
          </>
        )}
      </p>
    </div>
  );
}
