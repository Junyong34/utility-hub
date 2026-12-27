import type { RepaymentMethod } from '../public.ts';
import { formatRoundedWon } from './display-formatting.ts';
import { REPAYMENT_METHODS } from './repayment-method-options.ts';

export interface RepaymentMethodRow {
  method: RepaymentMethod;
  firstPayment: number;
  lastPayment: number;
  totalInterest: number;
}

/** 같은 조건에서 상환 방법 세 가지의 첫 달, 마지막 달, 총이자를 나란히 보여 준다. */
export function RepaymentMethodTable({
  rows,
  selected,
}: {
  rows: RepaymentMethodRow[];
  selected: RepaymentMethod;
}) {
  return (
    <table className="w-full table-fixed border-collapse text-[13px] leading-snug sm:text-sm">
      <thead>
        <tr className="border-b border-hairline text-muted-foreground">
          <th scope="col" className="w-[23%] py-2 text-start font-medium">
            방법
          </th>
          <th scope="col" className="w-[21%] py-2 text-end font-medium">
            첫 달
          </th>
          <th scope="col" className="py-2 text-end font-medium">
            마지막 달
          </th>
          <th scope="col" className="py-2 text-end font-medium">
            총이자
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={row.method} className="border-b border-hairline-soft">
            <th scope="row" className="py-3 pe-1 text-start font-semibold">
              {REPAYMENT_METHODS.find(({ value }) => value === row.method)
                ?.label ?? row.method}
              {row.method === selected ? (
                <span className="block text-xs font-medium text-primary-deep dark:text-primary">
                  지금 선택
                </span>
              ) : null}
            </th>
            {[row.firstPayment, row.lastPayment, row.totalInterest].map(
              (amount, index) => (
                <td
                  key={index}
                  className="py-3 ps-1 text-end break-keep tabular-nums"
                >
                  {formatRoundedWon(amount)}
                </td>
              )
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
