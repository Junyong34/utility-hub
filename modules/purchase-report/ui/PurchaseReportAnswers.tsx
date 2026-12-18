import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import type { PurchaseReportResult } from '../domain/report.ts';

function formatSigned(won: number): string {
  return `${won >= 0 ? '+' : ''}${formatCurrencyToKoreanUnits(won)}`;
}

/** 좁은 하단 바에서는 만원 단위로 반올림한다. 1만원 미만은 그대로 보여준다. */
function formatCompact(won: number): string {
  return formatCurrencyToKoreanUnits(
    Math.abs(won) < 10_000 ? won : Math.round(won / 10_000) * 10_000
  );
}

function PendingAnswer({
  testId,
  requiredInputs,
  onRequestInput,
}: {
  testId: string;
  requiredInputs: readonly string[];
  onRequestInput: (label: string) => void;
}) {
  const nextInput = requiredInputs[0];

  return (
    <div data-testid={testId} className="mt-1 space-y-2">
      <p className="text-sm text-muted-foreground">
        입력하면 보여요
        {requiredInputs.length > 1
          ? ` (필요한 입력: ${requiredInputs.join(', ')})`
          : null}
      </p>
      {nextInput ? (
        <Button
          type="button"
          size="xs"
          variant="outline"
          className="print:hidden"
          onClick={() => onRequestInput(nextInput)}
        >
          {nextInput} 입력하기
        </Button>
      ) : null}
    </div>
  );
}

export interface PurchaseReportAnswersProps {
  report: PurchaseReportResult;
  /** 어떤 집과 대출을 기준으로 계산했는지 보여주는 한 줄 */
  basis: string;
  onRequestInput: (label: string) => void;
}

