import type { CostRow } from '../public.ts';
import { formatCost } from './format.ts';

const NONE = '해당 없음';
const CHECK = '확인 필요';

/** 나올 때까지 든 비용을 항목별로 보여 준다. 받은 이자와 집값 상승분은 −로 쓴다. */
export function CostBreakdownTable({ row }: { row: CostRow }) {
  const { purchase, jeonse, isGainsTaxExcluded, isGuaranteeFeeMissing } = row;
  const rows = [
    [
      '살 때·계약할 때',
      purchase.items.acquisitionWon,
      jeonse.items.brokerageWon,
    ],
    ['대출 이자', purchase.items.interestWon, jeonse.items.interestWon],
    ['보유세', purchase.items.holdingTaxWon, NONE],
    ['수선비', purchase.items.repairWon, NONE],
    [
      '전세보증 보증료',
      NONE,
      isGuaranteeFeeMissing ? CHECK : jeonse.items.guaranteeWon,
    ],
    ['팔 때 중개보수', purchase.items.saleBrokerageWon, NONE],
    [
      '양도소득세',
      isGainsTaxExcluded ? CHECK : purchase.items.capitalGainsTaxWon,
      NONE,
    ],
    [
      '받은 저축 이자',
      purchase.items.savingsInterestWon,
      jeonse.items.savingsInterestWon,
    ],
    ['집값 변동', purchase.items.priceChangeWon, NONE],
  ] as const;
  const cell = (value: number | string) =>
    typeof value === 'number' ? (
      formatCost(value)
    ) : (
      <span className="text-muted-foreground">
        {value === NONE ? (
          <>
            <span aria-hidden="true">–</span>
            <span className="sr-only">{NONE}</span>
          </>
        ) : (
          value
        )}
      </span>
    );

  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="sr-only">
        {row.year}년 뒤 나올 때까지 든 매매와 전세 비용
      </caption>
      <thead>
        <tr className="border-b border-hairline text-muted-foreground">
          <th scope="col" className="py-2 pr-2 text-left font-medium">
            항목
          </th>
          <th scope="col" className="px-1 py-2 text-right font-medium">
            매매
          </th>
          <th scope="col" className="py-2 pl-1 text-right font-medium">
            전세
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, purchaseCost, jeonseCost]) => (
          <tr key={label} className="border-b border-hairline-soft">
            <th
              scope="row"
              className="py-2.5 pr-2 text-left font-normal break-keep"
            >
              {label}
            </th>
            <td className="px-1 py-2.5 text-right">{cell(purchaseCost)}</td>
            <td className="py-2.5 pl-1 text-right">{cell(jeonseCost)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="font-bold">
          <th scope="row" className="py-3 pr-2 text-left">
            비용 합계
          </th>
          <td className="px-1 py-3 text-right">
            {formatCost(purchase.costWon)}
          </td>
          <td className="py-3 pl-1 text-right">{formatCost(jeonse.costWon)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
