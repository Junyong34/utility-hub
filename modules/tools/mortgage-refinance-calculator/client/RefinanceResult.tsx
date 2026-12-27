'use client';

import dynamic from 'next/dynamic';
import { addMonths, format, parseISO } from 'date-fns';
import { useSettledText } from '@/shared/client/use-settled-text';
import { cn } from '@/shared/ui/class-names';
import {
  ONLINE_SWITCHING_MONTHS,
  getExitFees,
  rankChoices,
  type RefinanceChoice,
  type RefinanceComparison,
  type RefinanceInput,
} from '../public.ts';
import {
  formatDuration,
  formatSavingWon,
  formatThousandWon,
  formatWon,
  roundToManWon,
} from '../ui.ts';
import { PeriodScrubber } from './PeriodScrubber.tsx';

const SavingTrendChart = dynamic(
  () => import('./SavingTrendChart.tsx').then(m => m.SavingTrendChart),
  { ssr: false, loading: () => <div className="h-60 w-full sm:h-72" /> }
);

const SIDES: Record<RefinanceChoice['kind'], string> = {
  now: '지금 갈아타는 쪽',
  wait: '기다렸다 갈아타는 쪽',
  keep: '유지하는 쪽',
};
/** 비용 순서가 바뀌어도 줄의 자리는 그대로 둔다. */
const ROW_ORDER: readonly RefinanceChoice['kind'][] = ['now', 'wait', 'keep'];
/** 이보다 작은 수수료는 만 원으로 반올림하면 0원이라 알리지 않는다. */
const MIN_SHOWN_WON = 5_000;

function describeRecovery(comparison: RefinanceComparison, costWon: number) {
  const { recoveryMonth, maxYears, firstMonthSavingWon } = comparison;
  if (recoveryMonth === null)
    return {
      lead: `갈아타는 비용 ${formatWon(costWon)}을`,
      figure: `${maxYears}년 안에`,
      rest: '돌려받지 못해요',
      note:
        firstMonthSavingWon > 0
          ? '줄어드는 이자보다 갈아타는 비용이 더 커요.'
          : '새 금리가 지금 금리보다 낮지 않아 이자가 줄지 않아요.',
    };
  if (costWon < MIN_SHOWN_WON)
    return {
      lead: '갈아타는 비용이 없어서',
      figure: '첫 달부터',
      rest: '적게 들어요',
      note: '두 금리가 그대로면 지금 갈아타는 쪽이 유지보다 적게 들어요.',
    };
  return {
    lead: `갈아타는 비용 ${formatWon(costWon)}을 돌려받는 데`,
    figure: formatDuration(recoveryMonth),
    rest: '걸려요',
    note: '새 대출을 그보다 오래 쓰면 지금 갈아타는 쪽이 유지보다 적게 들어요.',
  };
}

function describeInterest(savingWon: number): string {
  const text = formatThousandWon(savingWon);
  if (text === formatThousandWon(0)) return '같아요';
  return `${text} ${savingWon > 0 ? '줄어요' : '늘어요'}`;
}

function describeExit(input: RefinanceInput, years: number): string | null {
  const { keepWon, nowWon } = getExitFees(input, years * 12);
  if (nowWon < MIN_SHOWN_WON) return null;
  const keep =
    keepWon < MIN_SHOWN_WON
      ? '유지했다면 없어요'
      : `유지했다면 약 ${formatWon(keepWon)}이에요`;
  return `${years}년 뒤에 집을 팔아 모두 갚으면 중도상환수수료를 더 내요. 새 대출의 수수료 조건이 같다면 지금 갈아탄 경우 약 ${formatWon(nowWon)}, ${keep}.`;
}

interface RefinanceResultProps {
  input: RefinanceInput;
  comparison: RefinanceComparison;
  isSwitchingCostEstimated: boolean;
  years: number;
  onYearsChange: (years: number) => void;
}

