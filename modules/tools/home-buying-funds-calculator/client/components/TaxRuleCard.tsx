'use client';

import { AutoFillProvenanceHint } from '@/modules/calculator-session/client';
import { resolveHousingRegion } from '@/modules/housing-region/public';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Label } from '@/shared/ui/label';
import { EditableNumberInput } from '@/shared/ui/editable-number-input';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Toggle } from '@/shared/ui/toggle';
import { cn } from '@/shared/ui/class-names';
import {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT,
  calculateNationalHousingBondBreakdown,
  getAcquisitionTaxDeadline,
  LAND_PERMIT_TAX_DEADLINE_NOTICE,
  isNationalHousingBondMetro,
  resolveAcquisitionTaxRelief,
  resolveAcquisitionTaxReliefType,
  resolvePurchasePrice,
  type AcquisitionTaxDeadline,
  type AcquisitionTaxReliefType,
  type ContractStampTaxShareMode,
  type HomeBuyingInput,
} from '../../public';
import {
  ARIA_LABELS,
  FIELD_LABELS,
  FIELD_TOOLTIPS,
  HOUSE_COUNT_OPTIONS,
  LandPermitTaxDeadlineOption,
} from '../../ui';
import { FieldHelpPopover } from './FieldHelpPopover';
import { StandardPriceInfoDialog } from './StandardPriceInfoDialog';
import type { FundsAutoFilledFields } from '../hooks/useHomeBuyingFundsCalculator';

const RELIEF_OPTIONS: ReadonlyArray<{
  value: AcquisitionTaxReliefType;
  label: string;
}> = [
  { value: 'none', label: '해당 없음' },
  { value: 'first-time', label: '생애최초 (200만)' },
  { value: 'newborn', label: '출산가구 (500만)' },
  { value: 'manual', label: '직접 입력' },
];

const MANUAL_RELIEF_QUICK_AMOUNTS = [
  1_000_000, 2_000_000, 3_000_000, 5_000_000,
] as const;

interface TaxRuleCardProps {
  input: HomeBuyingInput;
  onChange: (updates: Partial<HomeBuyingInput>) => void;
  autoFilledFields?: FundsAutoFilledFields;
  isStandardPriceAuto?: boolean;
  onResetStandardPriceAuto?: () => void;
}

