import { groupByBankCategory } from '../domain/bank-groups.ts';
import {
  MORTGAGE_RATE_TYPE_LABELS,
  REPAYMENT_TYPE_LABELS,
  type BankDisclosureTable,
  type RepaymentType,
} from '../domain/contract.ts';
import { BankMark } from './BankMark.tsx';
import {
  formatDisclosureMonth,
  formatRatePercent,
} from '../domain/formatting.ts';

export interface BankRateTableProps {
  loanName: string;
  repaymentType: RepaymentType;
  table: BankDisclosureTable;
}

export function BankRateTable({
  loanName,
  repaymentType,
  table,
}: BankRateTableProps) {
  const groups = groupByBankCategory(
    table.rows.filter(row => row.repaymentType === repaymentType)
  );

  return (
    <table className="w-full border-collapse text-sm tabular-nums">
      <caption className="sr-only">
        은행별 {loanName} {REPAYMENT_TYPE_LABELS[repaymentType]} 공시 금리
      </caption>
      <thead>
        <tr className="bg-surface text-xs text-muted-foreground">
          <th scope="col" className="px-3 py-2.5 text-left font-medium">
            은행
          </th>
          <th scope="col" className="px-2 py-2.5 text-left font-medium">
            유형
          </th>
          <th scope="col" className="px-2 py-2.5 text-right font-medium">
            최저
          </th>
          <th scope="col" className="px-3 py-2.5 text-right font-medium">
            최고
          </th>
        </tr>
      </thead>
      {groups.map(group => (
        <tbody key={group.name}>
          <tr className="border-t border-hairline-soft">
            <th
              scope="rowgroup"
              colSpan={4}
              className="px-3 pt-5 pb-2 text-left text-base font-semibold"
            >
              {group.name}
              <span className="text-sm font-normal text-muted-foreground">
                {' '}
                · {new Set(group.items.map(row => row.bankCode)).size}곳
              </span>
            </th>
          </tr>
          {group.items.map(row => (
            <tr
              key={`${row.bankCode}-${row.rateType}`}
              className="border-t border-hairline-soft"
            >
              <th scope="row" className="px-3 py-3 text-left font-medium">
                <span className="flex items-center gap-2">
                  <BankMark bankCode={row.bankCode} bankName={row.bankName} />
                  {row.bankName}
                </span>
                {row.disclosureMonth !== table.latestDisclosureMonth ? (
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                    {formatDisclosureMonth(row.disclosureMonth)} 공시
                  </span>
                ) : null}
              </th>
              <td className="px-2 py-3 text-muted-foreground">
                {MORTGAGE_RATE_TYPE_LABELS[row.rateType]}
              </td>
              <td className="px-2 py-3 text-right">
                {formatRatePercent(row.minRate)}
              </td>
              <td className="px-3 py-3 text-right">
                {formatRatePercent(row.maxRate)}
              </td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