/** 사용자가 알고 싶은 세 가지 답. 입력하는 동안 옆에 계속 보인다. */
export function PurchaseReportAnswers({
  report,
  basis,
  onRequestInput,
}: PurchaseReportAnswersProps) {
  const headingId = React.useId();
  const base = report.scenarios.base;
  const { cashGap } = base.funds;
  const { surplusWon } = base.monthlyCashflow;

  return (
    <Card role="region" aria-labelledby={headingId} className="gap-4">
      <CardHeader>
        <CardTitle className="text-lg">
          <h2 id={headingId}>지금까지의 답</h2>
        </CardTitle>
        <p className="text-xs text-muted-foreground">{basis}</p>
      </CardHeader>
      <CardContent className="divide-y divide-hairline-soft">
        <div className="pb-4">
          <h3 className="text-sm font-medium text-foreground">
            집을 산 뒤 남는 현금
          </h3>
          {cashGap === null || base.availableCashBeforeBalanceWon === null ? (
            <PendingAnswer
              testId="summary-cash-gap-pending"
              requiredInputs={['보유 현금']}
              onRequestInput={onRequestInput}
            />
          ) : (
            <>
              <p
                data-testid="summary-cash-gap"
                className="mt-1 text-xl font-bold text-foreground"
              >
                {formatSigned(cashGap)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {cashGap < 0 ? '이만큼 부족해요 · ' : ''}쓸 수 있는 현금{' '}
                {formatCurrencyToKoreanUnits(
                  base.availableCashBeforeBalanceWon
                )}
              </p>
              {report.expectedInflow.summaryExclusionNote ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {report.expectedInflow.summaryExclusionNote}
                </p>
              ) : null}
              {base.cashflowTimeline.status === 'calculated' &&
              base.cashflowTimeline.firstShortageDate &&
              base.cashflowTimeline.lowestBalanceWon !== null &&
              base.cashflowTimeline.lowestBalanceWon < 0 &&
              (cashGap >= 0 ||
                base.cashflowTimeline.lowestBalanceWon < cashGap) ? (
                <p
                  data-testid="summary-interim-shortage"
                  className="mt-1 text-xs font-medium text-destructive"
                >
                  일정 중 {base.cashflowTimeline.firstShortageDate} 최초 부족 ·
                  최저 {formatSigned(base.cashflowTimeline.lowestBalanceWon)}
                </p>
              ) : null}
            </>
          )}
        </div>

        <div className="py-4">
          <h3 className="text-sm font-medium text-foreground">
            입주 후 매달 남는 돈
          </h3>
          {surplusWon === null ? (
            <PendingAnswer
              testId="summary-monthly-surplus-pending"
              requiredInputs={report.missingMonthlyFields}
              onRequestInput={onRequestInput}
            />
          ) : (
            <>
              <p
                data-testid="summary-monthly-surplus"
                className="mt-1 text-xl font-bold text-foreground"
              >
                {formatSigned(surplusWon)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                첫 달 원리금{' '}
                {formatCurrencyToKoreanUnits(
                  base.loanSchedule.firstMonthPaymentWon
                )}
              </p>
            </>
          )}
        </div>

        <div className="pt-4">
          <h3 className="text-sm font-medium text-foreground">
            대출 가능 금액 (추정)
          </h3>
          {base.mortgageLimit ? (
            <>
              <p
                data-testid="summary-mortgage-limit"
                className="mt-1 text-xl font-bold text-foreground"
              >
                {formatCurrencyToKoreanUnits(
                  base.mortgageLimit.commitmentAmount
                )}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                한도를 정한 기준: {base.mortgageLimit.blockingReasonLabel}
              </p>
            </>
          ) : report.policyScope.mortgageLimitHoldReason === null ? (
            <PendingAnswer
              testId="summary-mortgage-limit-pending"
              requiredInputs={
                report.missingLimitFields.length > 0
                  ? report.missingLimitFields
                  : ['심사용 연소득']
              }
              onRequestInput={onRequestInput}
            />
          ) : (
            <>
              <p
                data-testid="summary-mortgage-limit-held"
                className="mt-1 text-base font-bold text-foreground"
              >
                한도 판정 보류
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {report.policyScope.mortgageLimitHoldReason}
              </p>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export interface PurchaseReportAnswerBarProps {
  report: PurchaseReportResult;
  onShowAnswers: () => void;
}

/** 좁은 화면에서 같은 세 가지 답을 하단에 고정한다. */
export function PurchaseReportAnswerBar({
  report,
  onShowAnswers,
}: PurchaseReportAnswerBarProps) {
  const { funds, monthlyCashflow, mortgageLimit } = report.scenarios.base;
  const pending = '입력 전';
  const answers = [
    {
      label: '남는 현금',
      value: funds.cashGap === null ? pending : formatCompact(funds.cashGap),
    },
    {
      label: '매달 남는 돈',
      value:
        monthlyCashflow.surplusWon === null
          ? pending
          : formatCompact(monthlyCashflow.surplusWon),
    },
    {
      label: '대출 가능',
      value: mortgageLimit
        ? formatCompact(mortgageLimit.commitmentAmount)
        : report.policyScope.mortgageLimitHoldReason === null
          ? pending
          : '판정 보류',
    },
  ];

  return (
    <div
      data-testid="report-answer-bar"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-canvas pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
    >
      <button
        type="button"
        onClick={onShowAnswers}
        className="mx-auto flex w-full max-w-[72rem] cursor-pointer items-center gap-2 px-4 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-6"
      >
        <span className="grid min-w-0 flex-1 grid-cols-3 gap-2">
          {answers.map(answer => (
            <span key={answer.label} className="min-w-0">
              <span className="block text-xs text-muted-foreground">
                {answer.label}
              </span>{' '}
              <span
                className={
                  answer.value === pending
                    ? 'block text-sm text-muted-foreground'
                    : 'block text-sm font-bold break-keep text-foreground'
                }
              >
                {answer.value}
              </span>
            </span>
          ))}
        </span>
        <span className="sr-only">답 자세히 보기</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
      </button>
    </div>
  );
}
