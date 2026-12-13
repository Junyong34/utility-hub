'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { PlusIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import {
  classifyNecessaryExpense,
  COST_QUICK_ADD_LABELS,
  NECESSARY_EXPENSE_SOURCE,
  summarizeCosts,
  type CostItem,
} from '../../public';
import { AmountInput } from '../../ui/planner/AmountInput';
import { formatWonShort } from '../../ui/planner/format';
import { ProgressBar } from '../../ui/planner/ProgressBar';
import { createItemId } from './ids';
import { ItemOrderControls } from './ItemOrderControls';
import { moveById, patchById, removeById } from './list-actions';
import { PlannerScreenIntro } from './PlannerScreenIntro';
import { usePlanner } from './PlannerProvider';

function createCost(label: string): CostItem {
  return {
    id: createItemId('cost'),
    label,
    estimated: 0,
    actual: 0,
    done: false,
    memo: '',
  };
}

/** 부대비용: 예상·실제 금액, 완료 여부, 메모 */
export function CostsScreen({ children }: { children?: ReactNode }) {
  const { state, update } = usePlanner();
  const [newLabel, setNewLabel] = useState('');
  const [remainingOnly, setRemainingOnly] = useState(false);
  const costs = state.costs;
  const summary = useMemo(() => summarizeCosts(costs), [costs]);
  const existingLabels = new Set(costs.map(cost => cost.label));
  const visible = remainingOnly ? costs.filter(cost => !cost.done) : costs;

  const setCosts = (next: CostItem[]) =>
    update(current => ({ ...current, costs: next }));
  const addCost = (label: string) => setCosts([...costs, createCost(label)]);

  return (
    <div className="flex flex-col gap-5">
      <PlannerScreenIntro description="세금·수수료·이사·시공 비용을 예상과 실제로 나눠 관리해요." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="전체 예상액"
          value={formatWonShort(summary.totalEstimated)}
        />
        <StatTile
          label="실제 지출"
          value={formatWonShort(summary.totalActual)}
        />
        <StatTile
          label="아직 내지 않은 금액"
          value={formatWonShort(summary.unpaidAmount)}
          emphasis
        />
        <StatTile
          label="완료율"
          value={`${summary.completionPercent}%`}
          hint={`${summary.doneCount} / ${summary.totalCount}건`}
        />
      </div>
      <ProgressBar
        percent={summary.completionPercent}
        label="부대비용 완료율"
      />

      <section aria-labelledby="cost-quick-add" className="flex flex-col gap-2">
        <h2 id="cost-quick-add" className="text-sm font-semibold">
          빠른 추가
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {COST_QUICK_ADD_LABELS.map(label => (
            <Button
              key={label}
              type="button"
              size="xs"
              variant={existingLabels.has(label) ? 'outline' : 'cream'}
              onClick={() => addCost(label)}
              aria-label={`${label} 추가${existingLabels.has(label) ? ' (이미 있음)' : ''}`}
            >
              <PlusIcon aria-hidden="true" />
              {label}
            </Button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={event => {
            event.preventDefault();
            if (!newLabel.trim()) return;
            addCost(newLabel.trim());
            setNewLabel('');
          }}
        >
          <Input
            aria-label="새 부대비용 항목 이름"
            placeholder="직접 추가 (예: 커튼)"
            value={newLabel}
            maxLength={60}
            onChange={event => setNewLabel(event.target.value)}
          />
          <Button type="submit" variant="outline">
            추가
          </Button>
        </form>
      </section>

      <section aria-labelledby="cost-list" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 id="cost-list" className="font-semibold">
            항목 {costs.length}개
          </h2>
          <div className="flex items-center gap-2">
            <Checkbox
              id="cost-remaining-only"
              checked={remainingOnly}
              onCheckedChange={checked => setRemainingOnly(checked === true)}
            />
            <Label htmlFor="cost-remaining-only" className="text-sm">
              남은 항목만
            </Label>
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="rounded-lg border border-dashed border-hairline-strong px-4 py-6 text-center text-sm text-muted-foreground">
            {costs.length === 0
              ? '빠른 추가 버튼으로 취득세·법무사 수수료부터 넣어 보세요.'
              : '남은 항목이 없어요.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {visible.map(cost => {
              const index = costs.findIndex(item => item.id === cost.id);
              const name = cost.label || '부대비용';
              const expense = classifyNecessaryExpense(cost.label);
              const patch = (value: Partial<CostItem>) =>
                setCosts(patchById(costs, cost.id, value));

              return (
                <li
                  key={cost.id}
                  data-testid="cost-row"
                  className={cn(
                    'rounded-lg border border-hairline-soft bg-card px-3 py-3',
                    cost.done && 'bg-surface'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={cost.done}
                      onCheckedChange={checked =>
                        patch({ done: checked === true })
                      }
                      aria-label={`${name} 완료`}
                    />
                    <Input
                      aria-label="부대비용 항목 이름"
                      value={cost.label}
                      maxLength={60}
                      onChange={event => patch({ label: event.target.value })}
                      className={cn(
                        'h-9',
                        cost.done && 'text-muted-foreground line-through'
                      )}
                    />
                    <ItemOrderControls
                      label={name}
                      isFirst={index === 0}
                      isLast={index === costs.length - 1}
                      onMove={offset =>
                        setCosts(moveById(costs, cost.id, offset))
                      }
                      onRemove={() => setCosts(removeById(costs, cost.id))}
                    />
                  </div>
                  {expense.eligible ? (
                    <div
                      data-testid="necessary-expense-notice"
                      className="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-cream-soft/70 px-2.5 py-1.5 text-xs"
                    >
                      <StatusBadge tone="ok">{expense.badgeLabel}</StatusBadge>
                      <span className="text-muted-foreground">
                        {expense.guidance}
                      </span>
                    </div>
                  ) : null}
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                      예상
                      <AmountInput
                        ariaLabel={`${name} 예상 금액`}
                        value={cost.estimated}
                        onChange={estimated => patch({ estimated })}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                      실제
                      <AmountInput
                        ariaLabel={`${name} 실제 금액`}
                        value={cost.actual}
                        onChange={actual => patch({ actual })}
                      />
                    </label>
                    <Input
                      aria-label={`${name} 메모`}
                      placeholder="메모 (선택)"
                      value={cost.memo}
                      maxLength={200}
                      onChange={event => patch({ memo: event.target.value })}
                      className="col-span-2 self-end sm:col-span-1"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p
          id="necessary-expenses"
          data-testid="necessary-expense-source"
          className="scroll-mt-28 rounded-lg border border-hairline-soft bg-surface/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground"
        >
          <strong className="font-semibold text-foreground">
            양도소득세 필요경비 증빙 안내
          </strong>{' '}
          · {NECESSARY_EXPENSE_SOURCE}. 취득세·매매계약서 인지세·소유권 이전
          법무사 보수·국민주택채권 매각차손·매수 중개보수는 추후 매도 시
          필요경비 공제 대상일 수 있어 영수증·세금계산서 등 적격증빙을 보관하는
          것이 좋아요. 이사비용·입주청소·줄눈·가전 설치 등은 제외됩니다.
        </p>
        {children}
      </section>
    </div>
  );
}
