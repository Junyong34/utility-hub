import type { RepaymentSeries } from '../public.ts';
import { formatRoundedWon } from './display-formatting.ts';

/** 그래프를 보지 않아도 같은 숫자를 읽을 수 있는 기간별 금액표. */
export function RepaymentPeriodTable({ series }: { series: RepaymentSeries }) {
  const suffix = series.unit === 'year' ? '년 차' : '개월 차';
  return (
    <table className="w-full table-fixed border-collapse text-[13px] leading-snug sm:text-sm">
      <thead>
        <tr className="border-b border-hairline text-muted-foreground">
          <th scope="col" className="w-[17%] py-2 text-start font-medium">
            기간
          </th>
          <th scope="col" className="w-[24%] py-2 text-end font-medium">
            원금
          </th>
          <th scope="col" className="w-[24%] py-2 text-end font-medium">
            이자
          </th>
          <th scope="col" className="py-2 text-end font-medium">
            남은 대출금
          </th>
        </tr>
      </thead>
      <tbody>
        {series.periods.map(period => (
          <tr key={period.index} className="border-b border-hairline-soft">
            <th scope="row" className="py-2.5 text-start font-medium">
              {period.index}
              {suffix}
            </th>
            {[period.principal, period.interest, period.remainingBalance].map(
              (amount, index) => (
                <td
                  key={index}
                  className="py-2.5 ps-1 text-end break-keep tabular-nums"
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
