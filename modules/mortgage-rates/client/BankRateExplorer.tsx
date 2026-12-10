'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from 'framer-motion';
import { ChartNoAxesGanttIcon, ChevronDownIcon, TableIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { UpdateStatus } from '@/shared/ui/update-status';

import { groupByBankCategory } from '../domain/bank-groups.ts';
import {
  buildRateAxis,
  combineRateRanges,
  groupRatesByBank,
  type BankRateComparisonRow,
  type RateAxis,
} from '../domain/comparison.ts';
import {
  DEFAULT_REPAYMENT_TYPE,
  MORTGAGE_RATE_TYPE_LABELS,
  REPAYMENT_TYPE_LABELS,
  type BankDisclosedRate,
  type BankDisclosureTable,
  type LoanKind,
  type MortgageRateType,
  type RepaymentType,
} from '../domain/contract.ts';
import { formatDisclosureMonth } from '../domain/formatting.ts';
import { BankMark } from '../ui/BankMark.tsx';
import { BankRateTable } from '../ui/BankRateTable.tsx';
import { RateRangeBar } from '../ui/RateRangeBar.tsx';

const LOAN_NAMES: Record<LoanKind, string> = {
  mortgage: '주택담보대출',
  jeonse: '전세자금대출',
};

const RATE_TYPES: readonly MortgageRateType[] = ['variable', 'fixed'];
const REPAYMENT_TYPES: readonly RepaymentType[] = ['installment', 'bullet'];

const ROW_STAGGER_SECONDS = 0.03;

export interface BankRateExplorerProps {
  tables: Record<LoanKind, BankDisclosureTable>;
}

/** 값이 바뀌면 이전 값에서 이어서 움직이는 숫자. 서버 렌더링에는 실제 값이 들어간다. */
function RollingRate({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(value - 1);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const controls = animate(previous.current, value, {
      duration: reduceMotion ? 0 : 0.7,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: latest => {
        previous.current = latest;
        if (ref.current) ref.current.textContent = latest.toFixed(2);
      },
    });

    return () => controls.stop();
  }, [value, reduceMotion]);

  return <span ref={ref}>{value.toFixed(2)}</span>;
}

function OverallRange({
  title,
  rates,
  monthLabel,
  controls,
}: {
  title: string;
  rates: BankDisclosedRate[];
  monthLabel: string;
  /** 상환방식·금리 유형 선택 */
  controls: ReactNode;
}) {
  const range = combineRateRanges(rates);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-ink px-5 py-5 text-surface">
      <div
        aria-hidden="true"
        className="absolute -top-16 -right-12 size-48 rounded-full bg-primary/35 blur-3xl"
      />
      <div className="relative">
        <p className="text-sm font-semibold">공시 범위</p>
        <div className="mt-3 flex flex-wrap gap-2">{controls}</div>
        {range ? (
          <>
            <p className="sr-only" aria-live="polite">
              {title} 은행 {rates.length}곳 {range.minRate.toFixed(2)}%에서{' '}
              {range.maxRate.toFixed(2)}%
            </p>
            <p
              aria-hidden="true"
              className="mt-4 flex items-baseline gap-2 text-[34px] leading-none font-bold tracking-tight tabular-nums sm:text-5xl"
            >
              <span>
                <RollingRate value={range.minRate} />
                <span className="text-xl sm:text-2xl">%</span>
              </span>
              <span className="text-xl opacity-60 sm:text-2xl">~</span>
              <span>
                <RollingRate value={range.maxRate} />
                <span className="text-xl sm:text-2xl">%</span>
              </span>
            </p>
          </>
        ) : (
          <p className="mt-2 text-lg font-semibold">공시 없음</p>
        )}
        <p className="mt-3 text-xs break-keep opacity-80">
          {title} · 은행 {rates.length}곳 · {monthLabel}
        </p>
      </div>
    </div>
  );
}

function AxisLabels({ axis }: { axis: RateAxis }) {
  return (
    <div aria-hidden="true" className="relative mx-12 h-5">
      {axis.ticks
        .filter(tick => Number.isInteger(tick))
        .map(tick => (
          <span
            key={tick}
            className="absolute -translate-x-1/2 text-xs text-muted-foreground tabular-nums"
            style={{
              left: `${((tick - axis.min) / (axis.max - axis.min)) * 100}%`,
            }}
          >
            {tick}%
          </span>
        ))}
    </div>
  );
}

function AxisGrid({ axis }: { axis: RateAxis }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-12 left-12"
    >
      {axis.ticks.map((tick, index) => (
        <span
          key={tick}
          className={cn(
            'absolute inset-y-0 w-px',
            Number.isInteger(tick) ? 'bg-hairline' : 'bg-hairline-soft'
          )}
          style={{ left: `${(index / (axis.ticks.length - 1)) * 100}%` }}
        />
      ))}
    </div>
  );
}

