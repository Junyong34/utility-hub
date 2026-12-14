'use client';

import Link from 'next/link';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  AutoFillProvenanceHint,
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
} from '@/shared/domain/money-formatting';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  LEGAL_CAP_PERCENT,
  MAX_AMOUNT,
  parseAmountText,
  parseRateText,
  sanitizeAmountText,
  sanitizeRateText,
  type ConversionMode,
  type DepositChange,
  type RentConversionField,
} from '../public.ts';
import { RentConversionResultView } from '../ui.ts';
import { ShareButton } from './ShareButton.tsx';
import { useRentConversion } from './useRentConversion.ts';

const MODE_OPTIONS: { value: ConversionMode; label: string }[] = [
  { value: 'to-rent', label: '전세→월세' },
  { value: 'to-jeonse', label: '월세→전세' },
  { value: 'adjust', label: '보증금 조정' },
];

const CHANGE_OPTIONS: { value: DepositChange; label: string }[] = [
  { value: 'up', label: '보증금 올리기' },
  { value: 'down', label: '보증금 내리기' },
];

const DEPOSIT_STEPS = [
  { amount: 100_000_000, label: '+1억' },
  { amount: 10_000_000, label: '+1천만' },
  { amount: 1_000_000, label: '+1백만' },
];

const RENT_STEPS = [
  { amount: 100_000, label: '+10만' },
  { amount: 10_000, label: '+1만' },
];

interface AmountFieldProps {
  id: string;
  label: string;
  value: string;
  steps: { amount: number; label: string }[];
  error?: string;
  onChange: (value: string) => void;
}

function AmountField({
  id,
  label,
  value,
  steps,
  error,
  onChange,
}: AmountFieldProps) {
  const amount = parseAmountText(value);

  return (
    <div className="space-y-2">
      <AmountInputField
        id={id}
        label={label}
        value={formatNumberWithCommas(value)}
        onChange={raw => onChange(sanitizeAmountText(raw))}
        placeholder="0"
        unitText="원"
        summaryText={
          amount === null ? undefined : formatCurrencyToKoreanUnits(amount)
        }
        quickActions={[
          ...steps.map(step => ({
            ...step,
            onSelect: () =>
              onChange(
                String(Math.min(MAX_AMOUNT, (amount ?? 0) + step.amount))
              ),
          })),
          { amount: 0, label: '지우기', onSelect: () => onChange('') },
        ]}
      />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface RentConversionFormProps {
  /** 중개보수 계산기가 아직 없으면 null */
  brokerageCalculatorHref: string | null;
}

export function RentConversionForm({
  brokerageCalculatorHref,
}: RentConversionFormProps) {
  const {
    query,
    result,
    isSharePreview,
    autoFilledFields,
    suggestionItems,
    shareUrl,
    update,
    reset,
    resetAll,
    returnToMine,
    applySharePreview,
  } = useRentConversion();
  const errorFor = (field: RentConversionField) =>
    result.status === 'invalid' && result.field === field
      ? result.message
      : undefined;
  const rateError = errorFor('rate');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={reset}
          onResetAll={resetAll}
          scopeLabel="전월세 전환율 계산기"
        />
      </div>

      {isSharePreview ? (
        <SharePreviewBanner
          onReturnToMine={returnToMine}
          onApplyShared={applySharePreview}
        />
      ) : null}

      {!isSharePreview && suggestionItems.length > 0 ? (
        <SharedSuggestionBanner items={suggestionItems} />
      ) : null}

      <Card>
        <CardContent className="space-y-6">
          <SegmentedControl
            label="전환 방향"
            value={query.mode}
            options={MODE_OPTIONS}
            onChange={mode => update({ mode })}
          />

          {query.mode === 'to-rent' ? (
            <>
              <AmountField
                id="rent-conversion-jeonse"
                label="전세 보증금"
                value={query.jeonse}
                steps={DEPOSIT_STEPS}
                error={errorFor('jeonse')}
                onChange={jeonse => update({ jeonse })}
              />
              {!isSharePreview ? (
                <AutoFillProvenanceHint
                  sourceTool={autoFilledFields.jeonse}
                  fieldLabel="전세 보증금"
                />
              ) : null}
              <AmountField
                id="rent-conversion-keep"
                label="남길 보증금"
                value={query.keep}
                steps={DEPOSIT_STEPS}
                error={errorFor('keep')}
                onChange={keep => update({ keep })}
              />
            </>
          ) : (
            <>
              <AmountField
                id="rent-conversion-deposit"
                label="지금 보증금"
                value={query.deposit}
                steps={DEPOSIT_STEPS}
                onChange={deposit => update({ deposit })}
              />
              {!isSharePreview ? (
                <AutoFillProvenanceHint
                  sourceTool={autoFilledFields.deposit}
                  fieldLabel="보증금"
                />
              ) : null}
              <AmountField
                id="rent-conversion-rent"
                label="지금 월세"
                value={query.rent}
                steps={RENT_STEPS}
                error={errorFor('rent')}
                onChange={rent => update({ rent })}
              />
              {!isSharePreview ? (
                <AutoFillProvenanceHint
                  sourceTool={autoFilledFields.rent}
                  fieldLabel="월세"
                />
              ) : null}
            </>
          )}

          {query.mode === 'adjust' ? (
            <>
              <SegmentedControl
                label="보증금 조정 방향"
                value={query.change}
                options={CHANGE_OPTIONS}
                onChange={change => update({ change })}
              />
              <AmountField
                id="rent-conversion-amount"
                label={query.change === 'up' ? '올릴 보증금' : '내릴 보증금'}
                value={query.amount}
                steps={DEPOSIT_STEPS}
                error={errorFor('amount')}
                onChange={amount => update({ amount })}
              />
            </>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="rent-conversion-rate" className="font-bold">
              전환율 (연)
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="rent-conversion-rate"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={query.rate}
                onChange={event =>
                  update({ rate: sanitizeRateText(event.target.value) })
                }
                placeholder={`예: ${LEGAL_CAP_PERCENT}`}
                aria-invalid={rateError !== undefined}
                aria-describedby="rent-conversion-rate-help"
                className="max-w-28 text-end text-lg tabular-nums"
              />
              <span className="text-muted-foreground">%</span>
              {parseRateText(query.rate) === LEGAL_CAP_PERCENT ? null : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => update({ rate: String(LEGAL_CAP_PERCENT) })}
                >
                  상한 {LEGAL_CAP_PERCENT}%로
                </Button>
              )}
            </div>
            <p
              id="rent-conversion-rate-help"
              className="text-sm text-muted-foreground"
            >
              처음 값은 법정 상한이에요. 합의한 전환율이 있으면 바꿔 넣으세요.
            </p>
            {rateError ? (
              <p role="alert" className="text-sm text-destructive">
                {rateError}
              </p>
            ) : null}
          </div>

          <RentConversionResultView result={result} />

          <div className="flex flex-wrap gap-2">
            <ShareButton url={shareUrl} />
            <Button type="button" variant="outline" onClick={reset}>
              <RotateCcw aria-hidden="true" className="size-4" />
              초기화
            </Button>
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="rent-conversion-next" className="space-y-3">
        <h2 id="rent-conversion-next" className="text-lg font-bold">
          다음 단계
        </h2>
        <div className="flex flex-wrap gap-2">
          {brokerageCalculatorHref ? (
            <Button asChild variant="secondary">
              <Link href={brokerageCalculatorHref}>
                중개보수 계산
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="secondary">
            <Link href="/moving">
              이사 준비 안내
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
