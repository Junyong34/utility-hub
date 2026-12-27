import {
  BALANCE_GROUPS,
  formatDday,
  formatShortDate,
  hasTransferDetails,
  maskAccountNumber,
} from '../../public';
import { formatWon } from '../planner/format';
import { PrintCheckBox } from './PrintCheckBox';
import {
  PRINT_TABLE_CLASS,
  PrintPageFrame,
  PrintSectionTitle,
} from './PrintPageFrame';
import type { PrintOptions, PrintReportData } from './print-types';

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-hairline px-3 py-2">
      <p className="text-[11px] text-slate">{label}</p>
      <p className="text-[15px] font-bold tabular-nums">{value}</p>
    </div>
  );
}

function dateWithDday(date: string, dday: number | null): string {
  return date ? `${formatShortDate(date, false)} ${formatDday(dday)}` : '미정';
}

/** 인쇄 1쪽: 요약 · 잔금 계산 · 대출 실행일 납부 내역 · 부대비용 */
export function PrintAmountsPage({
  data,
  options,
}: {
  data: PrintReportData;
  options: PrintOptions;
}) {
  const costs = options.hideCompleted
    ? data.costs.filter(item => !item.done)
    : data.costs;
  const upcomingAccounts =
    data.balanceGroups.upcoming.filter(hasTransferDetails);
  const accountNote =
    options.accountMode === 'last4'
      ? '계좌번호 끝 4자리 표시'
      : '계좌번호 전체 표시';

  return (
    <PrintPageFrame
      title="입주·이사 보고서"
      unitLabel={data.unitLabel}
      printedOn={data.printedOn}
      pageNumber={1}
      pageCount={2}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 print:grid-cols-4">
        <SummaryCell
          label="앞으로 필요한 현금"
          value={formatWon(data.totalCashNeeded)}
        />
        <SummaryCell
          label="잔금 필요 현금"
          value={formatWon(Math.max(data.balance.cashNeeded, 0))}
        />
        <SummaryCell
          label="잔금일"
          value={dateWithDday(data.basics.balanceDate, data.balanceDday)}
        />
        <SummaryCell
          label="이사일"
          value={dateWithDday(data.basics.moveInDate, data.moveInDday)}
        />
      </div>

      <div data-print-block>
        <PrintSectionTitle>1. 잔금 계산</PrintSectionTitle>
        <table className={PRINT_TABLE_CLASS}>
          <thead>
            <tr>
              <th scope="col">구분</th>
              <th scope="col">주요 항목</th>
              <th scope="col" className="text-right">
                합계
              </th>
            </tr>
          </thead>
          <tbody>
            {BALANCE_GROUPS.map(group => {
              const items = data.balanceGroups[group.id];
              const total = items.reduce((sum, item) => sum + item.amount, 0);

              return (
                <tr key={group.id}>
                  <td className="whitespace-nowrap">
                    {group.marker} {group.title}
                  </td>
                  <td className="text-slate">
                    {items
                      .filter(item => item.label)
                      .map(item => item.label)
                      .join(', ') || '-'}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatWon(total)}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td colSpan={2} className="font-semibold">
                납부할 잔금 (① − ②)
              </td>
              <td className="text-right font-semibold tabular-nums">
                {formatWon(data.balance.balanceDue)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="font-bold">
                잔금 필요 현금 (③ − ④)
              </td>
              <td className="text-right font-bold tabular-nums">
                {formatWon(data.balance.cashNeeded)}
              </td>
            </tr>
          </tbody>
        </table>
        {data.balance.hasMismatch ? (
          <p className="mt-1 text-xs">
            확인 필요: ③ 앞으로 낼 금액이 ①−②와{' '}
            {formatWon(Math.abs(data.balance.mismatchAmount))} 다릅니다.
          </p>
        ) : null}
        {upcomingAccounts.length > 0 ? (
          <table className={`${PRINT_TABLE_CLASS} mt-2 wrap-anywhere`}>
            <caption className="pb-1 text-left text-xs text-slate">
              ③ 앞으로 낼 금액의 납부 계좌 · {accountNote}
            </caption>
            <thead>
              <tr>
                <th scope="col">항목</th>
                <th scope="col">은행</th>
                <th scope="col">계좌·송금 정보</th>
                <th scope="col" className="text-right">
                  금액
                </th>
              </tr>
            </thead>
            <tbody>
              {upcomingAccounts.map(item => (
                <tr key={item.id}>
                  <td>{item.label || '-'}</td>
                  <td>{item.bank || '-'}</td>
                  <td>
                    <span className="tabular-nums" data-balance-account>
                      {maskAccountNumber(
                        item.accountNumber,
                        options.accountMode
                      ) || '-'}
                    </span>
                    {item.accountHolder || item.depositorName ? (
                      <div className="flex flex-wrap gap-x-3 text-xs">
                        {item.accountHolder ? (
                          <span>
                            <span className="text-slate">예금주</span>{' '}
                            {item.accountHolder}
                          </span>
                        ) : null}
                        {item.depositorName ? (
                          <span>
                            <span className="text-slate">입금자명</span>{' '}
                            {item.depositorName}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatWon(item.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>

      <div data-print-block>
        <PrintSectionTitle
          meta={`· 실행일 ${data.basics.balanceDate ? formatShortDate(data.basics.balanceDate) : '미정'} · ${accountNote}`}
        >
          2. 대출 실행일 납부 내역
        </PrintSectionTitle>
        {data.payments.length === 0 ? (
          <p className="text-slate">등록한 납부 건이 없습니다.</p>
        ) : (
          <table className={PRINT_TABLE_CLASS}>
            <thead>
              <tr>
                <th scope="col">항목</th>
                <th scope="col">은행</th>
                <th scope="col">계좌</th>
                <th scope="col" className="text-right">
                  금액
                </th>
                <th scope="col" className="w-12 text-center">
                  확인
                </th>
              </tr>
            </thead>
            <tbody>
              {data.payments.map(payment => (
                <tr key={payment.id}>
                  <td>
                    {payment.label || '-'}
                    {payment.payer === 'self' ? (
                      <span className="text-xs text-slate"> (내 부담)</span>
                    ) : null}
                  </td>
                  <td>{payment.bank || '-'}</td>
                  <td className="tabular-nums" data-account>
                    {maskAccountNumber(
                      payment.accountNumber,
                      options.accountMode
                    ) || '-'}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatWon(payment.amount)}
                  </td>
                  <td className="text-center">
                    <PrintCheckBox
                      checked={payment.confirmed}
                      label={payment.label || '납부 건'}
                    />
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={3} className="font-semibold">
                  대출 신청 금액 / 내 부담 금액
                </td>
                <td
                  colSpan={2}
                  className="text-right font-semibold tabular-nums"
                >
                  {formatWon(data.paymentSummary.loanAmount)} /{' '}
                  {formatWon(data.paymentSummary.selfAmount)}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      <div data-print-block>
        <PrintSectionTitle
          meta={`· 완료 ${data.costSummary.doneCount}/${data.costSummary.totalCount}`}
        >
          3. 부대비용
        </PrintSectionTitle>
        {costs.length === 0 ? (
          <p className="text-slate">표시할 부대비용이 없습니다.</p>
        ) : (
          <table className={PRINT_TABLE_CLASS}>
            <thead>
              <tr>
                <th scope="col">항목</th>
                <th scope="col" className="text-right">
                  예상
                </th>
                <th scope="col" className="text-right">
                  실제
                </th>
                <th scope="col" className="w-12 text-center">
                  완료
                </th>
              </tr>
            </thead>
            <tbody>
              {costs.map(cost => (
                <tr key={cost.id}>
                  <td>
                    {cost.label || '-'}
                    {cost.memo ? (
                      <span className="text-xs text-slate"> · {cost.memo}</span>
                    ) : null}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatWon(cost.estimated)}
                  </td>
                  <td className="text-right tabular-nums">
                    {cost.actual > 0 ? formatWon(cost.actual) : '-'}
                  </td>
                  <td className="text-center">
                    <PrintCheckBox
                      checked={cost.done}
                      label={cost.label || '부대비용'}
                    />
                  </td>
                </tr>
              ))}
              <tr>
                <td className="font-semibold">합계 / 남은 금액</td>
                <td className="text-right font-semibold tabular-nums">
                  {formatWon(data.costSummary.totalEstimated)}
                </td>
                <td
                  colSpan={2}
                  className="text-right font-semibold tabular-nums"
                >
                  {formatWon(data.costSummary.unpaidAmount)}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </PrintPageFrame>
  );
}
