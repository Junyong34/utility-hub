'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { Button } from '@/shared/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/collapsible';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
} from '@/shared/domain/money-formatting';
import {
  MAX_WON_INPUT,
  PRICE_BASES,
  type AreaUnit,
  type PriceMode,
} from '../public.ts';
import { PRICE_BASIS_LABELS, UnitPriceResultView } from '../ui.ts';
import type {
  AreaByBasis,
  usePyeongCalculator,
} from './usePyeongCalculator.ts';

const MODE_OPTIONS = [
  { value: 'unit', label: '매매가 → 평단가' },
  { value: 'total', label: '평단가 → 매매가' },
] as const satisfies readonly { value: PriceMode; label: string }[];

const BASIS_OPTIONS = PRICE_BASES.map(value => ({
  value,
  label: PRICE_BASIS_LABELS[value],
}));

const AMOUNT_FIELDS = {
  unit: {
    label: '매매가',
    emptyText: '매매가를 입력하면 바로 계산해요.',
    placeholder: '예: 800,000,000',
    quickActions: [
      { amount: 10_000_000, label: '+1천만' },
      { amount: 100_000_000, label: '+1억' },
      { amount: 500_000_000, label: '+5억' },
    ],
  },
  total: {
    label: '평당 가격',
    emptyText: '평당 가격을 입력하면 바로 계산해요.',
    placeholder: '예: 25,000,000',
    quickActions: [
      { amount: 1_000_000, label: '+100만' },
      { amount: 5_000_000, label: '+500만' },
      { amount: 10_000_000, label: '+1천만' },
    ],
  },
} as const;

interface UnitPriceSectionProps {
  unit: AreaUnit;
  areas: AreaByBasis;
  price: ReturnType<typeof usePyeongCalculator>['price'];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** 평수 계산 결과에 가격을 더해 평단가·매매가를 계산하는 접힘 영역 */
export function UnitPriceSection({
  unit,
  areas,
  price,
  open: controlledOpen,
  onOpenChange,
}: UnitPriceSectionProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(
    price.hasSharedPrice
  );
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  const { priceMode, basis, amount, amountText, totalPrice } = price;
  const field = AMOUNT_FIELDS[priceMode];

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="rounded-lg border border-hairline-soft"
    >
      <h2>
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="group h-auto min-h-11 w-full whitespace-normal text-start wrap-anywhere justify-between px-4 py-3 text-base font-semibold"
          >
            가격 넣고 평단가 보기
            <ChevronDown
              aria-hidden="true"
              className="size-4 transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
            />
          </Button>
        </CollapsibleTrigger>
      </h2>

      <CollapsibleContent className="space-y-4 px-4 pt-2 pb-4">
        <SegmentedControl
          label="가격 계산 방향"
          value={priceMode}
          options={MODE_OPTIONS}
          onChange={price.setPriceMode}
        />

        {priceMode === 'total' ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              입력할 평단가가 어느 면적 기준인지 골라 주세요.
            </p>
            <SegmentedControl
              label="평단가 기준 면적"
              value={basis}
              options={BASIS_OPTIONS}
              onChange={price.setBasis}
            />
          </div>
        ) : null}

        <AmountInputField
          id={`pyeong-${priceMode}-amount`}
          label={field.label}
          value={formatNumberWithCommas(amountText)}
          onChange={price.setAmount}
          placeholder={field.placeholder}
          unitText="원"
          summaryText={
            amount === null ? undefined : formatCurrencyToKoreanUnits(amount)
          }
          quickActions={field.quickActions.map(action => ({
            ...action,
            onSelect: () =>
              price.setAmount(
                String(Math.min((amount ?? 0) + action.amount, MAX_WON_INPUT))
              ),
          }))}
        />
        {amountText !== '' && amount === null ? (
          <p role="alert" className="text-sm text-destructive">
            0원보다 크고 1,000억원 이하인 금액으로 입력해 주세요.
          </p>
        ) : null}

        <div
          data-testid="unit-price-result"
          aria-live="polite"
          className="space-y-3"
        >
          {amount === null ? (
            <p className="text-sm text-muted-foreground">{field.emptyText}</p>
          ) : totalPrice === null ? (
            <p className="text-sm text-muted-foreground">
              {PRICE_BASIS_LABELS[basis]}으로 계산하려면 위에서{' '}
              {basis === 'supply' ? '공급면적' : '전용면적'}을 올바르게 입력해
              주세요.
            </p>
          ) : (
            <>
              {priceMode === 'total' ? (
                <p className="text-sm text-muted-foreground">
                  {PRICE_BASIS_LABELS[basis]} 매매가
                  <span className="mt-1 block text-2xl font-bold tabular-nums text-primary-text">
                    약 {formatCurrencyToKoreanUnits(totalPrice)}
                  </span>
                </p>
              ) : null}
              <UnitPriceResultView
                areas={areas}
                unitPrices={price.unitPrices}
              />
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {unit === 'pyeong'
            ? '위에 평으로 입력한 면적은 전용면적으로 보고 계산해요. '
            : null}
          면적은 반올림하지 않은 값(1평 = 3.3058㎡)으로 계산하고, 금액만 원
          단위로 반올림해요.
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}
