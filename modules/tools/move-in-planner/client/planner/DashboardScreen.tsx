'use client';

import Link from 'next/link';
import { useMemo, type ReactNode } from 'react';
import {
  BookOpenIcon,
  CalculatorIcon,
  ChevronRightIcon,
  LandmarkIcon,
  TrendingUpIcon,
} from 'lucide-react';

import { Checkbox } from '@/shared/ui/checkbox';
import { cn } from '@/shared/ui/class-names';
import { ShortcutCard } from '@/shared/ui/shortcut-card';
import { StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import {
  buildDashboardSummary,
  formatDday,
  formatShortDate,
  toggleChecklistId,
} from '../../public';
import { AmountRow } from '../../ui/planner/AmountRow';
import { formatWon, formatWonShort } from '../../ui/planner/format';
import { PLANNER_BASE_PATH } from '../../ui/planner/navigation';
import { ProgressBar } from '../../ui/planner/ProgressBar';
import { BackupCard } from './BackupCard';
import { BasicsCard } from './BasicsCard';
import { PlannerScreenIntro } from './PlannerScreenIntro';
import { usePlanner } from './PlannerProvider';

const STAGE_STATUS_LABEL = {
  done: '완료',
  'in-progress': '진행 중',
  'not-started': '시작 전',
} as const;

function DetailCard({
  id,
  title,
  href,
  status,
  className,
  children,
}: {
  id: string;
  title: string;
  href: string;
  status?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'rounded-lg border border-hairline-soft bg-card px-4 py-4',
        className
      )}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id={id} className="font-semibold">
          <Link
            href={href}
            className="inline-flex items-center hover:underline"
          >
            {title}
            <ChevronRightIcon
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
          </Link>
        </h2>
        {status}
      </div>
      {children}
    </section>
  );
}

