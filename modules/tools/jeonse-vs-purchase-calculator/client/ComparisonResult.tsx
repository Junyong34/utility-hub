'use client';

import { useDeferredValue, useId, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSettledText } from '@/shared/client/use-settled-text';
import { ScenarioSlider } from '@/shared/ui/scenario-slider';
import {
  BREAK_EVEN_RANGE,
  STAY_YEARS,
  TAX_BASIS_YEAR,
  compareCosts,
  findBreakEvenRate,
  type BreakEvenRate,
  type CostRow,
  type FundingPlan,
  type JeonseVsPurchaseInput,
} from '../public.ts';
import {
  ComparisonAssumptionNotes,
  CostBreakdownTable,
  formatBreakEvenRate,
  formatCost,
  formatWon,
} from '../ui.ts';

const CostTrendChart = dynamic(
  () => import('./CostTrendChart.tsx').then(module => module.CostTrendChart),
  { ssr: false, loading: () => <div className="h-64 w-full" /> }
);

const TABLE_YEARS = [2, 4, 6, 8, 10] as const;
/** 집값 상승률은 0.5%씩 바꾼다. */
const GROWTH_STEP = 0.5;
const GROWTH_STEPS = { min: -10, max: 20 } as const;
const FIRST_TIME_RELIEF_YEARS = 3;

const CARD =
  'flex min-w-0 flex-col gap-4 rounded-xl border border-hairline-soft bg-card p-4 sm:p-6';
const NOTICE =
  'rounded-lg bg-cream-soft p-4 text-sm leading-relaxed break-keep dark:bg-primary/10';

function describeBreakEven(result: BreakEvenRate, years: number): string {
  if (result.kind !== 'solved')
    return `연 −${-BREAK_EVEN_RANGE.min}%에서 ${BREAK_EVEN_RANGE.max}% 사이에서는 같아지는 지점이 없어요. 이 범위에서는 모두 ${result.kind === 'above-range' ? '전세' : '매매'} 쪽 비용이 적게 계산돼요.`;
  if (result.isLowerBound)
    return '팔 때 집값이 12억 원을 넘어 양도세를 빼고 계산했어요. 세금을 내면 실제로 같아지는 상승률은 이보다 높아요.';
  if (result.ratePercent <= -0.05)
    return `${years}년 동안 집값이 해마다 이만큼 내려도 두 비용이 같아요. 이보다 더 내리면 전세 쪽 비용이 적게 계산돼요.`;
  return '집값이 이보다 덜 오르면 전세, 더 오르면 매매 쪽 비용이 적게 계산돼요.';
}

function describeCosts({
  year,
  purchase,
  jeonse,
  isGainsTaxExcluded,
}: CostRow): string {
  const gap = purchase.costWon - jeonse.costWon;
  if (Math.abs(gap) < 10_000) return `${year}년 뒤 두 비용이 거의 같아요.`;
  return `${year}년 뒤 나오면 ${gap > 0 ? '전세' : '매매'} 쪽 비용이 ${formatWon(gap)} 적게 계산돼요.${isGainsTaxExcluded ? ' 양도세는 빼고 계산했어요.' : ''}`;
}

function describeGrowth(growthPercent: number) {
  if (growthPercent === 0)
    return { valueText: '0%', changeText: '지금 가격 그대로' };
  return growthPercent > 0
    ? { valueText: `+${growthPercent}%`, changeText: '씩 오른다면' }
    : { valueText: `−${-growthPercent}%`, changeText: '씩 내린다면' };
}

interface ComparisonResultProps {
  input: JeonseVsPurchaseInput;
  plan: FundingPlan;
}

