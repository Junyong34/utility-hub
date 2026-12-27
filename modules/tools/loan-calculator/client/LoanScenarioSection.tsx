'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/shared/ui/button';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  applyLoanScenario,
  buildRepaymentSeries,
  calculateLoan,
  getLoanScenarioBounds,
  getRepaymentUnit,
  type LoanConditions,
  type LoanScenarioChange,
  type RepaymentMethod,
  type RepaymentSeries,
} from '../public.ts';
import {
  RepaymentMethodTable,
  RepaymentPeriodTable,
  ScenarioSlider,
} from '../ui.ts';
import { formatRoundedWon } from '../ui/display-formatting.ts';
import type { RepaymentTrendView } from './LoanRepaymentCharts.tsx';

const ChartPlaceholder = () => <div className="h-56 w-full" />;

const RepaymentTrendChart = dynamic(
  () => import('./LoanRepaymentCharts.tsx').then(m => m.RepaymentTrendChart),
  { ssr: false, loading: ChartPlaceholder }
);
const RepaymentCompositionChart = dynamic(
  () =>
    import('./LoanRepaymentCharts.tsx').then(m => m.RepaymentCompositionChart),
  { ssr: false, loading: ChartPlaceholder }
);

const NO_CHANGE: LoanScenarioChange = { rateTenths: 0, years: 0 };
const METHODS: RepaymentMethod[] = [
  'equal-payment',
  'equal-principal',
  'lump-sum',
];
const TREND_VIEWS = [
  { value: 'interest', label: '낸 이자 합계' },
  { value: 'balance', label: '남은 대출금' },
] as const;
const CARD =
  'flex min-w-0 flex-col gap-4 rounded-xl border border-hairline-soft bg-card p-4 sm:p-6';

function formatTerm(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && `${years}년`, rest && `${rest}개월`]
    .filter(Boolean)
    .join(' ');
}

function describeChange(
  amount: number,
  unit: string,
  up: string,
  down: string
) {
  if (amount === 0) return '처음 조건과 같아요';
  return `처음보다 ${Math.abs(amount)}${unit} ${amount > 0 ? up : down}`;
}

function describeDifference(amount: number): string {
  if (amount === 0) return '처음 조건과 같아요';
  return `처음 조건보다 ${formatRoundedWon(Math.abs(amount))} ${amount > 0 ? '늘어요' : '줄어요'}`;
}

function describeComposition(
  series: RepaymentSeries,
  method: RepaymentMethod,
  principal: number,
  annualRate: number
): string {
  if (method === 'lump-sum')
    return annualRate === 0
      ? `이자가 없어 만기에 원금 ${formatRoundedWon(principal)}만 갚아요.`
      : `이자만 내다가 만기에 원금 ${formatRoundedWon(principal)}을 한 번에 갚아요. 그래프에는 이자만 그렸어요.`;
  if (annualRate === 0) return '이자가 없어 원금만 갚아요.';
  const isYear = series.unit === 'year';
  if (series.principalLeadsFrom === null)
    return '갚는 동안 이자가 원금보다 많아요.';
  if (series.principalLeadsFrom === 1)
    return `첫 ${isYear ? '해' : '달'}부터 이자보다 원금을 더 내요.`;
  return `${series.principalLeadsFrom}${isYear ? '년' : '개월'} 차부터 이자보다 원금을 더 내요.`;
}

function describeTrend(
  series: RepaymentSeries,
  view: RepaymentTrendView,
  method: RepaymentMethod,
  totalInterest: number
): string {
  if (view === 'interest')
    return `다 갚을 때까지 내는 이자는 모두 ${formatRoundedWon(totalInterest)}이에요.`;
  if (method === 'lump-sum') return '만기 전까지 대출금이 줄지 않아요.';
  const half = series.periods[Math.ceil(series.periods.length / 2) - 1];
  return `${half.index}${series.unit === 'year' ? '년' : '개월'} 뒤에 ${formatRoundedWon(half.remainingBalance)}이 남아요.`;
}

function LegendItem({
  color,
  dashed,
  children,
}: {
  color: string;
  dashed?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={
          dashed ? 'w-5 border-t-2 border-dashed' : 'h-2.5 w-5 rounded-xs'
        }
        style={dashed ? { borderColor: color } : { backgroundColor: color }}
      />
      {children}
    </li>
  );
}

/** 빠르게 움직이는 동안은 읽지 않고, 멈춘 뒤 결과를 한 번만 알린다. */
function useSettledText(text: string): string {
  const [settled, setSettled] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(text), 700);
    return () => window.clearTimeout(timer);
  }, [text]);
  return settled;
}