export function DashboardScreen() {
  const { state, today, update } = usePlanner();
  const summary = useMemo(
    () => buildDashboardSummary(state, today),
    [state, today]
  );
  const { balance, costs, payments, checklist } = summary;

  return (
    <div className="flex flex-col gap-6">
      <PlannerScreenIntro description="잔금·납부 내역·일정·부대비용·할 일을 한곳에서 확인해요." />

      <section
        aria-labelledby="planner-cash-title"
        className="rounded-xl border border-hairline bg-cream-soft px-5 py-5"
      >
        <h2
          id="planner-cash-title"
          className="text-sm font-medium text-muted-foreground"
        >
          앞으로 필요한 현금
        </h2>
        <p
          className="mt-1 text-3xl font-bold tabular-nums"
          data-testid="planner-total-cash"
        >
          {formatWon(summary.totalCashNeeded)}
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatWonShort(summary.totalCashNeeded)}
        </p>
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          <li className="flex items-center justify-between gap-3">
            <Link
              href={`${PLANNER_BASE_PATH}/balance`}
              className="inline-flex items-center gap-2 hover:underline"
            >
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-primary"
              />
              잔금 필요 현금
            </Link>
            <span className="tabular-nums">
              {formatWon(summary.balanceCashNeeded)}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3">
            <Link
              href={`${PLANNER_BASE_PATH}/costs`}
              className="inline-flex items-center gap-2 hover:underline"
            >
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-sunshine-500"
              />
              남은 부대비용
            </Link>
            <span className="tabular-nums">
              {formatWon(costs.unpaidAmount)}
            </span>
          </li>
        </ul>
      </section>

      <BasicsCard />

      <div className="grid gap-3 lg:grid-cols-2">
        <DetailCard
          id="planner-balance-detail"
          title="잔금 흐름"
          href={`${PLANNER_BASE_PATH}/balance`}
          status={
            balance.hasMismatch ? (
              <StatusBadge tone="warning">합계 확인 필요</StatusBadge>
            ) : balance.hasInput ? (
              <StatusBadge tone="ok">합계 일치</StatusBadge>
            ) : null
          }
          className="lg:row-span-2"
        >
          <dl>
            <AmountRow label="① 총가격" amount={balance.totalPrice} />
            <AmountRow
              operator="−"
              label="② 이미 낸 금액"
              amount={balance.paidAmount}
            />
            <AmountRow
              operator="="
              label="납부할 잔금"
              amount={balance.balanceDue}
              emphasis
              testId="planner-balance-due"
            />
          </dl>
          <dl className="mt-3">
            <AmountRow
              label="③ 앞으로 낼 금액"
              amount={balance.upcomingAmount}
            />
            <AmountRow
              operator="−"
              label="④ 대출 실행"
              amount={balance.loanAmount}
            />
            <AmountRow
              operator="="
              label="잔금 필요 현금"
              amount={balance.cashNeeded}
              emphasis
              testId="planner-balance-cash"
            />
          </dl>
          {balance.hasMismatch ? (
            <p className="mt-2 text-xs text-muted-foreground">
              ③ 앞으로 낼 금액이 납부할 잔금(①−②)보다{' '}
              <span className="whitespace-nowrap tabular-nums">
                {formatWon(Math.abs(balance.mismatchAmount))}
              </span>{' '}
              {balance.mismatchAmount > 0 ? '많아요.' : '적어요.'}
            </p>
          ) : null}
        </DetailCard>

        <DetailCard
          id="planner-payments-detail"
          title="대출 실행일 납부 내역"
          href={`${PLANNER_BASE_PATH}/balance?view=payments`}
          status={
            <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
              상환 확인 {payments.confirmedCount} / {payments.totalCount}건
            </span>
          }
        >
          <dl>
            <AmountRow label="대출금에서" amount={payments.loanAmount} />
            <AmountRow label="내 돈으로" amount={payments.selfAmount} />
            <AmountRow
              label="납부 합계"
              amount={payments.totalAmount}
              emphasis
              testId="planner-payment-total"
            />
          </dl>
        </DetailCard>

        <DetailCard
          id="planner-costs-detail"
          title="부대비용"
          href={`${PLANNER_BASE_PATH}/costs`}
          status={
            <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
              완료 {costs.doneCount} / {costs.totalCount}건
            </span>
          }
        >
          <dl>
            <AmountRow label="예상 합계" amount={costs.totalEstimated} />
            <AmountRow label="실제 지출" amount={costs.totalActual} />
            <AmountRow
              label="남은 금액 (미완료 항목)"
              amount={costs.unpaidAmount}
              emphasis
              testId="planner-cost-unpaid"
            />
          </dl>
        </DetailCard>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile
          href={`${PLANNER_BASE_PATH}/schedule`}
          label="잔금일"
          value={formatDday(summary.balanceDday)}
          hint={
            state.basics.balanceDate
              ? formatShortDate(state.basics.balanceDate)
              : '날짜 미정'
          }
        />
        <StatTile
          href={`${PLANNER_BASE_PATH}/schedule`}
          label="이사일"
          value={formatDday(summary.moveInDday)}
          hint={
            state.basics.moveInDate
              ? formatShortDate(state.basics.moveInDate)
              : '날짜 미정'
          }
        />
        <StatTile
          href={`${PLANNER_BASE_PATH}/schedule`}
          label="인테리어·시공 일정"
          className="col-span-2 lg:col-span-1"
          value={`${summary.userEventCount}건`}
          hint={
            summary.nextUserEvent
              ? `다음: ${formatShortDate(summary.nextUserEvent.startDate, false)} ${summary.nextUserEvent.title}`
              : '등록한 일정 없음'
          }
        />
      </div>

      <section
        aria-labelledby="planner-todo-progress"
        className="rounded-lg border border-hairline-soft bg-card px-4 py-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="planner-todo-progress" className="font-semibold">
            할 일
          </h2>
          <Link
            href={`${PLANNER_BASE_PATH}/todo`}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
          >
            {checklist.doneCount} / {checklist.totalCount}
            <ChevronRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <ProgressBar
          percent={checklist.percent}
          label="할 일 전체 진행률"
          className="mt-3"
        />
        <ul className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {checklist.stages.map(stage => (
            <li
              key={stage.stageId}
              className="flex flex-col gap-0.5 rounded-md bg-surface px-3 py-2"
            >
              <span className="font-medium">{stage.title}</span>
              <span className="text-xs text-muted-foreground">
                {stage.status === 'in-progress'
                  ? `${stage.doneCount}/${stage.totalCount}`
                  : STAGE_STATUS_LABEL[stage.status]}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="planner-week-todo"
        className="rounded-lg border border-hairline-soft bg-card px-4 py-4"
      >
        <h2 id="planner-week-todo" className="font-semibold">
          이번 주 할 일
        </h2>
        {summary.nextTodos.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            모든 할 일을 마쳤어요.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col divide-y divide-hairline-soft">
            {summary.nextTodos.map(todo => (
              <li key={todo.id} className="flex items-center gap-3 py-2.5">
                <Checkbox
                  id={`week-todo-${todo.id}`}
                  checked={todo.done}
                  onCheckedChange={() =>
                    update(current => ({
                      ...current,
                      checklist: {
                        ...current.checklist,
                        completedIds: toggleChecklistId(
                          current.checklist.completedIds,
                          todo.id
                        ),
                      },
                    }))
                  }
                />
                <label htmlFor={`week-todo-${todo.id}`} className="text-sm">
                  {todo.label}
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BackupCard />

      <section
        aria-labelledby="planner-other-tools"
        className="flex flex-col gap-3 print:hidden"
      >
        <h2 id="planner-other-tools" className="font-semibold">
          Zento의 다른 도구
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <ShortcutCard
            href="/mortgage-rates"
            title="금리 보기"
            description="은행별 주담대·전세대출 금리"
            icon={<TrendingUpIcon />}
          />
          <ShortcutCard
            href="/tools/loan-calculator"
            title="대출 상환 계산"
            description="월 상환액과 총이자"
            icon={<CalculatorIcon />}
          />
          <ShortcutCard
            href="/moving"
            title="이사 절차 안내"
            description="계약부터 전입신고까지 4단계"
            icon={<BookOpenIcon />}
          />
          <ShortcutCard
            href="/tools/home-buying-funds-calculator"
            title="주택 구입 자금 계산"
            description="계약 전 필요한 현금 예상"
            icon={<LandmarkIcon />}
          />
        </div>
      </section>
    </div>
  );
}
