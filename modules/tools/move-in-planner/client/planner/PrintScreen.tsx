'use client';

import { useMemo, useState } from 'react';
import { PrinterIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Label } from '@/shared/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import {
  buildDashboardSummary,
  buildTimeline,
  formatFullDate,
  getUpcomingEntries,
  type AccountDisplayMode,
} from '../../public';
import { PrintAmountsPage } from '../../ui/print/PrintAmountsPage';
import { PrintSchedulePage } from '../../ui/print/PrintSchedulePage';
import type { PrintOptions, PrintReportData } from '../../ui/print/print-types';
import { PlannerScreenIntro } from './PlannerScreenIntro';
import { usePlanner } from './PlannerProvider';

/** A4 세로 보고서. 브라우저 기본 인쇄(window.print)만 사용한다. */
export function PrintScreen() {
  const { state, today } = usePlanner();
  const [options, setOptions] = useState<PrintOptions>({
    accountMode: 'last4',
    hideCompleted: false,
    remainingOnly: false,
  });

  const data = useMemo<PrintReportData>(() => {
    const summary = buildDashboardSummary(state, today);
    const timeline = buildTimeline(state);
    const remaining = getUpcomingEntries(timeline, today).filter(
      entry => !entry.done
    );

    return {
      unitLabel: state.basics.unitLabel,
      printedOn: formatFullDate(today),
      basics: state.basics,
      balanceGroups: state.balance.groups,
      balance: summary.balance,
      totalCashNeeded: summary.totalCashNeeded,
      balanceDday: summary.balanceDday,
      moveInDday: summary.moveInDday,
      payments: state.payments,
      paymentSummary: summary.payments,
      costs: state.costs,
      costSummary: summary.costs,
      timeline: options.remainingOnly
        ? getUpcomingEntries(timeline, today)
        : timeline,
      totalTimelineCount: timeline.length,
      remainingTimelineCount: remaining.length,
      overlapDays: summary.overlapDays,
      checklist: summary.checklist,
      checklistMemo: state.checklist.memo,
    };
  }, [state, today, options.remainingOnly]);

  return (
    <div className="flex flex-col gap-5">
      <style>{`
        @page {
          size: A4 portrait;
          margin: 12mm;
          @bottom-center {
            content: counter(page) " / " counter(pages);
            font-size: 9pt;
          }
        }
      `}</style>
      <PlannerScreenIntro description="금액과 일정·할 일, 메모를 A4 세로로 출력해요. 내용이 길면 다음 쪽으로 이어져요." />

      <section
        aria-labelledby="print-options-title"
        className="flex flex-col gap-4 rounded-lg border border-hairline-soft bg-card px-4 py-4 print:hidden"
      >
        <h2 id="print-options-title" className="font-semibold">
          인쇄 옵션
        </h2>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">계좌번호</p>
          <ToggleGroup
            type="single"
            value={options.accountMode}
            onValueChange={value =>
              value &&
              setOptions(current => ({
                ...current,
                accountMode: value as AccountDisplayMode,
              }))
            }
            aria-label="계좌번호 표시"
            className="justify-start"
          >
            <ToggleGroupItem variant="outline" size="sm" value="last4">
              끝 4자리만
            </ToggleGroupItem>
            <ToggleGroupItem variant="outline" size="sm" value="full">
              전체 표시
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <Checkbox
              id="print-hide-completed"
              checked={options.hideCompleted}
              onCheckedChange={checked =>
                setOptions(current => ({
                  ...current,
                  hideCompleted: checked === true,
                }))
              }
            />
            <Label htmlFor="print-hide-completed">완료 항목 숨기기</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="print-remaining-only"
              checked={options.remainingOnly}
              onCheckedChange={checked =>
                setOptions(current => ({
                  ...current,
                  remainingOnly: checked === true,
                }))
              }
            />
            <Label htmlFor="print-remaining-only">남은 일정만</Label>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          완료 항목 숨기기는 부대비용·일정·할 일에 적용돼요. 납부 내역은
          은행에서 확인할 수 있게 모두 출력해요.
        </p>
        <Button
          type="button"
          className="self-start"
          onClick={() => window.print()}
        >
          <PrinterIcon aria-hidden="true" />
          인쇄하기
        </Button>
      </section>

      <div data-print-report className="flex flex-col gap-6 print:gap-0">
        <PrintAmountsPage data={data} options={options} />
        <PrintSchedulePage data={data} options={options} />
      </div>
    </div>
  );
}
