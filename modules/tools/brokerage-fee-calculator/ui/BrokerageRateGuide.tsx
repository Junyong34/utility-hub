import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { BROKERAGE_FEE_POLICY } from '../public.ts';

function formatSaleTierLabel(
  below: number,
  index: number,
  tiers: readonly { below: number }[]
): string {
  const won = formatCurrencyToKoreanUnits;
  if (index === 0) {
    return `${won(below)} 미만`;
  }
  const previousBelow = tiers[index - 1].below;
  if (!Number.isFinite(below)) {
    return `${won(previousBelow)} 이상`;
  }
  return `${won(previousBelow)} 이상 ~ ${won(below)} 미만`;
}

/** 주택 중개보수 상한요율표·월세 환산 기준·부가세·기준일 및 출처 안내 */
export function BrokerageRateGuide() {
  const won = formatCurrencyToKoreanUnits;

  return (
    <section
      aria-labelledby="brokerage-rate-guide-title"
      className="space-y-5 rounded-xl border border-hairline-soft bg-surface p-5 sm:p-6"
    >
      <div>
        <h2
          id="brokerage-rate-guide-title"
          className="text-xl font-bold text-foreground"
        >
          주택 중개보수 상한요율표와 계산 기준
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          거래금액 구간별 상한요율(부가가치세 별도)이며, 계산된 금액과 한도액 중
          더 적은 금액이 상한입니다.
        </p>
      </div>

      <div className="grid min-w-0 gap-4 calculator-fields">
        <div className="rounded-lg border border-hairline-soft bg-canvas p-4">
          <h3 className="text-sm font-bold text-foreground">
            매매·교환 상한요율
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-hairline-soft text-muted-foreground">
                  <th className="pb-2 font-medium">거래금액</th>
                  <th className="pb-2 text-end font-medium">상한요율</th>
                  <th className="pb-2 text-end font-medium">한도액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-soft">
                {BROKERAGE_FEE_POLICY.saleRateTiers.map((tier, index) => (
                  <tr key={String(tier.below)}>
                    <td className="py-2 pe-2 text-foreground">
                      {formatSaleTierLabel(
                        tier.below,
                        index,
                        BROKERAGE_FEE_POLICY.saleRateTiers
                      )}
                    </td>
                    <td className="py-2 text-end font-medium tabular-nums">
                      {tier.ratePercent}%
                    </td>
                    <td className="py-2 text-end tabular-nums text-muted-foreground">
                      {tier.limit !== null ? won(tier.limit) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-hairline-soft bg-canvas p-4">
          <h3 className="text-sm font-bold text-foreground">
            임대차(전세·월세) 상한요율
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-hairline-soft text-muted-foreground">
                  <th className="pb-2 font-medium">거래금액</th>
                  <th className="pb-2 text-end font-medium">상한요율</th>
                  <th className="pb-2 text-end font-medium">한도액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-soft">
                {BROKERAGE_FEE_POLICY.rentalRateRows.map(row => (
                  <tr key={row.label}>
                    <td className="py-2 pe-2 text-foreground">{row.label}</td>
                    <td className="py-2 text-end font-medium tabular-nums">
                      {row.ratePercent}%
                    </td>
                    <td className="py-2 text-end tabular-nums text-muted-foreground">
                      {row.limit !== null ? won(row.limit) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-hairline-soft bg-canvas px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <strong className="text-foreground">월세 환산 거래금액:</strong>{' '}
            &lsquo;보증금 + 월세 × 100&rsquo;으로 계산하되, 그 금액이 5,000만 원
            미만이면 &lsquo;보증금 + 월세 × 70&rsquo;을 적용합니다.
          </li>
          <li>
            <strong className="text-foreground">부가가치세:</strong> 일반과세자
            중개사무소는 중개보수의 10%가 별도로 부과됩니다. 연 매출 4,800만 원
            미만 납부면제 간이과세자는 부가세가 붙지 않으며, 세금계산서 발급
            가능 간이과세자는 부가가치율(40%) 구조상 실질 약 4% 수준입니다(10%
            청구 불가).
          </li>
          <li>
            <strong className="text-foreground">법정 상한 및 협의:</strong> 위
            표는 상한 기준이며, 상한 범위 안에서 계약 전에 중개사와 협의할 수
            있습니다.
          </li>
        </ul>
        <p className="mt-2.5">
          기준일: {BROKERAGE_FEE_POLICY.checkedAt} · 참고용 계산 결과이며 실제
          수수료는 지역 조례·협의 내용·과세 유형에 따라 달라질 수 있습니다.
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {BROKERAGE_FEE_POLICY.sources.map(source => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-deep underline underline-offset-4 dark:text-primary"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
