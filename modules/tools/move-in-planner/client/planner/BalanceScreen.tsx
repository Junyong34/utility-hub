'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ChevronRightIcon, InfoIcon, PlusIcon } from 'lucide-react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';

import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import {
  BALANCE_GROUPS,
  buildBalanceChartData,
  calculateBalanceSummary,
  createBalanceItem,
  createBalanceTemplate,
  hasBalanceInput,
  type BalanceGroupId,
  type BalanceItem,
  type PurchaseType,
} from '../../public';
import { AmountInput } from '../../ui/planner/AmountInput';
import { formatWon, formatWonShort } from '../../ui/planner/format';
import { PLANNER_BASE_PATH } from '../../ui/planner/navigation';
import { BalanceChart } from './BalanceChart';
import { BankField } from './BankField';
import { createItemId } from './ids';
import { ItemOrderControls } from './ItemOrderControls';
import { moveById, patchById, removeById } from './list-actions';
import { PaymentsPanel } from './PaymentsPanel';
import { PlannerScreenIntro } from './PlannerScreenIntro';
import { usePlanner } from './PlannerProvider';

const BALANCE_VIEWS = ['calc', 'payments'] as const;
const TRANSFER_NAME_FIELDS = [
  { key: 'accountHolder', label: '예금주', placeholder: '받는 분' },
  {
    key: 'depositorName',
    label: '입금자명',
    placeholder: '표시할 이름',
  },
] as const;

