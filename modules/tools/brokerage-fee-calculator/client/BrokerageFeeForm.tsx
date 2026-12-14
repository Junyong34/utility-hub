'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  AutoFillProvenanceHint,
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import type { CalculatorToolId } from '@/modules/calculator-session/public';
import { writeHandoff } from '@/shared/client/session-handoff';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
} from '@/shared/domain/money-formatting';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  MAX_AMOUNT,
  parseAmountText,
  sanitizeAmountText,
  type BrokerageDealType,
  type BrokerageFeeField,
  type BrokerageTaxType,
} from '../public.ts';
import { BrokerageFeeResultView } from '../ui.ts';
import { ShareButton } from './ShareButton.tsx';
import { useBrokerageFeeCalculator } from './useBrokerageFeeCalculator.ts';

const DEAL_TYPE_OPTIONS: { value: BrokerageDealType; label: string }[] = [
  { value: 'sale', label: '매매' },
  { value: 'jeonse', label: '전세' },
  { value: 'monthly', label: '월세' },
];

const TAX_TYPE_OPTIONS: { value: BrokerageTaxType; label: string }[] = [
  { value: 'general', label: '일반과세자 10%' },
  { value: 'simplified', label: '간이과세자 0%' },
  { value: 'unknown', label: '모름' },
];

const AMOUNT_STEPS = [
  { amount: 100_000_000, label: '+1억' },
  { amount: 10_000_000, label: '+1천만' },
  { amount: 1_000_000, label: '+1백만' },
];

const MONTHLY_RENT_STEPS = [
  { amount: 100_000, label: '+10만' },
  { amount: 10_000, label: '+1만' },
];

interface AmountFieldProps {
  id: string;
  label: string;
  value: string;
  steps: { amount: number; label: string }[];
  error?: string;
  autoSourceTool?: CalculatorToolId;
  onChange: (value: string) => void;
}

function AmountField({
  id,
  label,
  value,
  steps,
  error,
  autoSourceTool,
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
      <AutoFillProvenanceHint sourceTool={autoSourceTool} fieldLabel={label} />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface BrokerageFeeFormProps {
  /** 주택 구입 비용 계산기가 등록되지 않았으면 null */
  homeBuyingFundsHref: string | null;
  /** 전월세 전환 계산기가 등록되지 않았으면 null */
  rentConversionHref?: string | null;
}

export function BrokerageFeeForm({
  homeBuyingFundsHref,
  rentConversionHref = null,
}: BrokerageFeeFormProps) {
  const {
    query,
    result,
    update,
    reset,
    resetAll,
    buildShareUrl,
    isSharePreview,
    returnToMyConditions,
    applySharedConditions,
    autoFilledFields,
    suggestionItems,
  } = useBrokerageFeeCalculator();

  const errorFor = (field: BrokerageFeeField) =>
    result.status === 'invalid' && result.field === field
      ? result.message
      : undefined;

  const parsedAmount = parseAmountText(query.amount);

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">
              조건 입력
            </p>
            <CalculatorResetMenu
              scopeLabel="중개보수 계산기"
              onResetCurrent={reset}
              onResetAll={resetAll}
            />
          </div>

          {isSharePreview ? (
            <SharePreviewBanner
              onReturnToMine={returnToMyConditions}
              onApplyShared={applySharedConditions}
            />
          ) : null}

          <SharedSuggestionBanner items={suggestionItems} />

          <div className="space-y-2">
            <p className="text-base font-bold text-foreground">거래 종류</p>
            <SegmentedControl
              label="거래 종류"
              value={query.dealType}
              options={DEAL_TYPE_OPTIONS}
              onChange={dealType => update({ dealType })}
            />
          </div>

          {query.dealType === 'monthly' ? (
            <>
              <AmountField
                id="brokerage-deposit"
                label="보증금"
                value={query.deposit}
                steps={AMOUNT_STEPS}
                error={errorFor('deposit')}
                autoSourceTool={autoFilledFields.deposit}
                onChange={deposit => update({ deposit })}
              />
              <AmountField
                id="brokerage-monthly-rent"
                label="월세"
                value={query.monthlyRent}
                steps={MONTHLY_RENT_STEPS}
                error={errorFor('monthlyRent')}
                autoSourceTool={autoFilledFields.monthlyRent}
                onChange={monthlyRent => update({ monthlyRent })}
              />
            </>
          ) : (
            <AmountField
              id="brokerage-amount"
              label={query.dealType === 'sale' ? '매매가' : '전세 보증금'}
              value={query.amount}
              steps={AMOUNT_STEPS}
              error={errorFor('amount')}
              autoSourceTool={autoFilledFields.amount}
              onChange={amount => update({ amount })}
            />
          )}

          <div className="space-y-2">
            <p className="text-base font-bold text-foreground">
              중개사 과세 유형
            </p>
            <SegmentedControl
              label="중개사 과세 유형"
              value={query.taxType}
              options={TAX_TYPE_OPTIONS}
              onChange={taxType => update({ taxType })}
            />
          </div>

          <BrokerageFeeResultView result={result} />

          <div className="flex flex-wrap gap-2">
            <ShareButton buildShareUrl={buildShareUrl} />
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="brokerage-fee-next" className="space-y-3">
        <h2 id="brokerage-fee-next" className="text-lg font-bold">
          다음 단계
        </h2>
        <div className="flex flex-wrap gap-2">
          {query.dealType === 'sale' ? (
            homeBuyingFundsHref ? (
              <Button asChild variant="secondary">
                <Link
                  href={homeBuyingFundsHref}
                  onClick={() => {
                    if (parsedAmount !== null && parsedAmount > 0) {
                      writeHandoff('zento:funds-handoff:v1', {
                        salePrice: parsedAmount,
                      });
                    }
                  }}
                >
                  전체 매매 부대비용 계산하기
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            ) : null
          ) : (
            <>
              <Button asChild variant="secondary">
                <Link href="/moving">
                  전세·월세 이사 준비 체크리스트 보기
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
              {rentConversionHref ? (
                <Button asChild variant="secondary">
                  <Link href={rentConversionHref}>
                    전월세 전환 계산기
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
