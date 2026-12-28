import { AlertTriangle, CalendarClock } from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import type { CashflowTimelineResult } from '../domain/cashflow-timeline.ts';
import {
  ReportDetailSection,
  type ReportSectionDisclosure,
} from './ReportDetailSection.tsx';

export interface CashflowTimelineCardProps extends ReportSectionDisclosure {
  timeline: CashflowTimelineResult;
  onEditSchedule?: () => void;
}

const CASH_REQUIRED_LABEL = '보유 현금 입력 필요';

function formatSignedWon(amount: number | null): string {
  if (amount === null) return CASH_REQUIRED_LABEL;
  const formatted = formatCurrencyToKoreanUnits(Math.abs(amount));
  if (amount > 0) return `+${formatted}`;
  if (amount < 0) return `−${formatted}`;
  return formatted;
}

function buildSummary(timeline: CashflowTimelineResult): string {
  switch (timeline.status) {
    case 'missing-dates':
      return '계약일·잔금일 등 일정을 입력하면 언제 부족한지 알 수 있어요';
    case 'missing-cash':
      return '보유 현금을 입력하면 언제 부족한지 알 수 있어요';
    case 'unconfirmed-order':
      return '입금 순서를 확인하면 언제 부족한지 알 수 있어요';
    case 'calculated': {
      const lowest = `최저 잔액 ${formatSignedWon(timeline.lowestBalanceWon)}`;
      return timeline.firstShortageDate
        ? `${timeline.firstShortageDate}부터 부족 · ${lowest}`
        : `일정 중 부족한 날 없음 · ${lowest}`;
    }
  }
}