function BalanceGroupSection({
  groupId,
  items,
  onChange,
}: {
  groupId: BalanceGroupId;
  items: BalanceItem[];
  onChange: (items: BalanceItem[]) => void;
}) {
  const groupIndex = BALANCE_GROUPS.findIndex(entry => entry.id === groupId);
  const group = BALANCE_GROUPS[groupIndex];
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const hasAccountFields = groupId === 'upcoming';

  return (
    <section
      aria-labelledby={`balance-group-${groupId}`}
      className="rounded-lg border border-hairline-soft bg-card px-4 py-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-cream text-xs leading-none font-bold text-primary-deep tabular-nums"
          >
            {groupIndex + 1}
          </span>
          <div className="min-w-0">
            <h2
              id={`balance-group-${groupId}`}
              className="text-base leading-[1.35] font-semibold tracking-[-0.01em] text-foreground"
            >
              {group.title}
            </h2>
            <p className="mt-0.5 text-[0.8125rem] leading-[1.45] text-muted-foreground">
              {group.hint} ·{' '}
              <span className="tabular-nums">{items.length}개 항목</span>
            </p>
          </div>
        </div>
        <p
          className="shrink-0 text-base leading-[1.35] font-semibold whitespace-nowrap text-foreground tabular-nums"
          data-testid={`balance-total-${groupId}`}
        >
          {formatWonShort(total)}
        </p>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {items.map((item, index) => (
          <li
            key={item.id}
            className="flex flex-col gap-2 rounded-md bg-surface p-2 sm:flex-row sm:flex-wrap sm:items-center"
          >
            <Input
              aria-label={`${group.title} 항목 이름`}
              placeholder="항목 이름"
              value={item.label}
              maxLength={60}
              onChange={event =>
                onChange(
                  patchById(items, item.id, { label: event.target.value })
                )
              }
              className="sm:max-w-56"
            />
            <div className="flex items-center gap-1">
              <AmountInput
                ariaLabel={`${group.title} ${item.label || '항목'} 금액`}
                value={item.amount}
                onChange={amount =>
                  onChange(patchById(items, item.id, { amount }))
                }
                className="flex-1"
              />
              <ItemOrderControls
                label={item.label}
                isFirst={index === 0}
                isLast={index === items.length - 1}
                onMove={offset => onChange(moveById(items, item.id, offset))}
                onRemove={() => onChange(removeById(items, item.id))}
              />
            </div>
            {hasAccountFields ? (
              <div className="grid w-full gap-2 sm:grid-cols-[2fr_3fr]">
                <BankField
                  ariaLabel={`${group.title} ${item.label || '항목'} 은행`}
                  value={item.bank}
                  onChange={bank =>
                    onChange(patchById(items, item.id, { bank }))
                  }
                />
                <Input
                  aria-label={`${group.title} ${item.label || '항목'} 계좌번호`}
                  placeholder="계좌번호 (선택)"
                  inputMode="numeric"
                  autoComplete="off"
                  value={item.accountNumber}
                  maxLength={40}
                  onChange={event =>
                    onChange(
                      patchById(items, item.id, {
                        accountNumber: event.target.value,
                      })
                    )
                  }
                />
                <div className="grid grid-cols-2 gap-2 sm:contents">
                  {TRANSFER_NAME_FIELDS.map(({ key, label, placeholder }) => (
                    <label
                      key={key}
                      className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground"
                    >
                      {label}
                      <Input
                        aria-label={`${group.title} ${item.label || '항목'} ${label}`}
                        placeholder={placeholder}
                        autoComplete="off"
                        className="px-3 font-normal text-foreground sm:px-4"
                        maxLength={60}
                        value={item[key]}
                        onChange={event =>
                          onChange(
                            patchById(items, item.id, {
                              [key]: event.target.value,
                            })
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-2"
        onClick={() =>
          onChange([...items, createBalanceItem(createItemId(groupId))])
        }
      >
        <PlusIcon aria-hidden="true" />
        {group.title} 항목 추가
      </Button>
      {hasAccountFields ? (
        <div className="mt-2 flex flex-col gap-2 border-t border-hairline-soft pt-3">
          <p className="text-xs text-muted-foreground">
            송금 정보는 이 기기에만 저장돼요. 예금주와 입금자명은 보고서에
            그대로 인쇄돼요.
          </p>
          <Button asChild variant="outline" size="sm" className="self-start">
            <Link href={`${PLANNER_BASE_PATH}/balance?view=payments`}>
              납부 내역에서 건별로 관리
              <ChevronRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function BalanceCalculator() {
  const { state, update } = usePlanner();
  const summary = useMemo(
    () => calculateBalanceSummary(state.balance.groups),
    [state.balance.groups]
  );
  const chartData = useMemo(() => buildBalanceChartData(summary), [summary]);

  const setGroup = (groupId: BalanceGroupId, items: BalanceItem[]) =>
    update(current => ({
      ...current,
      balance: {
        ...current.balance,
        groups: { ...current.balance.groups, [groupId]: items },
      },
    }));

  const setPurchaseType = (purchaseType: PurchaseType) =>
    update(current => ({
      ...current,
      balance: {
        purchaseType,
        // 금액·송금 정보를 아직 넣지 않았으면 구입 유형에 맞는 기본 항목으로 바꾼다.
        groups: hasBalanceInput(current.balance.groups)
          ? current.balance.groups
          : createBalanceTemplate(purchaseType),
      },
    }));

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby="balance-chart-title"
        className="rounded-lg border border-hairline-soft bg-card px-4 py-4"
      >
        <h2
          id="balance-chart-title"
          className="mb-3 text-base leading-[1.35] font-semibold tracking-[-0.01em]"
        >
          납부 현황
        </h2>
        <BalanceChart data={chartData} />
      </section>

      <div className="flex items-center gap-1.5">
        <ToggleGroup
          type="single"
          value={state.balance.purchaseType}
          onValueChange={value =>
            value && setPurchaseType(value as PurchaseType)
          }
          aria-label="구입 유형"
          className="justify-start"
        >
          <ToggleGroupItem variant="outline" value="presale">
            분양권 입주
          </ToggleGroupItem>
          <ToggleGroupItem variant="outline" value="resale">
            일반 매매
          </ToggleGroupItem>
        </ToggleGroup>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="구입 유형 안내"
              className="rounded-full text-muted-foreground hover:bg-cream-soft hover:text-foreground"
            >
              <InfoIcon aria-hidden="true" className="size-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-64 rounded-lg border-hairline-strong bg-popover px-3.5 py-2.5 text-[0.8125rem] leading-[1.5] text-pretty text-muted-foreground shadow-card"
          >
            {hasBalanceInput(state.balance.groups)
              ? '금액이나 송금 정보를 입력하면 구입 유형을 바꿔도 기존 항목은 그대로 유지돼요.'
              : '구입 유형을 고르면 기본 항목 이름이 분양권 입주·일반 매매에 맞게 바뀌어요.'}
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-hairline bg-card px-4 py-3.5">
          <p className="text-[0.8125rem] leading-[1.4] text-muted-foreground">
            납부할 잔금 (①−②)
          </p>
          <p
            className="mt-1 text-xl leading-[1.25] font-bold tracking-[-0.01em] whitespace-nowrap tabular-nums"
            data-testid="balance-due"
          >
            {formatWon(summary.balanceDue)}
          </p>
        </div>
        <div className="rounded-lg border border-primary/30 bg-cream-soft px-4 py-3.5">
          <p className="text-[0.8125rem] leading-[1.4] text-muted-foreground">
            잔금 필요 현금 (③−④)
          </p>
          <p
            className="mt-1 text-xl leading-[1.25] font-bold tracking-[-0.01em] whitespace-nowrap text-primary-deep tabular-nums"
            data-testid="balance-cash-needed"
          >
            {formatWon(summary.cashNeeded)}
          </p>
        </div>
      </div>

      {summary.hasMismatch ? (
        <div
          role="alert"
          className="flex flex-col gap-1.5 rounded-lg border border-amber-700/30 bg-amber-50 px-4 py-3 text-sm leading-[1.5] text-pretty dark:bg-amber-950/40"
        >
          <StatusBadge tone="warning">확인 필요</StatusBadge>
          <p>
            ③ 앞으로 낼 금액이 ①−② 납부할 잔금보다{' '}
            <strong className="whitespace-nowrap tabular-nums">
              {formatWon(Math.abs(summary.mismatchAmount))}
            </strong>{' '}
            {summary.mismatchAmount > 0
              ? '많습니다. 중복 입력이 없는지'
              : '적습니다. 빠진 항목이 없는지'}{' '}
            확인하세요.
          </p>
        </div>
      ) : summary.hasInput ? (
        <div>
          <StatusBadge tone="ok">③ 합계가 ①−②와 일치해요</StatusBadge>
        </div>
      ) : null}

      {BALANCE_GROUPS.map(group => (
        <BalanceGroupSection
          key={group.id}
          groupId={group.id}
          items={state.balance.groups[group.id]}
          onChange={items => setGroup(group.id, items)}
        />
      ))}
    </div>
  );
}

export function BalanceScreen() {
  const [view, setView] = useQueryState(
    'view',
    parseAsStringLiteral(BALANCE_VIEWS).withDefault('calc').withOptions({
      history: 'replace',
      shallow: true,
    })
  );

  const handleViewChange = (next: string) => {
    if (next === 'payments' || next === 'calc') {
      void setView(next);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PlannerScreenIntro description="잔금 계산과 대출 실행일 납부 내역을 정리해요." />
      <Tabs value={view} onValueChange={handleViewChange}>
        <TabsList className="mb-4">
          <TabsTrigger value="calc">잔금 계산</TabsTrigger>
          <TabsTrigger value="payments">납부 내역·계좌</TabsTrigger>
        </TabsList>
        <TabsContent value="calc">
          <BalanceCalculator />
        </TabsContent>
        <TabsContent value="payments">
          <PaymentsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