function formatRange(rate: BankDisclosedRate | null): string {
  if (!rate) return '공시 없음';
  return rate.minRate === rate.maxRate
    ? `${rate.minRate.toFixed(2)}%`
    : `${rate.minRate.toFixed(2)}~${rate.maxRate.toFixed(2)}%`;
}

/** 상환방식 × 금리 유형별 공시 금리 */
function RateGrid({ bank }: { bank: BankRateComparisonRow }) {
  return (
    <table className="w-full table-fixed tabular-nums">
      <caption className="sr-only">
        {bank.bankName} 상환방식·금리 유형별 공시 금리
      </caption>
      <thead>
        <tr>
          <td className="w-[28%]" />
          {RATE_TYPES.map(type => (
            <th key={type} scope="col" className="pb-1 text-left font-medium">
              {MORTGAGE_RATE_TYPE_LABELS[type]}금리
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {REPAYMENT_TYPES.map(repayment => (
          <tr key={repayment} className="border-t border-hairline-soft">
            <th scope="row" className="py-1.5 text-left font-medium">
              {REPAYMENT_TYPE_LABELS[repayment]}
            </th>
            {RATE_TYPES.map(type => {
              const rate = bank.rates[repayment][type];
              return (
                <td
                  key={type}
                  className={cn(
                    'py-1.5',
                    rate && 'text-[13px] font-semibold text-foreground'
                  )}
                >
                  {formatRange(rate)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BankRow({
  bank,
  rate,
  axis,
  basis,
  index,
  expanded,
  onToggle,
}: {
  bank: BankRateComparisonRow;
  rate: BankDisclosedRate;
  axis: RateAxis;
  basis: string;
  index: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const detailId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <li>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? detailId : undefined}
        onClick={onToggle}
        className="group block w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-primary/5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none aria-expanded:bg-primary/5"
      >
        <span className="sr-only">
          {bank.bankName} {formatRange(rate)}
        </span>
        <span
          aria-hidden="true"
          className="mb-1.5 flex items-center justify-between text-sm font-semibold"
        >
          <span className="flex items-center gap-2 rounded bg-card pr-1.5 group-hover:bg-transparent group-aria-expanded:bg-transparent">
            <BankMark bankCode={bank.bankCode} bankName={bank.bankName} />
            {bank.bankName}
          </span>
          <ChevronDownIcon className="size-4 text-muted-foreground transition-transform duration-200 group-aria-expanded:rotate-180 motion-reduce:transition-none" />
        </span>
        <RateRangeBar
          range={rate}
          axis={axis}
          delay={index * ROW_STAGGER_SECONDS}
        />
      </button>
      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            id={detailId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-3 my-2 rounded-lg bg-surface-cream-soft px-3 py-2.5 text-xs leading-5 text-muted-foreground">
              <RateGrid bank={bank} />
              <p className="mt-1">
                {formatDisclosureMonth(rate.disclosureMonth)} 공시 · {basis}
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

/** 은행별 공시 금리 범위를 공통 축 위의 막대로 비교한다. 은행 묶음 순이며 순위를 매기지 않는다. */
export function BankRateExplorer({ tables }: BankRateExplorerProps) {
  const [loan, setLoan] = useState<LoanKind>('mortgage');
  const [selectedRepayment, setSelectedRepayment] = useState(
    DEFAULT_REPAYMENT_TYPE
  );
  const [selectedType, setSelectedType] =
    useState<MortgageRateType>('variable');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [expandedBank, setExpandedBank] = useState<string | null>(null);

  const table = tables[loan];
  const loanName = LOAN_NAMES[loan];
  const banks = groupRatesByBank(table);
  // 조건을 바꿔도 막대를 그대로 견줄 수 있도록 한 대출 안에서는 같은 축을 쓴다.
  const axis = buildRateAxis(table.rows);
  const repaymentOptions = REPAYMENT_TYPES.filter(type =>
    table.rows.some(row => row.repaymentType === type)
  );
  const repayment = repaymentOptions.includes(selectedRepayment[loan])
    ? selectedRepayment[loan]
    : (repaymentOptions[0] ?? selectedRepayment[loan]);
  const hasType = (type: MortgageRateType) =>
    banks.some(bank => bank.rates[repayment][type] !== null);
  const rateType = hasType(selectedType)
    ? selectedType
    : (RATE_TYPES.find(hasType) ?? selectedType);
  const condition = `${loanName} ${REPAYMENT_TYPE_LABELS[repayment]} ${MORTGAGE_RATE_TYPE_LABELS[rateType]}금리`;
  const disclosed = banks.flatMap(bank => {
    const rate = bank.rates[repayment][rateType];
    return rate
      ? [{ bankCode: bank.bankCode, bankName: bank.bankName, bank, rate }]
      : [];
  });
  const undisclosedNames = banks
    .filter(bank => bank.rates[repayment][rateType] === null)
    .map(bank => bank.bankName);
  const monthLabel = table.latestDisclosureMonth
    ? `${formatDisclosureMonth(table.latestDisclosureMonth)} 공시`
    : '공시 없음';
  const isChart = view === 'chart';

  return (
    <section aria-labelledby="bank-rates-heading" className="space-y-3">
      <h2 id="bank-rates-heading" className="sr-only">
        은행별 공시 금리
      </h2>
      <SegmentedControl
        label="대출 종류"
        value={loan}
        options={[
          { value: 'mortgage', label: LOAN_NAMES.mortgage },
          { value: 'jeonse', label: LOAN_NAMES.jeonse },
        ]}
        onChange={setLoan}
      />
      <OverallRange
        title={condition}
        rates={disclosed.map(({ rate }) => rate)}
        monthLabel={monthLabel}
        controls={
          <>
            {repaymentOptions.length > 1 ? (
              <SegmentedControl
                variant="inverse"
                label="상환방식"
                value={repayment}
                options={repaymentOptions.map(type => ({
                  value: type,
                  label: REPAYMENT_TYPE_LABELS[type],
                }))}
                onChange={type =>
                  setSelectedRepayment(current => ({
                    ...current,
                    [loan]: type,
                  }))
                }
              />
            ) : null}
            <SegmentedControl
              variant="inverse"
              label="금리 유형"
              value={rateType}
              options={RATE_TYPES.map(type => ({
                value: type,
                label: MORTGAGE_RATE_TYPE_LABELS[type],
                disabled: !hasType(type),
              }))}
              onChange={setSelectedType}
            />
          </>
        }
      />

      <div className="rounded-2xl border border-hairline-soft bg-card py-3">
        <div className="flex items-center justify-between gap-2 px-3 pb-2">
          <div>
            <h3 className="text-lg font-bold">은행별 최저~최고금리</h3>
            <p className="text-xs text-muted-foreground">
              은행 종류별로 묶었고 순위나 추천이 아닙니다
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setView(isChart ? 'table' : 'chart')}
          >
            {isChart ? (
              <TableIcon aria-hidden="true" />
            ) : (
              <ChartNoAxesGanttIcon aria-hidden="true" />
            )}
            {isChart ? '표로 보기' : '그래프로 보기'}
          </Button>
        </div>
        {axis === null ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            표시할 공시 자료가 없습니다.
          </p>
        ) : isChart ? (
          <>
            <div className="px-3">
              <AxisLabels axis={axis} />
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 right-3 left-3">
                <AxisGrid axis={axis} />
              </div>
              <ul aria-label={`은행별 ${condition}`} className="relative">
                {groupByBankCategory(disclosed).map(group => (
                  <li key={group.name} className="not-first:mt-3">
                    <h4 className="border-t border-hairline bg-card px-3 pt-4 pb-2 text-base font-semibold">
                      {group.name}
                      <span className="text-sm font-normal text-muted-foreground">
                        {' '}
                        · {group.items.length}곳
                      </span>
                    </h4>
                    <ul aria-label={group.name}>
                      {group.items.map(({ bank, rate }, index) => (
                        <BankRow
                          key={bank.bankCode}
                          bank={bank}
                          rate={rate}
                          axis={axis}
                          basis={table.basis}
                          index={index}
                          expanded={expandedBank === bank.bankCode}
                          onToggle={() =>
                            setExpandedBank(current =>
                              current === bank.bankCode ? null : bank.bankCode
                            )
                          }
                        />
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </div>
            {undisclosedNames.length > 0 ? (
              <p className="px-3 pt-3 text-xs leading-5 text-muted-foreground">
                이 조건의 공시 없음: {undisclosedNames.join(', ')}
              </p>
            ) : null}
          </>
        ) : (
          <BankRateTable
            loanName={loanName}
            repaymentType={repayment}
            table={table}
          />
        )}
      </div>

      <div className="space-y-1.5 text-xs leading-5 text-muted-foreground">
        <UpdateStatus
          freshness={table.freshness}
          asOfLabel={monthLabel}
          source={table.source.name}
        />
        <p>
          {table.basis}입니다. 은행에 해당 상품이 여러 개면 가장 낮은
          최저금리부터 가장 높은 최고금리까지 보여줍니다. 실제 적용 금리는
          소득·신용·담보·거래 조건에 따라 다릅니다.
          {table.source.url ? (
            <>
              {' '}
              <a
                href={table.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                공시 원문(금융감독원)
              </a>
            </>
          ) : null}
        </p>
      </div>
    </section>
  );
}
