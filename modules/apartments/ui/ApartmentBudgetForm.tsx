import * as React from 'react';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { WonInput } from '@/shared/ui/won-input';
import type {
  ApartmentBudget,
  ApartmentBudgetResult,
} from '../domain/budget.ts';

type Buyer = 'none' | 'first-time' | 'owner';

export interface ApartmentBudgetFormProps {
  disabled: boolean;
  /** 예산을 계산할 때 쓰는 시군구 이름 */
  regionName: string;
  budget: ApartmentBudget | null;
  result: ApartmentBudgetResult | null;
  onApply: (budget: ApartmentBudget) => void;
  onClear: () => void;
}

function buyerOf(budget: ApartmentBudget | null): Buyer {
  if (budget && budget.ownedHouseCount > 0) return 'owner';
  return budget?.reliefType ?? 'none';
}

/** 고른 지역에서 보유 현금과 연소득으로 살 수 있는 집값을 구하는 입력란 */
export function ApartmentBudgetForm({
  disabled,
  regionName,
  budget,
  result,
  onApply,
  onClear,
}: ApartmentBudgetFormProps) {
  const [editing, setEditing] = React.useState(false);

  if (budget && result && !editing) {
    return (
      <section
        aria-label="내 예산"
        data-testid="apartment-budget-result"
        className="space-y-1.5 rounded-lg bg-surface px-3 py-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <p role="status" className="text-sm font-semibold break-keep">
            {result.maxPriceWon > 0
              ? `${regionName}에서 ${formatCurrencyToKoreanUnits(result.maxPriceWon)} 이하 집을 살 수 있어요`
              : `이 예산으로는 ${regionName}에서 살 수 있는 집값이 나오지 않아요`}
          </p>
          <div className="flex shrink-0 gap-1">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => setEditing(true)}
            >
              예산 바꾸기
            </Button>
            <Button type="button" size="xs" variant="ghost" onClick={onClear}>
              지우기
            </Button>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground break-keep">
          {result.maxPriceWon > 0
            ? `내 현금 ${formatCurrencyToKoreanUnits(budget.heldCashWon)} · 대출 ${
                result.loanWon > 0
                  ? formatCurrencyToKoreanUnits(result.loanWon)
                  : '없음'
              }. 취득세·중개보수·이사비와 예비비 5%까지 낼 수 있는 가격이에요.`
            : '현금이나 연소득을 바꾸거나 다른 지역을 골라 보세요.'}
          {result.loanHeldForOwner
            ? ' 수도권에서 집이 있으면 대출 조건이 달라져 대출 없이 계산했어요.'
            : ' 다른 대출이 없다고 보고 추정한 금액이라 은행 심사 결과와 다를 수 있어요.'}
          {result.loanRulesCheckedUntil
            ? ` 대출 기준은 ${result.loanRulesCheckedUntil}까지 확인한 내용이에요.`
            : ''}
        </p>
      </section>
    );
  }

  return (
    <form
      aria-label="내 예산"
      data-testid="apartment-budget-form"
      className="space-y-2.5 rounded-lg bg-surface px-3 py-2.5"
      onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const buyer = data.get('buyer') as Buyer;
        onApply({
          heldCashWon: parseWonAmount(String(data.get('cash'))) ?? 0,
          annualIncomeWon: parseWonAmount(String(data.get('income'))) ?? 0,
          ownedHouseCount: buyer === 'owner' ? 1 : 0,
          reliefType: buyer === 'first-time' ? 'first-time' : 'none',
        });
        setEditing(false);
      }}
    >
      <p className="text-sm font-semibold break-keep">
        {regionName}에서 내 예산에 맞는 단지 찾기
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="budget-cash" className="text-xs">
            가진 현금 (원)
          </Label>
          <WonInput
            id="budget-cash"
            name="cash"
            required
            disabled={disabled}
            min={1}
            defaultValue={
              budget ? formatNumberWithCommas(budget.heldCashWon) : ''
            }
            placeholder="300,000,000"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="budget-income" className="text-xs">
            연소득 (세전, 원)
          </Label>
          <WonInput
            id="budget-income"
            name="income"
            disabled={disabled}
            defaultValue={
              budget ? formatNumberWithCommas(budget.annualIncomeWon) : ''
            }
            placeholder="비우면 대출 없이"
          />
        </div>
      </div>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <Label htmlFor="budget-buyer" className="text-xs">
            지금 가진 집
          </Label>
          <select
            id="budget-buyer"
            name="buyer"
            disabled={disabled}
            defaultValue={buyerOf(budget)}
            className="flex h-10 w-full rounded-md border border-input bg-canvas px-2 text-base md:text-sm"
          >
            <option value="none">없어요</option>
            <option value="first-time">없고, 생애 첫 집이에요</option>
            <option value="owner">1채 있어요</option>
          </select>
        </div>
        <Button type="submit" size="sm" disabled={disabled} className="h-10">
          살 수 있는 집 보기
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        입력한 금액은 이 탭에만 두고 서버로 보내지 않아요.
      </p>
    </form>
  );
}