export function CashflowTimelineCard({
  timeline,
  onEditSchedule,
  open,
  onToggle,
}: CashflowTimelineCardProps) {
  const isCalculated = timeline.status === 'calculated';

  return (
    <ReportDetailSection
      open={open}
      onToggle={onToggle}
      testId={`timeline-status-${timeline.status}`}
      title="날짜별 자금 일정 (현금흐름)"
      summary={buildSummary(timeline)}
      icon={
        <CalendarClock aria-hidden="true" className="size-4 text-primary" />
      }
      description="기납부액(1회 차감)과 예비비(시작 시 별도 확보)·방공제 반영 순대출 유입을 분리해 계약부터 입주까지 잔액을 추적합니다."
      action={
        onEditSchedule ? (
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="print:hidden"
            onClick={onEditSchedule}
          >
            일정·현금 수정하기
          </Button>
        ) : null
      }
      contentClassName="space-y-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-hairline-soft bg-surface p-3">
          <p className="text-xs text-muted-foreground">
            시작 가용 현금 (비상금 제외)
          </p>
          <p className="mt-1 text-base font-bold text-foreground">
            {timeline.startingCashWon === null
              ? CASH_REQUIRED_LABEL
              : formatCurrencyToKoreanUnits(timeline.startingCashWon)}
          </p>
          {timeline.paidAmountAppliedWon > 0 ? (
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              기납부{' '}
              {formatCurrencyToKoreanUnits(timeline.paidAmountAppliedWon)}원
              지출서 1회 차감
            </p>
          ) : null}
        </div>

        <div className="rounded-lg border border-hairline-soft bg-surface p-3">
          <p className="text-xs text-muted-foreground">
            부대비용 예비비 (시작 시 확보)
          </p>
          <p className="mt-1 text-base font-bold text-foreground">
            {formatCurrencyToKoreanUnits(timeline.contingencyReserveWon)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            예비비 확보 후{' '}
            {formatSignedWon(timeline.startingCashAfterContingencyWon)}
          </p>
        </div>

        <div className="rounded-lg border border-hairline-soft bg-surface p-3">
          <p className="text-xs text-muted-foreground">일정 중 최저 잔액</p>
          {isCalculated && timeline.lowestBalanceWon !== null ? (
            <>
              <p
                data-testid="timeline-lowest-balance"
                className={`mt-1 text-base font-bold ${
                  timeline.lowestBalanceWon < 0
                    ? 'text-destructive'
                    : 'text-foreground'
                }`}
              >
                {formatSignedWon(timeline.lowestBalanceWon)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {timeline.lowestBalanceDate
                  ? `${timeline.lowestBalanceDate} 기준`
                  : '계산 완료'}
              </p>
            </>
          ) : (
            <>
              <p
                data-testid="timeline-lowest-balance-pending"
                className="mt-1 text-base font-bold text-foreground"
              >
                확인 필요
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                일정·입금 순서 확인 후 산출
              </p>
            </>
          )}
        </div>

        <div className="rounded-lg border border-hairline-soft bg-surface p-3">
          <p className="text-xs text-muted-foreground">최초 부족 예상일</p>
          {isCalculated ? (
            timeline.firstShortageDate ? (
              <>
                <p
                  data-testid="timeline-first-shortage-date"
                  className="mt-1 text-base font-bold text-destructive"
                >
                  {timeline.firstShortageDate}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  해당 날짜 이전 부족 자금 보완 필요
                </p>
              </>
            ) : (
              <>
                <p
                  data-testid="timeline-first-shortage-none"
                  className="mt-1 text-base font-bold text-foreground"
                >
                  부족 구간 없음
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  최종 잔액 {formatSignedWon(timeline.endingBalanceWon)}
                </p>
              </>
            )
          ) : (
            <>
              <p
                data-testid="timeline-first-shortage-pending"
                className="mt-1 text-base font-bold text-foreground"
              >
                확인 필요
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                총액 기준 {formatSignedWon(timeline.endingBalanceWon)}
              </p>
            </>
          )}
        </div>
      </div>

      {timeline.unconfirmedChecks.length > 0 ? (
        <div
          data-testid="timeline-unconfirmed-checks"
          role="note"
          className="rounded-lg border border-beige-deep bg-cream-soft p-3 text-xs text-foreground"
        >
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle
              aria-hidden="true"
              className="size-3.5 text-primary"
            />
            {isCalculated
              ? '일정에 반영되지 않은 확인 필요 항목'
              : '날짜별 부족 시점을 확정하기 전에 확인이 필요합니다 (총액 요약만 먼저 표시)'}
          </p>
          <ul className="mt-1.5 list-disc space-y-1 ps-5 text-muted-foreground">
            {timeline.unconfirmedChecks.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {!isCalculated ? (
            <div className="mt-2.5 grid gap-2 border-t border-hairline-soft pt-2 text-[11px] sm:grid-cols-3">
              <div>
                확정 유입 합계:{' '}
                <strong className="font-semibold text-foreground">
                  {formatCurrencyToKoreanUnits(
                    timeline.totalConfirmedInflowWon
                  )}
                </strong>
                {timeline.unconfirmedInflowWon > 0
                  ? ` (미확인 ${formatCurrencyToKoreanUnits(timeline.unconfirmedInflowWon)} 제외)`
                  : ''}
              </div>
              <div>
                미납 예정 지출:{' '}
                <strong className="font-semibold text-foreground">
                  {formatCurrencyToKoreanUnits(timeline.totalPlannedOutflowWon)}
                </strong>
              </div>
              <div>
                총액 기준 과부족:{' '}
                <strong className="font-semibold text-foreground">
                  {formatSignedWon(timeline.endingBalanceWon)}
                </strong>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {isCalculated && timeline.afterBalanceInflowWon > 0 ? (
        <div
          data-testid="timeline-after-balance-note"
          role="note"
          className="rounded-lg border border-hairline-soft bg-surface p-3 text-xs text-muted-foreground"
        >
          잔금일 이후 수령 예정 자금{' '}
          <strong className="font-semibold text-foreground">
            {formatCurrencyToKoreanUnits(timeline.afterBalanceInflowWon)}
          </strong>
          은 잔금 전 가용 현금(요약)에서는 0원으로 제외하고, 일정표의 실제
          수령일에 1회만 반영해 종료 잔액이 잔금 전 기준 요약과 다를 수
          있습니다.
        </div>
      ) : null}

      {isCalculated && timeline.events.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-hairline-soft text-left text-muted-foreground">
                <th className="py-2 pe-3 font-medium">날짜</th>
                <th className="py-2 pe-3 font-medium">항목</th>
                <th className="py-2 pe-3 text-right font-medium">변동액</th>
                <th className="py-2 text-right font-medium">누적 잔액</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-soft">
              {timeline.events.map(event => (
                <tr key={event.id}>
                  <td className="py-2 pe-3 whitespace-nowrap text-muted-foreground">
                    {event.date ?? '날짜 미정'}
                  </td>
                  <td className="py-2 pe-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          event.direction === 'inflow' ? 'secondary' : 'outline'
                        }
                      >
                        {event.direction === 'inflow' ? '유입' : '지출'}
                      </Badge>
                      <span className="font-medium text-foreground">
                        {event.label}
                      </span>
                    </div>
                    {event.note ? (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {event.note}
                      </p>
                    ) : null}
                  </td>
                  <td
                    className={`py-2 pe-3 text-right font-medium whitespace-nowrap ${
                      event.direction === 'inflow'
                        ? 'text-primary-text'
                        : 'text-foreground'
                    }`}
                  >
                    {formatSignedWon(
                      event.direction === 'inflow'
                        ? event.amountWon
                        : -event.amountWon
                    )}
                  </td>
                  <td
                    className={`py-2 text-right font-semibold whitespace-nowrap ${
                      event.runningBalanceWon !== null &&
                      event.runningBalanceWon < 0
                        ? 'text-destructive'
                        : 'text-foreground'
                    }`}
                  >
                    {event.runningBalanceWon !== null
                      ? formatSignedWon(event.runningBalanceWon)
                      : '확인 필요'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </ReportDetailSection>
  );
}