/** 거주 기간과 집값 상승률은 이 화면에만 두고 세션과 주소에 남기지 않는다. */
export function ComparisonResult({ input, plan }: ComparisonResultProps) {
  const id = useId();
  const [years, setYears] = useState<number>(STAY_YEARS.initial);
  const [growthSteps, setGrowthSteps] = useState(0);
  const growthPercent = growthSteps * GROWTH_STEP;
  const deferredYears = useDeferredValue(years);

  const ratesByYear = useMemo(
    () =>
      TABLE_YEARS.map(tableYears => ({
        years: tableYears,
        result: findBreakEvenRate(input, tableYears),
      })),
    [input]
  );
  const breakEven = useMemo(
    () => findBreakEvenRate(input, deferredYears),
    [input, deferredYears]
  );
  const rows = useMemo(
    () => compareCosts(input, growthPercent, years),
    [input, growthPercent, years]
  );
  const exit = rows[rows.length - 1];
  const rateText =
    breakEven.kind === 'solved'
      ? `연 ${formatBreakEvenRate(breakEven)}`
      : '같아지는 지점 없음';
  const growth = describeGrowth(growthPercent);
  const announcement = useSettledText(
    `${deferredYears}년 살 때 두 비용이 같아지는 집값 상승률 ${rateText}. ${describeCosts(exit)}`
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby={`${id}-rate`} className={CARD}>
            <div className="flex flex-col gap-1.5">
              <h3
                id={`${id}-rate`}
                className="text-base font-semibold break-keep"
              >
                {deferredYears}년 살 때 두 비용이 같아지는 집값 상승률
              </h3>
              <p
                data-testid="break-even-rate"
                className="text-4xl font-bold tracking-tight break-keep tabular-nums"
              >
                {rateText}
              </p>
              <p className="text-sm leading-relaxed break-keep">
                {describeBreakEven(breakEven, deferredYears)}
              </p>
            </div>
            <ScenarioSlider
              id={`${id}-years`}
              label="거주 기간"
              value={years}
              min={STAY_YEARS.min}
              max={STAY_YEARS.max}
              valueText={`${years}년`}
              onChange={setYears}
            />
            <p className={NOTICE}>
              집값을 예측하지 않아요. 세금은 {TAX_BASIS_YEAR}년 기준, 금리는
              입력한 값이 끝까지 이어진다고 가정했어요.
            </p>
            <div className="flex min-w-0 flex-col gap-2">
              <h4 className="text-sm font-semibold">거주 기간별로 보면</h4>
              <table className="w-full table-fixed text-center text-sm tabular-nums">
                <caption className="sr-only">
                  거주 기간별로 두 비용이 같아지는 집값의 연 상승률
                </caption>
                <thead>
                  <tr className="border-b border-hairline text-muted-foreground">
                    {ratesByYear.map(item => (
                      <th
                        key={item.years}
                        scope="col"
                        className="px-0.5 py-2 font-medium"
                      >
                        {item.years}년
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {ratesByYear.map(item => (
                      <td
                        key={item.years}
                        className="px-0.5 py-2.5 font-medium break-keep"
                      >
                        {formatBreakEvenRate(item.result)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby={`${id}-trend`} className={CARD}>
            <div className="flex flex-col gap-1">
              <h3 id={`${id}-trend`} className="text-lg font-semibold">
                돌려받지 못하는 돈
              </h3>
              <p
                data-testid="cost-summary"
                className="text-sm break-keep text-muted-foreground"
              >
                {describeCosts(exit)}
              </p>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-5 border-t-[3px] border-primary-deep"
                />
                매매
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-5 border-t-2 border-dashed border-ink"
                />
                전세
              </li>
            </ul>
            <CostTrendChart rows={rows} />
            <ScenarioSlider
              id={`${id}-growth`}
              label="집값이 해마다"
              value={growthSteps}
              {...GROWTH_STEPS}
              valueText={growth.valueText}
              changeText={growth.changeText}
              onChange={setGrowthSteps}
            />
            <p className="text-sm leading-relaxed break-keep text-muted-foreground">
              직접 고르는 조건이고 전망이 아니에요. 바꿔도 위의 ‘같아지는 집값
              상승률’은 그대로예요.{' '}
              {exit.purchase.costWon < 0
                ? '비용이 0보다 작으면 집값 상승분이 그동안 낸 비용보다 크다는 뜻이에요.'
                : null}
            </p>
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary">
                해마다 쌓이는 비용 표로 보기
              </summary>
              <table className="w-full text-right text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-hairline text-muted-foreground">
                    <th scope="col" className="py-2 text-left font-medium">
                      나오는 때
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      매매
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      전세
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => (
                    <tr
                      key={row.year}
                      className="border-b border-hairline-soft"
                    >
                      <th scope="row" className="py-2 text-left font-normal">
                        {row.year}년 뒤
                      </th>
                      <td className="py-2">
                        {formatCost(row.purchase.costWon)}
                      </td>
                      <td className="py-2">{formatCost(row.jeonse.costWon)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby={`${id}-funding`} className={CARD}>
            <h3 id={`${id}-funding`} className="text-lg font-semibold">
              처음에 빌리는 돈
            </h3>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[
                {
                  name: '매매',
                  side: plan.purchase,
                  payment: '매달 갚는 돈',
                },
                { name: '전세', side: plan.jeonse, payment: '매달 내는 이자' },
              ].map(({ name, side, payment }) => (
                <div key={name} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="text-lg font-bold wrap-anywhere tabular-nums">
                    {side.loanWon > 0 ? formatWon(side.loanWon) : '대출 없음'}
                  </dd>
                  {side.loanWon > 0 ? (
                    <dd className="text-muted-foreground tabular-nums">
                      {payment} {formatWon(side.monthlyPaymentWon)}
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
            <p className="text-sm leading-relaxed break-keep text-muted-foreground">
              소득은 보지 않았어요. 실제로 이만큼 빌릴 수 있는지는{' '}
              <a
                href="/tools/mortgage-limit-calculator"
                className="font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
              >
                주담대 한도 계산기
              </a>
              에서 확인해 보세요.
            </p>
          </section>

          <section aria-labelledby={`${id}-breakdown`} className={CARD}>
            <div className="flex flex-col gap-1">
              <h3 id={`${id}-breakdown`} className="text-lg font-semibold">
                {years}년 뒤 나올 때까지 든 비용
              </h3>
              <p className="text-sm break-keep text-muted-foreground">
                {growthPercent === 0
                  ? '집값이 지금 그대로일 때예요.'
                  : `집값이 해마다 ${formatGrowthSentence(growthPercent)} 때예요. 팔 때 집값은 ${formatWon(exit.salePriceWon)}이에요.`}{' '}
                −가 붙은 금액은 비용을 줄여요.
              </p>
            </div>
            <CostBreakdownTable row={exit} />
            {exit.isGainsTaxExcluded ? (
              <p className={NOTICE}>
                팔 때 집값이 12억 원을 넘으면 양도세 공제가 바뀔 예정이라 세금을
                넣지 않았어요. 매매 비용은 이보다 더 들 수 있어요.
              </p>
            ) : null}
            {exit.isGuaranteeFeeMissing ? (
              <p className={NOTICE}>
                보증금이 전세보증 한도나 집값의 90%를 넘는 기간이 있어 그때의
                보증료를 넣지 않았어요. 전세 비용은 이보다 더 들 수 있으니{' '}
                <a
                  href="/tools/jeonse-guarantee-calculator"
                  className="font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
                >
                  보증 가입 조건
                </a>
                부터 확인해 주세요.
              </p>
            ) : null}
            {input.isFirstTime && years < FIRST_TIME_RELIEF_YEARS ? (
              <p className={NOTICE}>
                생애최초 취득세 감면을 받고 3년 안에 팔면 감면받은 세금을 다시
                낼 수 있어요. 이 금액은 넣지 않았어요.
              </p>
            ) : null}
            <div className="flex flex-col gap-2 rounded-lg bg-surface p-4 text-sm">
              <h4 className="font-semibold">나올 때 손에 남는 돈</h4>
              <dl className="flex flex-col gap-1.5">
                {[
                  ['매매', exit.purchase.returnedWon],
                  ['전세', exit.jeonse.returnedWon],
                ].map(([name, amount]) => (
                  <div key={name} className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">{name}</dt>
                    <dd className="font-medium tabular-nums">
                      {formatCost(Number(amount))}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="leading-relaxed break-keep text-muted-foreground">
                집을 팔거나 보증금을 받아 대출을 갚고, 그동안 모은 저축을 더한
                금액이에요. 갚은 원금과 보증금은 여기에 들어 있어 비용으로 세지
                않았어요.
              </p>
            </div>
          </section>
        </div>
      </div>

      <section aria-labelledby={`${id}-assumptions`} className={CARD}>
        <h3 id={`${id}-assumptions`} className="text-lg font-semibold">
          이 결과의 조건
        </h3>
        <ComparisonAssumptionNotes input={input} />
      </section>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function formatGrowthSentence(growthPercent: number): string {
  return `${Math.abs(growthPercent)}% ${growthPercent > 0 ? '오를' : '내릴'}`;
}
