import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/shared/ui/collapsible';
import type { RepaymentMethod, MonthlyScheduleItem } from '../public.ts';
import { LoanResultCard } from '../ui.ts';
import { currencyFormatter } from '../ui/display-formatting.ts';
import { ShareButton } from './ShareButton.tsx';

interface LoanResultsViewProps {
  result: {
    months: number;
    monthlyPayment: number;
    totalInterest: number;
    totalPayment: number;
    schedule?: MonthlyScheduleItem[];
  };
  principal: string;
  annualRate: string;
  method: RepaymentMethod;
  shareUrl: string;
}

export function LoanResultsView({
  result,
  principal,
  annualRate,
  method,
  shareUrl,
}: LoanResultsViewProps) {
  const schedule = useMemo(() => result.schedule || [], [result.schedule]);
  const [yearlyOpen, setYearlyOpen] = useState(false);
  const [monthlyOpen, setMonthlyOpen] = useState(false);

  const yearlyData = useMemo(() => {
    const grouped: Record<number, MonthlyScheduleItem[]> = {};
    schedule.forEach((item: MonthlyScheduleItem) => {
      if (!grouped[item.year]) {
        grouped[item.year] = [];
      }
      grouped[item.year].push(item);
    });
    return Object.entries(grouped).map(([year, items]) => ({
      year: parseInt(year),
      items,
      yearlyPayment: items.reduce((sum, item) => sum + item.monthlyPayment, 0),
      yearlyPrincipal: items.reduce((sum, item) => sum + item.principal, 0),
      yearlyInterest: items.reduce((sum, item) => sum + item.interest, 0),
    }));
  }, [schedule]);

  return (
    <div className="space-y-6 pb-6">
      <LoanResultCard
        result={result}
        principal={principal}
        annualRate={annualRate}
        method={method}
        action={
          <ShareButton
            variant="outline"
            size="sm"
            showLabel={false}
            url={shareUrl}
          />
        }
      />

      {/* 년도별 상환 현황 */}
      <Collapsible open={yearlyOpen} onOpenChange={setYearlyOpen}>
        <div className="rounded-lg border">
          <CollapsibleTrigger className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">년도별 상환 현황</span>
              <span className="text-xs text-muted-foreground">
                ({yearlyData.length}년)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ChevronDown
                className={`w-4 h-4 transition-transform ${yearlyOpen ? 'rotate-180' : ''}`}
              />
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="space-y-2 p-4">
              {yearlyData.map(year => (
                <div
                  key={year.year}
                  className="rounded-lg border bg-card p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">{year.year}년</p>
                    <p className="text-sm text-muted-foreground">
                      {year.items.length}개월
                    </p>
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-2 text-xs wrap-anywhere">
                    <div>
                      <p className="text-muted-foreground">납부액</p>
                      <p className="font-semibold">
                        {currencyFormatter.format(year.yearlyPayment)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">원금</p>
                      <p className="font-semibold">
                        {currencyFormatter.format(year.yearlyPrincipal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">이자</p>
                      <p className="font-semibold">
                        {currencyFormatter.format(year.yearlyInterest)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>

      {/* 월별 상세 계획 */}
      <Collapsible open={monthlyOpen} onOpenChange={setMonthlyOpen}>
        <div className="rounded-lg border">
          <CollapsibleTrigger className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">월별 상환 계획</span>
              <span className="text-xs text-muted-foreground">
                ({schedule.length}개월)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ChevronDown
                className={`w-4 h-4 transition-transform ${monthlyOpen ? 'rotate-180' : ''}`}
              />
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="p-4">
              <p className="mb-2 text-xs text-muted-foreground sm:hidden">
                표를 좌우로 밀어 전체 금액을 확인하세요.
              </p>
              <div
                className="overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="월별 내역"
              >
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-start py-2 px-2 font-medium text-muted-foreground">
                        월
                      </th>
                      <th className="text-end py-2 px-2 font-medium text-muted-foreground">
                        상환액
                      </th>
                      <th className="text-end py-2 px-2 font-medium text-muted-foreground">
                        원금
                      </th>
                      <th className="text-end py-2 px-2 font-medium text-muted-foreground">
                        이자
                      </th>
                      <th className="text-end py-2 px-2 font-medium text-muted-foreground">
                        잔액
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((item: MonthlyScheduleItem, idx: number) => (
                      <tr key={idx} className="border-b hover:bg-muted/50">
                        <td className="py-2 px-2">
                          {item.year}년 {item.month}월
                        </td>
                        <td className="text-end py-2 px-2">
                          {currencyFormatter.format(item.monthlyPayment)}
                        </td>
                        <td className="text-end py-2 px-2">
                          {currencyFormatter.format(item.principal)}
                        </td>
                        <td className="text-end py-2 px-2">
                          {currencyFormatter.format(item.interest)}
                        </td>
                        <td className="text-end py-2 px-2 font-medium">
                          {currencyFormatter.format(item.remainingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </div>
  );
}