export function RefinanceResult({
  input,
  comparison,
  isSwitchingCostEstimated,
  years,
  onYearsChange,
}: RefinanceResultProps) {
  const {
    waitMonths,
    monthsUntilOnlineSwitching,
    prepaymentFeeWon,
    firstMonthSavingWon,
  } = comparison;
  const recovery = describeRecovery(
    comparison,
    // 아래에 따로 보여 주는 두 금액을 더한 값과 맞춘다.
    roundToManWon(prepaymentFeeWon) + roundToManWon(input.switchingCostsWon)
  );
  const { choices, isClose } = rankChoices(comparison, years * 12);
  const [first, second] = choices;
  const verdict = isClose
    ? `${SIDES[first.kind]}과 ${SIDES[second.kind]}의 차이가 50만원보다 작아요.`
    : `입력한 조건으로는 ${SIDES[first.kind]}이 가장 적게 계산돼요.`;
  const waitName = `${formatDuration(waitMonths)} 뒤 갈아타기`;
  const names: Record<RefinanceChoice['kind'], string> = {
    now: '지금 갈아타기',
    wait: waitName,
    keep: '그대로 유지',
  };
  const widest = Math.max(1, ...choices.map(c => Math.abs(c.savingWon)));
  const exitText = describeExit(input, years);
  const announcement = useSettledText(
    `${recovery.lead} ${recovery.figure} ${recovery.rest}. ${years}년 뒤까지 비교하면 ${verdict}`
  );
  const facts = [
    {
      name:
        input.freeRepaymentPercent > 0 && prepaymentFeeWon > 0
          ? `중도상환수수료 (${input.freeRepaymentPercent}% 면제)`
          : '중도상환수수료',
      value: prepaymentFeeWon > 0 ? formatWon(prepaymentFeeWon) : '없음',
    },
    {
      name: '새 대출 비용',
      value: `${isSwitchingCostEstimated ? '약 ' : ''}${formatWon(input.switchingCostsWon)}`,
    },
    { name: '첫 달 이자', value: describeInterest(firstMonthSavingWon) },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-10 sm:gap-12">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {monthsUntilOnlineSwitching > 0 ? (
        <div className="flex flex-col gap-1 rounded-lg bg-cream p-4 break-keep">
          <p className="text-[15px] font-bold">
            온라인으로는{' '}
            {format(
              addMonths(parseISO(input.loanDate), ONLINE_SWITCHING_MONTHS),
              'yyyy년 M월 d일'
            )}
            부터 갈아탈 수 있어요
          </p>
          <p className="text-sm leading-relaxed">
            대출받은 지 {ONLINE_SWITCHING_MONTHS}개월이 지나야 해요. 아래는 지금
            갈아탈 수 있다고 볼 때의 결과예요.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5 break-keep">
          <p className="font-medium">{recovery.lead}</p>
          <h3
            data-testid="recovery"
            className="text-[2.5rem] leading-[1.15] font-extrabold tracking-tight sm:text-[3.25rem]"
          >
            <span className="text-primary-deep">{recovery.figure}</span>{' '}
            {recovery.rest}
          </h3>
          <p className="leading-relaxed text-muted-foreground">
            {recovery.note}
          </p>
        </div>
        <dl className="grid gap-2.5 sm:grid-cols-3 sm:gap-6">
          {facts.map(({ name, value }) => (
            <div
              key={name}
              className="flex items-baseline justify-between gap-3 sm:flex-col sm:justify-start sm:gap-0.5"
            >
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="font-bold tabular-nums sm:text-lg">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <h3 className="text-[15px] font-bold">유지할 때와 비용 차이</h3>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-[3px] w-5 rounded-full bg-primary"
            />
            지금 갈아타기
          </li>
          {waitMonths > 0 ? (
            <li className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="w-5 border-t-2 border-dotted border-slate"
              />
              {waitName}
            </li>
          ) : null}
        </ul>
        <div>
          <SavingTrendChart
            months={comparison.months}
            selectedMonth={years * 12}
            recoveryMonth={comparison.recoveryMonth}
          />
          <PeriodScrubber
            years={years}
            maxYears={comparison.maxYears}
            onChange={onYearsChange}
          />
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">{years}년 뒤까지 비교</p>
          <h3
            data-testid="verdict"
            className="text-xl font-bold tracking-tight break-keep"
          >
            {verdict}
          </h3>
        </div>
        <ul className="flex flex-col gap-5">
          {ROW_ORDER.flatMap(kind => {
            const choice = choices.find(item => item.kind === kind);
            if (!choice) return [];
            const { savingWon, costWon } = choice;
            const isLess = savingWon > 0;
            return (
              <li key={kind} className="flex flex-col gap-1.5">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{names[kind]}</span>
                  <span
                    className={cn(
                      'text-lg font-bold tracking-tight tabular-nums sm:text-xl',
                      kind === 'keep' && 'text-muted-foreground',
                      kind === 'now' && isLess && 'text-primary-deep'
                    )}
                  >
                    {kind === 'keep' ? '기준' : formatSavingWon(savingWon)}
                  </span>
                </p>
                {kind === 'keep' ? null : (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-2 rounded-full',
                      !isLess && 'bg-hairline-strong',
                      isLess && (kind === 'now' ? 'bg-primary' : 'bg-slate')
                    )}
                    style={{
                      width: `${(Math.abs(savingWon) / widest) * 100}%`,
                    }}
                  />
                )}
                <span className="text-[13px] text-muted-foreground tabular-nums">
                  이자와 비용 {formatWon(costWon)}
                </span>
              </li>
            );
          })}
        </ul>
        {exitText ? (
          <p className="text-sm leading-relaxed break-keep text-muted-foreground">
            {exitText}
          </p>
        ) : null}
      </div>
    </div>
  );
}
