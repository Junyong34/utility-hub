import type { TermOption } from '../public.ts';
import { formatDuration, formatWon } from './format.ts';

const NAMES: Record<TermOption['kind'], string> = {
  keep: '유지',
  'same-term': '새 대출',
  'original-term': '새 대출',
};

export function TermComparisonTable({
  options,
  isPaymentFalling,
}: {
  options: readonly TermOption[];
  /** 원금균등은 첫 달 이후 상환액이 줄어든다. */
  isPaymentFalling: boolean;
}) {
  return (
    <table className="w-full text-right text-sm tabular-nums">
      <caption className="sr-only">
        남은 기간을 그대로 둘 때와 처음 기간으로 다시 늘릴 때의 상환액과 비용
      </caption>
      <thead>
        <tr className="border-b border-hairline text-muted-foreground">
          <th scope="col" className="py-2 text-left font-medium">
            갚는 기간
          </th>
          <th scope="col" className="py-2 font-medium">
            {isPaymentFalling ? '첫 달 상환액' : '매달 갚는 돈'}
          </th>
          <th scope="col" className="py-2 font-medium">
            끝까지 드는 비용
          </th>
        </tr>
      </thead>
      <tbody>
        {options.map(({ kind, months, firstPaymentWon, totalCostWon }) => (
          <tr key={kind} className="border-b border-hairline-soft last:border-0">
            <th scope="row" className="py-2.5 pr-2 text-left font-normal">
              {NAMES[kind]} {formatDuration(months)}
            </th>
            <td className="py-2.5 pl-2">{formatWon(firstPaymentWon)}</td>
            <td className="py-2.5 pl-2">{formatWon(totalCostWon)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