export function TaxRuleCard({
  input,
  onChange,
  autoFilledFields,
  isStandardPriceAuto = false,
  onResetStandardPriceAuto,
}: TaxRuleCardProps) {
  const handleAmountChange = (field: keyof HomeBuyingInput, value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    onChange({ [field]: numericValue === '' ? 0 : parseInt(numericValue, 10) });
  };

  const priceSummary = resolvePurchasePrice(input);
  const effectiveInput: HomeBuyingInput = {
    ...input,
    salePrice: priceSummary.totalPrice,
  };
  const reliefType = resolveAcquisitionTaxReliefType(input);
  const reliefSummary = resolveAcquisitionTaxRelief(effectiveInput);
  const resolvedRegion = input.regionCode
    ? resolveHousingRegion(input.regionCode)
    : null;
  const isAdjustedArea = resolvedRegion
    ? resolvedRegion.isTaxAdjusted
    : input.isAdjustedArea;
  const isMetro =
    input.regionCode && resolvedRegion
      ? isNationalHousingBondMetro(input.regionCode)
      : input.regionalType === 'seoul' || input.regionalType === 'metro';
  const discountRatePercent =
    typeof input.nationalHousingBondDiscountRatePercent === 'number' &&
    Number.isFinite(input.nationalHousingBondDiscountRatePercent)
      ? Math.min(50, Math.max(0, input.nationalHousingBondDiscountRatePercent))
      : DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT;
  const bondBreakdown = calculateNationalHousingBondBreakdown(
    input.standardPrice,
    isMetro,
    discountRatePercent / 100
  );
  const effectiveBondLoss =
    input.manualNationalHousingBond ?? bondBreakdown.discountLoss;
  const contractStampTaxShare: ContractStampTaxShareMode =
    input.contractStampTaxShare ?? 'full';

  let taxDeadline: AcquisitionTaxDeadline | null = null;
  if (!input.paidBeforeLandPermit && input.acquisitionDate) {
    try {
      taxDeadline = getAcquisitionTaxDeadline({
        acquisitionDate: input.acquisitionDate,
        registrationDate: input.registrationDate || undefined,
      });
    } catch {
      taxDeadline = null;
    }
  }

  const handleBondLossChange = (value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    onChange({
      manualNationalHousingBond:
        numericValue === '' ? undefined : parseInt(numericValue, 10),
    });
  };

  const handleReliefTypeChange = (nextType: AcquisitionTaxReliefType) => {
    onChange({
      acquisitionTaxReliefType: nextType,
      isFirstTime: nextType === 'first-time',
    });
  };

  return (
    <Card aria-label={ARIA_LABELS.taxRuleCard}>
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          세금 및 규제 정보
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 조정대상지역 (소재지 자동 판정) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-soft bg-surface/65 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-foreground">
              {FIELD_LABELS.isAdjustedArea}
            </span>
            <FieldHelpPopover
              label={FIELD_LABELS.isAdjustedArea}
              content={FIELD_TOOLTIPS.isAdjustedArea}
            />
          </div>
          <Badge variant={isAdjustedArea ? 'default' : 'secondary'}>
            {isAdjustedArea ? '조정대상지역 적용' : '비조정대상지역 적용'}
          </Badge>
        </div>

        {/* 주택 수 */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="houseCount" className="text-base font-bold">
              {FIELD_LABELS.houseCount}
            </Label>
            <FieldHelpPopover
              label={FIELD_LABELS.houseCount}
              content={FIELD_TOOLTIPS.houseCount}
            />
          </div>
          <Select
            value={input.houseCount.toString()}
            onValueChange={value =>
              onChange({ houseCount: parseInt(value, 10) })
            }
          >
            <SelectTrigger
              className="w-full max-w-[200px]"
              aria-label={ARIA_LABELS.houseCountSelect}
            >
              <SelectValue placeholder="선택하세요" />
            </SelectTrigger>
            <SelectContent>
              {HOUSE_COUNT_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value.toString()}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 전용면적 85㎡ 초과 */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="isOver85m2" className="text-base font-bold">
              {FIELD_LABELS.isOver85m2}
            </Label>
            <FieldHelpPopover
              label={FIELD_LABELS.isOver85m2}
              content={FIELD_TOOLTIPS.isOver85m2}
            />
          </div>
          <div className="flex gap-2">
            <Toggle
              pressed={!input.isOver85m2}
              onPressedChange={() => onChange({ isOver85m2: false })}
              aria-label="85㎡ 이하"
            >
              85㎡ 이하
            </Toggle>
            <Toggle
              pressed={input.isOver85m2}
              onPressedChange={() => onChange({ isOver85m2: true })}
              aria-label="85㎡ 초과"
            >
              85㎡ 초과
            </Toggle>
          </div>
          {input.purchaseType !== 'presale' ? (
            <AutoFillProvenanceHint
              sourceTool={autoFilledFields?.isOver85m2}
              fieldLabel="전용면적"
            />
          ) : null}
        </div>

        {/* 취득세 감면 (생애최초 200만 / 출산가구 500만 / 직접 입력) */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-foreground">
              취득세 감면
            </span>
            <FieldHelpPopover
              label="취득세 감면"
              content={
                '생애최초(무주택·12억 이하, 최대 200만원) 또는 2024년 1월 이후 자녀 출생 출산가구(1가구 1주택·12억 이하, 최대 500만원) 감면을 선택할 수 있습니다. 두 감면은 중복 적용되지 않으며, 제도 변경이나 소형주택(300만원) 등은 직접 입력으로 반영하세요.'
              }
            />
          </div>

          <div
            role="group"
            aria-label="취득세 감면 유형"
            className="grid grid-cols-2 gap-2"
          >
            {RELIEF_OPTIONS.map(option => {
              const active = reliefType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleReliefTypeChange(option.value)}
                  className={cn(
                    'rounded-md border px-3 py-2 text-left text-sm font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
                    active
                      ? 'border-primary bg-cream-soft font-semibold text-foreground dark:bg-cream/40'
                      : 'border-hairline-strong/80 bg-card text-muted-foreground hover:border-primary/45 hover:text-foreground'
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {reliefType === 'first-time' ? (
            <p
              className={cn(
                'text-xs leading-relaxed',
                reliefSummary.ineligibleReason
                  ? 'text-destructive'
                  : 'text-muted-foreground'
              )}
            >
              {reliefSummary.ineligibleReason ??
                (reliefSummary.appliedDeduction > 0
                  ? `무주택·12억 이하 요건 충족 — 취득세에서 ${reliefSummary.appliedDeduction.toLocaleString('ko-KR')}원 공제됩니다.`
                  : '무주택·12억 이하 주택 취득 시 최대 200만원까지 취득세가 공제됩니다.')}
            </p>
          ) : null}

          {reliefType === 'newborn' ? (
            <p
              className={cn(
                'text-xs leading-relaxed',
                reliefSummary.ineligibleReason
                  ? 'text-destructive'
                  : 'text-muted-foreground'
              )}
            >
              {reliefSummary.ineligibleReason ??
                (reliefSummary.appliedDeduction > 0
                  ? `2024년 1월 이후 자녀 출생 기준 — 취득세에서 ${reliefSummary.appliedDeduction.toLocaleString('ko-KR')}원 공제됩니다. (생애최초와 중복 불가)`
                  : '2024년 1월 이후 자녀 출생, 1가구 1주택·12억 이하 주택 취득 시 최대 500만원까지 공제됩니다. (생애최초와 중복 불가)')}
            </p>
          ) : null}

          {reliefType === 'manual' ? (
            <div className="space-y-2.5 rounded-lg border border-hairline-soft bg-surface/65 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <Label
                  htmlFor="manualAcquisitionTaxRelief"
                  className="text-sm font-semibold text-foreground"
                >
                  감면 금액 직접 입력
                </Label>
                {reliefSummary.appliedDeduction > 0 ? (
                  <span className="text-xs font-semibold text-primary-deep tabular-nums dark:text-primary">
                    −{reliefSummary.appliedDeduction.toLocaleString('ko-KR')}원
                    적용
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <EditableNumberInput
                  id="manualAcquisitionTaxRelief"
                  type="text"
                  inputMode="numeric"
                  value={(input.manualAcquisitionTaxRelief ?? 0).toLocaleString(
                    'ko-KR'
                  )}
                  onChange={e =>
                    handleAmountChange(
                      'manualAcquisitionTaxRelief',
                      e.target.value
                    )
                  }
                  placeholder="3000000"
                  className="bg-card text-base tabular-nums"
                />
                <span className="min-w-fit text-sm font-semibold text-foreground">
                  원
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MANUAL_RELIEF_QUICK_AMOUNTS.map(amount => (
                  <Button
                    key={amount}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() =>
                      onChange({ manualAcquisitionTaxRelief: amount })
                    }
                    className="bg-card px-2.5 text-xs"
                  >
                    {(amount / 10_000).toLocaleString('ko-KR')}만
                  </Button>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                제도 변경이나 생애최초 소형주택(300만원) 등 별도 감면 한도를
                직접 입력하면 취득세에서 공제됩니다.
              </p>
            </div>
          ) : null}
        </div>

        {/* 일시적 2주택: 1주택 보유자가 한 채 더 살 때만 의미가 있다 */}
        {input.houseCount === 1 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="isTempTwoHouse" className="text-base font-bold">
                {FIELD_LABELS.isTempTwoHouse}
              </Label>
              <FieldHelpPopover
                label={FIELD_LABELS.isTempTwoHouse}
                content={FIELD_TOOLTIPS.isTempTwoHouse}
              />
            </div>
            <div className="flex gap-2">
              <Toggle
                pressed={!input.isTempTwoHouse}
                onPressedChange={() => onChange({ isTempTwoHouse: false })}
                aria-label="일시적 2주택 아님"
              >
                아니요
              </Toggle>
              <Toggle
                pressed={input.isTempTwoHouse}
                onPressedChange={() => onChange({ isTempTwoHouse: true })}
                aria-label="일시적 2주택"
              >
                예
              </Toggle>
            </div>
          </div>
        )}

        {/* 중과 제외 주택: 다주택자일 때만 의미가 있다 */}
        {input.houseCount >= 1 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label
                htmlFor="isHeavyTaxExcluded"
                className="text-base font-bold"
              >
                {FIELD_LABELS.isHeavyTaxExcluded}
              </Label>
              <FieldHelpPopover
                label={FIELD_LABELS.isHeavyTaxExcluded}
                content={FIELD_TOOLTIPS.isHeavyTaxExcluded}
              />
            </div>
            <div className="flex gap-2">
              <Toggle
                pressed={!input.isHeavyTaxExcluded}
                onPressedChange={() => onChange({ isHeavyTaxExcluded: false })}
                aria-label="중과 제외 주택 아님"
              >
                아니요
              </Toggle>
              <Toggle
                pressed={input.isHeavyTaxExcluded}
                onPressedChange={() => onChange({ isHeavyTaxExcluded: true })}
                aria-label="중과 제외 주택"
              >
                예
              </Toggle>
            </div>
          </div>
        )}

        {/* 시가표준액 & 국민주택채권 매입액·할인 손실 분리 */}
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="standardPrice" className="text-base font-bold">
                  {FIELD_LABELS.standardPrice}
                </Label>
                <StandardPriceInfoDialog />
              </div>
              {!isStandardPriceAuto &&
              priceSummary.totalPrice > 0 &&
              onResetStandardPriceAuto ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={onResetStandardPriceAuto}
                  className="h-6 px-2 text-[11px] text-primary-deep"
                >
                  매매가 70%로 자동 계산
                </Button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <EditableNumberInput
                id="standardPrice"
                type="text"
                inputMode="numeric"
                value={input.standardPrice.toLocaleString('ko-KR')}
                onChange={e =>
                  handleAmountChange('standardPrice', e.target.value)
                }
                placeholder="350000000"
                className="max-w-full"
                aria-label={ARIA_LABELS.standardPriceInput}
              />
              <span className="text-base font-semibold min-w-fit">원</span>
            </div>
            {isStandardPriceAuto ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                매매가의 70% 자동 추정 (공시가격 알리미 값으로 수정 가능)
              </p>
            ) : null}
          </div>

          <div className="space-y-3 rounded-lg border border-hairline-soft bg-surface/65 p-3.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">
                채권 매입액 ({isMetro ? '특별시·광역시' : '그 외 지역'}{' '}
                {(bondBreakdown.purchaseRate * 100).toFixed(1)}%)
              </span>
              <span className="text-sm font-bold whitespace-nowrap text-foreground tabular-nums">
                {bondBreakdown.purchaseAmount.toLocaleString('ko-KR')}원
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="bondDiscountRate"
                className="text-xs font-semibold text-foreground"
              >
                적용 할인율
              </Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="bondDiscountRate"
                  type="number"
                  min={0}
                  max={50}
                  step="0.1"
                  inputMode="decimal"
                  value={discountRatePercent}
                  onChange={e => {
                    const parsed = Number.parseFloat(e.target.value);
                    const nextRate = Number.isFinite(parsed)
                      ? Math.min(50, Math.max(0, parsed))
                      : 0;
                    onChange({
                      nationalHousingBondDiscountRatePercent: nextRate,
                      manualNationalHousingBond: undefined,
                    });
                  }}
                  aria-label="국민주택채권 적용 할인율"
                  className="h-8 w-20 bg-card px-2 text-right text-xs tabular-nums"
                />
                <span className="text-xs font-semibold text-foreground">%</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="manualNationalHousingBond"
                  className="text-xs font-semibold text-foreground"
                >
                  예상 할인 손실 (즉시 매각 시 실부담액)
                </Label>
                {input.manualNationalHousingBond !== undefined ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() =>
                      onChange({ manualNationalHousingBond: undefined })
                    }
                    className="h-6 px-2 text-[11px] text-primary-deep"
                  >
                    자동 계산({discountRatePercent}%)
                  </Button>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <EditableNumberInput
                  id="manualNationalHousingBond"
                  type="text"
                  inputMode="numeric"
                  value={effectiveBondLoss.toLocaleString('ko-KR')}
                  onChange={e => handleBondLossChange(e.target.value)}
                  placeholder={bondBreakdown.discountLoss.toLocaleString(
                    'ko-KR'
                  )}
                  aria-label="국민주택채권 예상 할인 손실"
                  className="h-9 bg-card text-sm tabular-nums"
                />
                <span className="min-w-fit text-sm font-semibold text-foreground">
                  원
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                할인율은 매일 바뀌므로 그날 은행·법무사에 확인하세요. (기본 추정{' '}
                {DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT}%)
              </p>
            </div>
          </div>
        </div>

        {/* 매매계약서 인지세 분담 */}
        <div className="space-y-2 border-t border-hairline-soft pt-5">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-foreground">
              매매계약서 인지세 분담
            </span>
            <FieldHelpPopover
              label="매매계약서 인지세 분담"
              content="인지세법상 매도인·매수인 연대납부 대상이라 절반 분담을 협의할 수 있지만, 등기 실무에서는 매수인 견적에 전액(1억 초과~10억 이하 15만원, 10억 초과 35만원)을 넣는 관행이 흔합니다."
            />
          </div>
          <div
            role="group"
            aria-label="매매계약서 인지세 분담 방식"
            className="grid grid-cols-2 gap-2"
          >
            {(
              [
                { value: 'full', label: '매수인 전액 (실무 관행)' },
                { value: 'half', label: '매도인과 절반 분담' },
              ] as const
            ).map(option => {
              const active = contractStampTaxShare === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({ contractStampTaxShare: option.value })
                  }
                  className={cn(
                    'rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none sm:text-sm',
                    active
                      ? 'border-primary bg-cream-soft font-semibold text-foreground dark:bg-cream/40'
                      : 'border-hairline-strong/80 bg-card text-muted-foreground hover:border-primary/45 hover:text-foreground'
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 취득세 신고·납부 기한 (잔금일 · 등기 예정일) */}
        <div className="space-y-3 border-t border-hairline-soft pt-5">
          <div className="space-y-0.5">
            <span className="text-base font-bold text-foreground">
              취득세 신고·납부 기한 계산
            </span>
            <p className="text-xs text-muted-foreground">
              잔금일을 입력하면 지방세법 기준 신고·납부 기한과 플래너 일정을
              자동 계산합니다.
            </p>
          </div>
          <LandPermitTaxDeadlineOption
            checked={input.paidBeforeLandPermit ?? false}
            onChange={paidBeforeLandPermit =>
              onChange({ paidBeforeLandPermit })
            }
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label
                htmlFor="acquisitionDate"
                className="text-xs font-semibold text-foreground"
              >
                잔금일 (취득일)
              </Label>
              <Input
                id="acquisitionDate"
                type="date"
                value={input.acquisitionDate ?? ''}
                onChange={e =>
                  onChange({
                    acquisitionDate: e.target.value || undefined,
                  })
                }
                className="bg-card text-sm"
              />
              {input.purchaseType !== 'presale' ? (
                <AutoFillProvenanceHint
                  sourceTool={autoFilledFields?.acquisitionDate}
                  fieldLabel="잔금일"
                />
              ) : null}
            </div>
            <div className="space-y-1">
              <Label
                htmlFor="registrationDate"
                className="text-xs font-semibold text-foreground"
              >
                등기 예정일 (선택)
              </Label>
              <Input
                id="registrationDate"
                type="date"
                value={input.registrationDate ?? ''}
                onChange={e =>
                  onChange({
                    registrationDate: e.target.value || undefined,
                  })
                }
                className="bg-card text-sm"
              />
              {input.purchaseType !== 'presale' ? (
                <AutoFillProvenanceHint
                  sourceTool={autoFilledFields?.registrationDate}
                  fieldLabel="등기 예정일"
                />
              ) : null}
            </div>
          </div>
          {input.paidBeforeLandPermit ? (
            <p
              data-testid="acquisition-tax-deadline"
              className="rounded-lg border border-hairline-soft bg-canvas px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground"
            >
              {LAND_PERMIT_TAX_DEADLINE_NOTICE}
            </p>
          ) : taxDeadline ? (
            <div
              data-testid="acquisition-tax-deadline"
              className="space-y-1 rounded-lg border border-beige-deep/70 bg-cream-soft/65 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-foreground">
                  신고·납부 기한
                </span>
                <span className="text-sm font-bold text-primary-deep tabular-nums dark:text-primary">
                  {taxDeadline.dueDate}
                </span>
              </div>
              <p className="leading-relaxed text-muted-foreground">
                {taxDeadline.notice}
              </p>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
