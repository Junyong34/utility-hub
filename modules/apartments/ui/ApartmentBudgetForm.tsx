import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { LoanCriteria } from '@/modules/tools/mortgage-limit-calculator/ui';
import { type MortgageLimitResult } from '@/modules/tools/mortgage-limit-calculator/public';
import { DEFAULT_QUICK_CALC_CONDITIONS } from '../domain/quick-calculation.ts';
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
  asOfDate: string;
  manualPrice: boolean;
  onDetail: (data: FormData) => void;
  onDirectInput: () => void;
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

/** 고른 지역에서 보유 현금과 연소득으로 살 수 있는 집값을 구하는 입력란. 처음에는 접어 둔다. */
export function ApartmentBudgetForm({
  asOfDate,
  manualPrice,
  onDetail,
  onDirectInput,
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
        <div className="flex flex-col items-start justify-between gap-2 min-[360px]:flex-row">
          <p role="status" className="text-sm font-semibold break-keep">
            {result.maxPriceWon === null ? (
              '대출 기준을 확인 중이에요'
            ) : result.maxPriceWon > 0 ? (
              <>
                {regionName}에서 검색할 집값{' '}
                <span className="block text-base tabular-nums">
                  {formatCurrencyToKoreanUnits(result.maxPriceWon)} 이하
                </span>
              </>
            ) : (
              '이 예산에 맞는 집값을 찾지 못했어요'
            )}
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
        {manualPrice ? (
          <p className="text-xs font-semibold">
            검색에는 직접 설정한 가격을 적용하고 있어요.
          </p>
        ) : null}
        {result.maxPriceWon === null ? (
          <div className="space-y-2 text-xs leading-relaxed">
            <p>
              오늘 적용할 기준을 확인할 때까지 대출을 포함한 예산으로 단지를
              거르지 않아요.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onApply({ ...budget, cashOnly: true })}
              >
                현금만으로 찾기
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={onDirectInput}
              >
                대출액 직접 입력하기
              </Button>
            </div>
          </div>
        ) : result.maxPriceWon === 0 ? (
          <p className="text-xs">예산을 바꾸거나 다른 지역을 골라 보세요.</p>
        ) : result.mortgage ? (
          <BudgetBreakdown
            mortgage={result.mortgage}
            cash={result.requiredCashWon}
            asOfDate={asOfDate}
          />
        ) : (
          <p className="text-xs leading-relaxed">
            {budget.cashOnly
              ? '입력한 연소득은 그대로 두고 현금만 계산했어요.'
              : result.loanHeldForOwner
                ? '기존 집 처분 조건을 확인해야 해서 현금만 계산했어요.'
                : '연소득이 없어 현금만 계산했어요.'}{' '}
            필요한 현금 {formatCurrencyToKoreanUnits(result.requiredCashWon)}
          </p>
        )}
      </section>
    );
  }

  return (
    <form
      aria-label="내 예산"
      data-testid="apartment-budget-form"
      className="rounded-lg bg-surface px-3"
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
      {/* 예산을 바꾸다가 접으면 앞서 계산한 결과로 돌아간다. */}
      <details
        open={editing}
        onToggle={event => {
          if (!event.currentTarget.open) setEditing(false);
        }}
        className="group/budget"
      >
        <summary className="-mx-3 flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 text-sm font-semibold break-keep [&::-webkit-details-marker]:hidden">
          <span>{regionName}에서 내 예산에 맞는 단지 찾기</span>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground group-open/budget:rotate-180"
          />
        </summary>
        <div className="space-y-2.5 pt-1 pb-2.5">
          <div className="text-xs leading-relaxed text-muted-foreground break-keep">
            <p>
              소득과 기존 대출에 따라 살 수 있는 집값이 달라져요. 은행
              주택담보대출 기준으로, 다른 대출이 없다고 가정해요.
            </p>
            <a
              href="/tools/affordable-home-price-calculator"
              onClick={event => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                const form = event.currentTarget.closest('form');
                if (form) onDetail(new FormData(form));
              }}
              className="inline-block pt-1 font-semibold text-primary-text underline underline-offset-4"
            >
              기존 대출까지 넣고 계산하기
            </a>
            <LoanCriteria asOfDate={asOfDate} />
          </div>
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
            <Button
              type="submit"
              size="sm"
              disabled={disabled}
              className="h-10"
            >
              살 수 있는 집 보기
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            입력한 금액은 이 탭에만 두고 서버로 보내지 않아요.
          </p>
        </div>
      </details>
    </form>
  );
}