interface LoanScenarioSectionProps {
  principal: number;
  annualRate: number;
  months: number;
  method: RepaymentMethod;
  /** 처음 조건의 결과 카드 */
  children: ReactNode;
  onApply: (conditions: LoanConditions) => void;
  onOpenSchedule: () => void;
}

/**
 * 금리와 기간을 바꿔 보고 그래프로 비교한다.
 * 바꾼 값은 "이 조건으로 바꾸기" 전까지 이 화면에만 두고 입력·세션·주소에 남기지 않는다.
 */
export function LoanScenarioSection({
  principal,
  annualRate,
  months,
  method,
  children,
  onApply,
  onOpenSchedule,
}: LoanScenarioSectionProps) {
  const id = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [view, setView] = useState<RepaymentTrendView>('interest');
  const baseKey = [principal, annualRate, months, method].join('|');
  const [draft, setDraft] = useState({ baseKey, change: NO_CHANGE });
  // 입력을 직접 고치면 바꿔 보던 조건은 처음으로 돌아간다.
  const change = draft.baseKey === baseKey ? draft.change : NO_CHANGE;
  const isChanged = change.rateTenths !== 0 || change.years !== 0;

  const base = useMemo(() => ({ annualRate, months }), [annualRate, months]);
  const bounds = getLoanScenarioBounds(base);
  const now = useMemo(() => applyLoanScenario(base, change), [base, change]);
  // 두 조건을 한 그래프에 겹치므로 어느 한쪽이라도 길면 연 단위로 맞춘다.
  const unit = getRepaymentUnit(Math.max(months, now.months));

  const baseResult = useMemo(
    () => calculateLoan(principal, annualRate, months, method, true),
    [principal, annualRate, months, method]
  );
  const comparisons = useMemo(
    () =>
      METHODS.map(item => {
        const result = calculateLoan(
          principal,
          now.annualRate,
          now.months,
          item,
          true
        );
        return {
          method: item,
          result,
          series: buildRepaymentSeries(principal, result, unit),
        };
      }),
    [principal, now, unit]
  );
  const { result, series } =
    comparisons.find(item => item.method === method) ?? comparisons[0];
  const baseSeries = useMemo(
    () =>
      isChanged ? buildRepaymentSeries(principal, baseResult, unit) : null,
    [isChanged, principal, baseResult, unit]
  );

  const paymentLabel = {
    'equal-payment': '매월 상환액',
    'equal-principal': '첫 달 상환액',
    'lump-sum': '매월 이자',
  }[method];
  const paymentDifference = describeDifference(
    result.monthlyPayment - baseResult.monthlyPayment
  );
  const interestDifference = describeDifference(
    result.totalInterest - baseResult.totalInterest
  );
  const announcement = useSettledText(
    isChanged
      ? `${paymentLabel} ${formatRoundedWon(result.monthlyPayment)}, 총이자 ${formatRoundedWon(result.totalInterest)}`
      : ''
  );
  const showCharts = series.periods.length > 1;
  const hasInterest = result.totalInterest > 0;

  const update = (next: Partial<LoanScenarioChange>) =>
    setDraft({ baseKey, change: { ...change, ...next } });
  // 버튼이 사라지므로 초점을 구역 제목으로 옮긴다.
  const finish = () => {
    setDraft({ baseKey, change: NO_CHANGE });
    headingRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          {children}
          <section aria-labelledby={`${id}-change`} className={CARD}>
            <div className="flex flex-col gap-1">
              <h2
                id={`${id}-change`}
                ref={headingRef}
                tabIndex={-1}
                className="text-lg font-semibold outline-none"
              >
                조건을 바꿔 보기
              </h2>
              <p className="text-sm break-keep text-muted-foreground">
                여기서 바꾼 값은 입력란에 바로 반영되지 않아요.
              </p>
            </div>
            <ScenarioSlider
              id={`${id}-rate`}
              label="금리"
              value={change.rateTenths}
              {...bounds.rateTenths}
              valueText={`연 ${now.annualRate}%`}
              changeText={describeChange(
                change.rateTenths / 10,
                '%p',
                '높아요',
                '낮아요'
              )}
              onChange={rateTenths => update({ rateTenths })}
            />
            <ScenarioSlider
              id={`${id}-term`}
              label="기간"
              value={change.years}
              {...bounds.years}
              valueText={formatTerm(now.months)}
              changeText={describeChange(
                change.years,
                '년',
                '길어요',
                '짧아요'
              )}
              onChange={years => update({ years })}
            />
            <dl
              data-testid="loan-scenario-result"
              className="grid gap-3 rounded-lg bg-cream-soft p-4 sm:grid-cols-2 dark:bg-primary/10"
            >
              {[
                [paymentLabel, result.monthlyPayment, paymentDifference],
                ['총이자', result.totalInterest, interestDifference],
              ].map(([label, amount, difference]) => (
                <div key={label} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-xl font-bold wrap-anywhere tabular-nums">
                    {formatRoundedWon(Number(amount))}
                  </dd>
                  <dd className="text-sm font-medium break-keep text-primary-deep dark:text-primary">
                    {difference}
                  </dd>
                </div>
              ))}
            </dl>
            <p role="status" className="sr-only">
              {announcement}
            </p>
            {isChanged ? (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto min-h-11 py-2 whitespace-normal"
                  onClick={finish}
                >
                  처음 조건으로
                </Button>
                <Button
                  type="button"
                  className="h-auto min-h-11 py-2 whitespace-normal"
                  onClick={() => {
                    onApply(now);
                    finish();
                  }}
                >
                  이 조건으로 바꾸기
                </Button>
              </div>
            ) : null}
          </section>
        </div>

        {showCharts ? (
          <div className="flex min-w-0 flex-col gap-6">
            <section aria-labelledby={`${id}-trend`} className={CARD}>
              <div className="flex flex-col gap-1">
                <h2 id={`${id}-trend`} className="text-lg font-semibold">
                  {view === 'interest'
                    ? '갚는 동안 내는 이자'
                    : '시간이 지나며 남는 대출금'}
                </h2>
                <p className="text-sm break-keep text-muted-foreground">
                  {describeTrend(series, view, method, result.totalInterest)}
                </p>
              </div>
              <SegmentedControl
                label="그래프 종류"
                value={view}
                options={TREND_VIEWS}
                onChange={setView}
              />
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <LegendItem color="var(--primary-deep)">
                  {isChanged ? '바꾼 조건' : '처음 조건'}
                </LegendItem>
                {isChanged ? (
                  <LegendItem color="var(--slate)" dashed>
                    처음 조건
                  </LegendItem>
                ) : null}
              </ul>
              <RepaymentTrendChart
                series={series}
                base={baseSeries}
                view={view}
                principal={principal}
              />
            </section>

            <section aria-labelledby={`${id}-composition`} className={CARD}>
              <div className="flex flex-col gap-1">
                <h2 id={`${id}-composition`} className="text-lg font-semibold">
                  {unit === 'year' ? '해마다' : '달마다'} 내는 원금과 이자
                </h2>
                <p className="text-sm break-keep text-muted-foreground">
                  {describeComposition(
                    series,
                    method,
                    principal,
                    now.annualRate
                  )}
                </p>
              </div>
              {method !== 'lump-sum' || hasInterest ? (
                <>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {method !== 'lump-sum' ? (
                      <LegendItem color="var(--ink)">원금</LegendItem>
                    ) : null}
                    {hasInterest ? (
                      <LegendItem color="var(--primary-deep)">이자</LegendItem>
                    ) : null}
                  </ul>
                  <RepaymentCompositionChart
                    series={series}
                    showPrincipal={method !== 'lump-sum'}
                  />
                </>
              ) : null}
            </section>
          </div>
        ) : null}
      </div>

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby={`${id}-methods`} className={CARD}>
          <div className="flex flex-col gap-1">
            <h2 id={`${id}-methods`} className="text-lg font-semibold">
              상환 방법 비교
            </h2>
            <p className="text-sm break-keep text-muted-foreground">
              {formatRoundedWon(principal)}, 연 {now.annualRate}%,{' '}
              {formatTerm(now.months)} 기준이에요.
            </p>
          </div>
          <RepaymentMethodTable
            selected={method}
            rows={comparisons.map(item => ({
              method: item.method,
              firstPayment: item.series.firstPayment,
              lastPayment: item.series.lastPayment,
              totalInterest: item.result.totalInterest,
            }))}
          />
        </section>

        <section aria-labelledby={`${id}-periods`} className={CARD}>
          <h2 id={`${id}-periods`} className="text-lg font-semibold">
            {unit === 'year' ? '연차별' : '달마다 내는'} 금액
          </h2>
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary">
              표로 보기
            </summary>
            <RepaymentPeriodTable series={series} />
          </details>
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11 py-2"
            onClick={onOpenSchedule}
          >
            처음 조건의 월별 상환표 보기
          </Button>
          <p className="text-sm break-keep text-muted-foreground">
            금리가 끝까지 같다고 보고 계산했어요. 비교 금액은 만 원 단위로
            반올림했고, 실제 금액은 은행의 이자 계산 방식에 따라 조금 달라요.
          </p>
        </section>
      </div>
    </div>
  );
}
