import type { RefinanceComparison, RefinanceInput } from '../public.ts';
import { formatRatePercent, formatThousandWon } from './format.ts';

interface Insight {
  title: string;
  figure: string;
  note: string;
}

function describeWaiting(comparison: RefinanceComparison): Insight | null {
  const { waitMonths, firstMonthSavingWon, monthlyFeeDropWon } = comparison;
  if (waitMonths === 0 || firstMonthSavingWon <= 0) return null;
  const extraWon = firstMonthSavingWon - monthlyFeeDropWon;
  const amount = formatThousandWon(extraWon);
  return {
    title: '수수료가 줄기를 기다리면',
    figure:
      amount === formatThousandWon(0)
        ? '차이가 거의 없어요'
        : `한 달에 ${amount} ${extraWon > 0 ? '더' : '덜'} 들어요`,
    note: `한 달마다 수수료는 ${formatThousandWon(monthlyFeeDropWon)} 줄고, 지금 대출의 이자는 ${formatThousandWon(firstMonthSavingWon)} 더 내요.`,
  };
}

function describeCeiling(
  input: RefinanceInput,
  years: number,
  rateCeiling: number | null
): Insight {
  const title = `${years}년 안에 비용을 돌려받는 금리`;
  if (rateCeiling === null)
    return {
      title,
      figure: '없어요',
      note: `새 금리가 0%여도 ${years}년 안에는 돌려받지 못해요.`,
    };
  return {
    title,
    figure: `${formatRatePercent(rateCeiling)} 이하`,
    note: `은행에서 금리를 받을 때 기준으로 볼 수 있어요. 제안받은 금리는 ${formatRatePercent(input.newRatePercent)}예요.`,
  };
}

/** 언제, 몇 %에 옮길지 정할 때 쓰는 두 숫자 */
export function RefinanceInsights({
  input,
  comparison,
  years,
  rateCeiling,
}: {
  input: RefinanceInput;
  comparison: RefinanceComparison;
  years: number;
  rateCeiling: number | null;
}) {
  const insights = [
    describeCeiling(input, years, rateCeiling),
    describeWaiting(comparison),
  ].filter(insight => insight !== null);

  return (
    <div className="flex min-w-0 flex-col gap-12">
      {insights.map(({ title, figure, note }) => (
        <section key={title} className="flex flex-col gap-1.5">
          <h3 className="text-[15px] font-bold break-keep">{title}</h3>
          <p className="text-[1.75rem] leading-tight font-extrabold tracking-tight break-keep tabular-nums">
            {figure}
          </p>
          <p className="text-sm leading-relaxed break-keep text-muted-foreground">
            {note}
          </p>
        </section>
      ))}
    </div>
  );
}