function BudgetBreakdown({
  mortgage,
  cash,
  asOfDate,
}: {
  mortgage: MortgageLimitResult;
  cash: number;
  asOfDate: string;
}) {
  const {
    policySelection,
    ltvRatio,
    ltvLimit,
    dsrLimit,
    priceCapLimit,
    bindingReasons,
    commitmentAmount,
    netDisbursementAmount,
  } = mortgage;
  const { annualRateText, termYears } = DEFAULT_QUICK_CALC_CONDITIONS;
  const rows = [
    {
      id: 'dsr',
      name: '소득 기준',
      value: dsrLimit,
      label: `DSR ${policySelection.preset.regulatoryLimit}%`,
    },
    {
      id: 'ltv',
      name: '담보 기준',
      value: ltvLimit,
      label: `LTV ${Math.round(ltvRatio * 100)}%`,
    },
    {
      id: 'price-cap',
      name: '지역별 총액 상한',
      value: priceCapLimit,
      label: '',
    },
  ] as const;
  const binding = rows
    .filter(row => bindingReasons.includes(row.id))
    .map(row => row.name);
  const won = formatCurrencyToKoreanUnits;
  return (
    <div className="space-y-1 text-xs leading-relaxed break-keep">
      <p>
        {binding.length > 1
          ? `${binding.join('과 ')}이 같은 금액으로 한도를 정해요.`
          : bindingReasons[0] === 'ltv'
            ? '이 집값에서는 소득보다 담보 기준이 한도를 정해요.'
            : bindingReasons[0] === 'dsr'
              ? '연소득으로 갚을 수 있는 금액이 대출 한도를 정해요.'
              : '이 지역과 집값에 적용되는 대출 총액 상한에 닿았어요.'}
      </p>
      <p className="text-muted-foreground">
        예상 약정액 {won(commitmentAmount)}
        {commitmentAmount !== netDisbursementAmount
          ? ` · 방공제 후 ${won(netDisbursementAmount)}`
          : ''}
      </p>
      <details>
        <summary className="cursor-pointer py-1 font-semibold text-primary-text">
          이 가격이 나온 이유
        </summary>
        <div className="space-y-2 border-t border-hairline-soft pt-2">
          <dl className="space-y-1">
            {rows.map(({ id, name, value, label }) =>
              value === null ? null : (
                <div
                  key={id}
                  className="flex flex-wrap justify-between gap-x-1"
                >
                  <dt>
                    {name} {label}
                  </dt>
                  <dd className="tabular-nums">
                    {bindingReasons.includes(id) ? (
                      <strong>한도 결정 · </strong>
                    ) : null}
                    {won(value)}
                  </dd>
                </div>
              )
            )}
          </dl>
          <p>
            이 가격에서 필요한 현금은 <strong>{won(cash)}</strong>이에요. 은행이
            소액임차인 보호를 위해 빼는 돈(방공제)을 반영하고
            취득세·중개보수·이사비와 예비비 5%를 더했어요.
          </p>
          <p>
            보유 현금으로 비용까지 낼 수 있는 집값을 1,000만원 단위로 찾았어요.
            생활비와 기존 대출은 제외해 실제 예산과 다를 수 있어요.
          </p>
          <p className="text-muted-foreground">
            전용 84㎡ · 매매가를 담보 시가로 가정 · 변동 연 {annualRateText}% ·{' '}
            {termYears}년 원리금균등 · 심사 시에만 {mortgage.appliedStressRate}
            %p 가산
          </p>
          <p>
            {asOfDate} 기준 ·{' '}
            <a
              className="underline"
              href={policySelection.preset.sources[0].url}
              target="_blank"
              rel="noopener noreferrer"
            >
              DSR 근거
            </a>{' '}
            ·{' '}
            <a
              className="underline"
              href={mortgage.mortgagePolicy.sources[0].url}
              target="_blank"
              rel="noopener noreferrer"
            >
              담보·총액 근거
            </a>
          </p>
        </div>
      </details>
    </div>
  );
}
