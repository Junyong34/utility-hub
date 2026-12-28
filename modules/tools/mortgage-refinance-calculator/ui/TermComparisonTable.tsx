import type { TermOption } from '../public.ts';
import { formatDuration, formatWon } from './format.ts';

const NAMES: Record<TermOption['kind'], string> = {
  keep: '유지',
  'same-term': '새 대출',
  'original-term': '새 대출',
};

function describeLongerTerm(options: readonly TermOption[]): string {
  const same = options.find(({ kind }) => kind === 'same-term');
  const longer = options.find(({ kind }) => kind === 'original-term');
  if (!same || !longer) return '남은 기간을 그대로 두면';
  const extra = formatWon(longer.totalCostWon - same.totalCostWon);
  return `기간을 ${formatDuration(longer.months)}으로 다시 늘리면 끝까지 ${extra} 더 들어요`;
}

export function TermComparisonTable({
  options,
  isPaymentFalling,
}: {
  options: readonly TermOption[];
  /** 원금균등은 첫 달 이후 상환액이 줄어든다. */
  isPaymentFalling: boolean;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <h3 className="text-xl font-bold tracking-tight break-keep">
          {describeLongerTerm(options)}
        </h3>
        <p className="text-sm leading-relaxed break-keep text-muted-foreground">
          위 비교는 남은 기간을 그대로 두고 계산했어요. 온라인 갈아타기는 처음
          약정한 기간까지만 늘릴 수 있어요.
        </p>
      </div>
      <table className="w-full text-right text-[15px] tabular-nums">
        <caption className="sr-only">
          대출 기간별로 매달 갚는 돈과 끝까지 드는 비용
        </caption>
        <thead>
          <tr className="text-[13px] text-muted-foreground">
            <th scope="col" className="pb-2.5 text-left font-normal">
              대출 기간
            </th>
            <th scope="col" className="pb-2.5 font-normal">
              {isPaymentFalling ? '첫 달' : '매달'}
            </th>
            <th scope="col" className="pb-2.5 font-normal">
              끝까지 드는 비용
            </th>
          </tr>
        </thead>
        <tbody>
          {options.map(({ kind, months, firstPaymentWon, totalCostWon }) => (
            <tr key={kind} className="border-t border-hairline">
              <th scope="row" className="py-3 pr-2 text-left font-normal">
                {NAMES[kind]} {formatDuration(months)}
              </th>
              <td className="py-3 pl-2">{formatWon(firstPaymentWon)}</td>
              <td className="py-3 pl-2 font-semibold">
                {formatWon(totalCostWon)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
