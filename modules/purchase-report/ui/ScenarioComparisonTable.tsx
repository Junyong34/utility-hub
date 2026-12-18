import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import type { PurchaseReportResult } from '../domain/report.ts';
import {
  ReportDetailSection,
  type ReportSectionDisclosure,
} from './ReportDetailSection.tsx';

export interface ScenarioComparisonTableProps extends ReportSectionDisclosure {
  report: PurchaseReportResult;
  showCrisis: boolean;
  onToggleCrisis: () => void;
}

function formatSignedWon(value: number): string {
  const prefix = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${prefix}${formatCurrencyToKoreanUnits(Math.abs(value))}`;
}

function buildSummary({
  base,
  conservative,
}: PurchaseReportResult['scenarios']) {
  const parts = [
    ['구입 후 현금', base.funds.cashGap, conservative.funds.cashGap],
    [
      '월 여유',
      base.monthlyCashflow.surplusWon,
      conservative.monthlyCashflow.surplusWon,
    ],
  ] as const;
  const answered = parts.flatMap(([label, baseWon, conservativeWon]) =>
    baseWon !== null && conservativeWon !== null
      ? [
          `${label} 기본 ${formatSignedWon(baseWon)}, 보수적 ${formatSignedWon(conservativeWon)}`,
        ]
      : []
  );

  return answered.length > 0
    ? answered.join(' · ')
    : '현금과 소득을 입력하면 두 조건을 나란히 비교해요';
}

export function ScenarioComparisonTable({
  report,
  showCrisis,
  onToggleCrisis,
  open,
  onToggle,
}: ScenarioComparisonTableProps) {
  const columns = showCrisis
    ? [
        report.scenarios.base,
        report.scenarios.conservative,
        report.scenarios.crisis,
      ]
    : [report.scenarios.base, report.scenarios.conservative];

  return (
    <ReportDetailSection
      open={open}
      onToggle={onToggle}
      title="기본 조건 vs 보수적 비교"
      summary={buildSummary(report.scenarios)}
      description="금리 상승 시나리오는 처음부터 해당 금리로 대출을 받은 경우를 비교합니다. 스트레스 DSR 심사용 가산금리는 실제 월 납입금에 더하지 않습니다."
      action={
        <Button
          type="button"
          size="xs"
          variant={showCrisis ? 'secondary' : 'outline'}
          className="print:hidden"
          onClick={onToggleCrisis}
        >
          {showCrisis ? '위기 조건 숨기기' : '위기 조건(+2%p) 함께 보기'}
        </Button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-hairline-soft text-muted-foreground">
              <th className="py-2 pr-3 font-medium">항목</th>
              {columns.map(col => (
                <th
                  key={col.preset.id}
                  className="min-w-[140px] py-2 pr-3 font-semibold text-foreground"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.preset.label}</span>
                    {col.preset.id === 'conservative' ? (
                      <Badge variant="cream" className="text-[10px]">
                        기본 비교
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                    금리 {col.appliedAnnualRate.toFixed(1)}% · 예비비{' '}
                    {col.preset.contingencyRatio}%
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft">
            <tr>
              <td className="py-2.5 pr-3 text-muted-foreground">
                구입·입주 후 현금 여유
              </td>
              {columns.map(col => (
                <td
                  key={col.preset.id}
                  className="py-2.5 pr-3 font-semibold text-foreground"
                >
                  {col.funds.cashGap === null
                    ? '보유 현금 입력 필요'
                    : formatSignedWon(col.funds.cashGap)}
                  {col.funds.contingencyDeltaFromBaseWon !== 0 ? (
                    <p className="text-[11px] font-normal text-muted-foreground">
                      예비비 증가{' '}
                      {formatSignedWon(col.funds.contingencyDeltaFromBaseWon)}
                    </p>
                  ) : null}
                  {col.cashflowTimeline.status === 'calculated' &&
                  col.cashflowTimeline.firstShortageDate &&
                  col.cashflowTimeline.lowestBalanceWon !== null &&
                  col.cashflowTimeline.lowestBalanceWon < 0 &&
                  (col.funds.cashGap === null ||
                    col.funds.cashGap >= 0 ||
                    col.cashflowTimeline.lowestBalanceWon <
                      col.funds.cashGap) ? (
                    <p className="text-[11px] font-medium text-destructive">
                      일정 중 최저{' '}
                      {formatSignedWon(col.cashflowTimeline.lowestBalanceWon)} (
                      {col.cashflowTimeline.firstShortageDate})
                    </p>
                  ) : null}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 text-muted-foreground">
                첫 달 대출 원리금
              </td>
              {columns.map(col => (
                <td key={col.preset.id} className="py-2.5 pr-3 font-medium">
                  {formatCurrencyToKoreanUnits(
                    col.loanSchedule.firstMonthPaymentWon
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    원금{' '}
                    {formatCurrencyToKoreanUnits(
                      col.loanSchedule.firstMonthPrincipalWon
                    )}{' '}
                    + 이자{' '}
                    {formatCurrencyToKoreanUnits(
                      col.loanSchedule.firstMonthInterestWon
                    )}
                  </p>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 text-muted-foreground">
                입주 후 월 여유
              </td>
              {columns.map(col => (
                <td
                  key={col.preset.id}
                  className="py-2.5 pr-3 font-semibold text-foreground"
                >
                  {col.monthlyCashflow.surplusWon === null
                    ? report.missingMonthlyFields.length > 0
                      ? `${report.missingMonthlyFields.join(', ')} 입력 필요`
                      : '소득·생활비 입력 필요'
                    : formatSignedWon(col.monthlyCashflow.surplusWon)}
                  {col.preset.id !== 'base' &&
                  col.monthlyCashflow.surplusWon !== null ? (
                    <p className="text-[11px] font-normal text-muted-foreground">
                      금리{' '}
                      {formatSignedWon(
                        col.monthlyCashflow.rateDeltaFromBaseWon
                      )}{' '}
                      / 소득{' '}
                      {formatSignedWon(
                        col.monthlyCashflow.incomeDeltaFromBaseWon
                      )}{' '}
                      / 생활비{' '}
                      {formatSignedWon(
                        col.monthlyCashflow.livingCostDeltaFromBaseWon
                      )}
                    </p>
                  ) : null}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 text-muted-foreground">
                총이자 (만기까지 유지 시)
              </td>
              {columns.map(col => (
                <td key={col.preset.id} className="py-2.5 pr-3">
                  {formatCurrencyToKoreanUnits(
                    col.loanSchedule.totalInterestWon
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </ReportDetailSection>
  );
}
