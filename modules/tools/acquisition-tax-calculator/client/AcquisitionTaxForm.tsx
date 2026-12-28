'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import {
  AutoFillProvenanceHint,
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import { LandPermitTaxDeadlineOption } from '@/modules/tools/home-buying-funds-calculator/ui';
import { trackGaEvent } from '@/shared/client/analytics';
import { writeHandoff } from '@/shared/client/session-handoff';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
} from '@/shared/domain/money-formatting';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import {
  ACQUISITION_TAX_POLICY,
  buildHomeBuyingFundsHandoffPath,
  type HousesAfterPurchase,
} from '../public.ts';
import { AcquisitionTaxResultView } from '../ui.ts';
import { sanitizeSalePriceText } from './parsers.ts';
import { ShareButton } from './ShareButton.tsx';
import { useAcquisitionTax } from './useAcquisitionTax.ts';

const REGION_OPTIONS = listRegionOptions();

const SALE_PRICE_PRESETS = [
  { amount: 500_000_000, label: '5억' },
  { amount: 600_000_000, label: '6억' },
  { amount: 800_000_000, label: '8억' },
  { amount: 900_000_000, label: '9억' },
  { amount: 1_200_000_000, label: '12억' },
] as const;

const AREA_OPTIONS = [
  { value: 'under85', label: '85㎡ 이하' },
  { value: 'over85', label: '85㎡ 초과' },
] as const;

const HOUSES_AFTER_CONTROL_OPTIONS: {
  value: HousesAfterPurchase;
  label: string;
}[] = [
  { value: '1', label: '1주택' },
  { value: '2', label: '2주택' },
  { value: '3', label: '3주택' },
  { value: '4+', label: '4주택 이상' },
];

interface AcquisitionTaxFormProps {
  /** 주택 구입 비용 계산기 미등록 시 null */
  homeBuyingFundsHref: string | null;
}

export function AcquisitionTaxForm({
  homeBuyingFundsHref,
}: AcquisitionTaxFormProps) {
  const router = useRouter();
  const {
    query,
    input,
    result,
    update,
    reset,
    resetAll,
    buildShareUrl,
    isSharePreview,
    isRegionExample,
    returnToMyConditions,
    applySharedConditions,
    autoFilledFields,
    suggestionItems,
  } = useAcquisitionTax();

  const selectedSido = REGION_OPTIONS.find(sido =>
    sido.districts.some(district => district.code === query.regionCode)
  );
  const selectedDistrict = selectedSido?.districts.find(
    district => district.code === query.regionCode
  );
  const resolvedRegion = resolveHousingRegion(query.regionCode);

  const handleSidoChange = (nextSidoCode: string) => {
    const nextSido = REGION_OPTIONS.find(sido => sido.code === nextSidoCode);
    const firstDistrictCode = nextSido?.districts[0]?.code;
    if (firstDistrictCode) {
      update({ regionCode: firstDistrictCode });
    }
  };

  const isFirstTimeAvailable = query.housesAfter === '1';
  const isTempTwoHouseAvailable = query.housesAfter === '2';

  const handleGoToHomeBuyingFunds = () => {
    if (!homeBuyingFundsHref) return;
    writeHandoff('zento:funds-handoff:v1', {
      salePrice: input.salePrice,
      regionCode: input.regionCode,
      ownedHouseCount: result.ownedHouseCount,
      isFirstTime: result.ownedHouseCount === 0 && input.isFirstTime,
      paidBeforeLandPermit: input.paidBeforeLandPermit ?? false,
      ...(input.paidBeforeLandPermit && {
        acquisitionDate: input.acquisitionDate,
        registrationDate: input.registrationDate,
      }),
    });
    trackGaEvent('tool_handoff_click', {
      from_tool: 'acquisition-tax-calculator',
      to_tool: 'home-buying-funds-calculator',
    });
    router.push(buildHomeBuyingFundsHandoffPath(input));
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">
              조건 입력
            </p>
            <CalculatorResetMenu
              scopeLabel="취득세 계산기"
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

          {/* 매매가 */}
          <div className="space-y-1.5">
            <AmountInputField
              id="acquisition-tax-sale-price"
              label="매매가"
              value={formatNumberWithCommas(query.salePrice)}
              onChange={raw =>
                update({ salePrice: sanitizeSalePriceText(raw) })
              }
              placeholder="600000000"
              unitText="원"
              summaryText={
                input.salePrice > 0
                  ? formatCurrencyToKoreanUnits(input.salePrice)
                  : undefined
              }
              quickActions={[
                ...SALE_PRICE_PRESETS.map(preset => ({
                  amount: preset.amount,
                  label: preset.label,
                  onSelect: () => update({ salePrice: String(preset.amount) }),
                })),
                {
                  amount: 0,
                  label: '지우기',
                  onSelect: () => update({ salePrice: '' }),
                },
              ]}
            />
            <AutoFillProvenanceHint
              sourceTool={autoFilledFields.salePrice}
              fieldLabel="매매가"
            />
          </div>

          {/* 전용면적 */}
          <div className="space-y-2">
            <span className="block text-base font-bold text-foreground">
              전용면적
            </span>
            <SegmentedControl
              label="전용면적"
              value={query.isOver85m2 ? 'over85' : 'under85'}
              options={AREA_OPTIONS}
              onChange={value => update({ isOver85m2: value === 'over85' })}
            />
            <AutoFillProvenanceHint
              sourceTool={autoFilledFields.isOver85m2}
              fieldLabel="전용면적"
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {ACQUISITION_TAX_POLICY.area85Guide}
            </p>
          </div>

          {/* 소재지 2단 선택 */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-base font-bold text-foreground">
                소재지
              </span>
              <span className="text-xs text-muted-foreground">
                조정대상지역 여부 자동 반영
              </span>
            </div>

            <div className="grid calculator-fields gap-2">
              <div className="space-y-1">
                <Label
                  htmlFor="acquisition-tax-sido"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  시·도
                </Label>
                <Select
                  value={selectedSido?.code ?? ''}
                  onValueChange={handleSidoChange}
                >
                  <SelectTrigger
                    id="acquisition-tax-sido"
                    className="w-full"
                    aria-label="시·도 선택"
                  >
                    <SelectValue placeholder="시·도 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {REGION_OPTIONS.map(sido => (
                      <SelectItem key={sido.code} value={sido.code}>
                        {sido.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="acquisition-tax-district"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  시·군·구
                </Label>
                <Select
                  value={selectedDistrict?.code ?? ''}
                  onValueChange={value => update({ regionCode: value })}
                  disabled={!selectedSido}
                >
                  <SelectTrigger
                    id="acquisition-tax-district"
                    className="w-full"
                    aria-label="시·군·구 선택"
                  >
                    <SelectValue
                      placeholder={
                        selectedSido ? '시·군·구 선택' : '시·도를 먼저 선택'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {(selectedSido?.districts ?? []).map(district => (
                      <SelectItem key={district.code} value={district.code}>
                        {district.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <AutoFillProvenanceHint
              sourceTool={autoFilledFields.regionCode}
              fieldLabel="소재지"
            />
            {isRegionExample ? (
              <p
                data-testid="example-region-hint"
                className="text-caption text-muted-foreground"
              >
                예시 지역({selectedSido?.name} {selectedDistrict?.name})으로
                계산하고 있어요. 실제 소재지를 선택해 주세요.
              </p>
            ) : null}

            {resolvedRegion ? (
              <div
                data-testid="acquisition-tax-region-status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-soft bg-surface/65 px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      resolvedRegion.isTaxAdjusted ? 'default' : 'secondary'
                    }
                  >
                    {resolvedRegion.isTaxAdjusted
                      ? '조정대상지역'
                      : '비조정대상지역'}
                  </Badge>
                  <span className="text-muted-foreground">
                    {selectedSido?.name} {selectedDistrict?.name} 기준
                  </span>
                </div>
                <span className="text-muted-foreground">
                  지정 현황 기준일 {resolvedRegion.asOf}
                </span>
              </div>
            ) : null}
          </div>

          {/* 취득 후 보유 주택 수 */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-base font-bold text-foreground">
                취득 후 보유 주택 수
              </span>
              <span className="text-xs text-muted-foreground">
                이번 집을 매수한 뒤 총 보유 주택 수
              </span>
            </div>
            <SegmentedControl
              label="취득 후 보유 주택 수"
              className="@max-[23rem]/calculator-card:grid @max-[23rem]/calculator-card:grid-cols-2 @max-[23rem]/calculator-card:rounded-2xl"
              value={query.housesAfter}
              options={HOUSES_AFTER_CONTROL_OPTIONS}
              onChange={housesAfter => update({ housesAfter })}
            />
          </div>

          {/* 감면·특례 조건 */}
          <div className="space-y-3 rounded-lg border border-hairline-soft bg-surface/65 p-4">
            <span className="block text-sm font-bold text-foreground">
              감면·특례 조건
            </span>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="acquisition-tax-first-time"
                  checked={isFirstTimeAvailable && query.isFirstTime}
                  disabled={!isFirstTimeAvailable}
                  onCheckedChange={checked =>
                    update({ isFirstTime: Boolean(checked) })
                  }
                />
                <Label
                  htmlFor="acquisition-tax-first-time"
                  className={
                    isFirstTimeAvailable
                      ? 'cursor-pointer text-sm font-medium'
                      : 'cursor-not-allowed text-sm font-medium text-muted-foreground'
                  }
                >
                  생애최초 주택 구입 (최대 200만 원 감면)
                </Label>
              </div>
              <p className="pl-6 text-xs leading-relaxed text-muted-foreground">
                {isFirstTimeAvailable
                  ? '무주택자가 12억 원 이하 주택을 생애 최초로 취득할 때 산출 취득세에서 최대 200만 원을 공제합니다.'
                  : '취득 후 1주택(무주택자 매수)일 때만 선택할 수 있습니다.'}
              </p>
            </div>

            <div className="space-y-1 border-t border-hairline-soft pt-3">
              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="acquisition-tax-temp-two-house"
                  checked={isTempTwoHouseAvailable && query.isTempTwoHouse}
                  disabled={!isTempTwoHouseAvailable}
                  onCheckedChange={checked =>
                    update({ isTempTwoHouse: Boolean(checked) })
                  }
                />
                <Label
                  htmlFor="acquisition-tax-temp-two-house"
                  className={
                    isTempTwoHouseAvailable
                      ? 'cursor-pointer text-sm font-medium'
                      : 'cursor-not-allowed text-sm font-medium text-muted-foreground'
                  }
                >
                  일시적 2주택 (종전 주택 처분 조건)
                </Label>
              </div>
              <p className="pl-6 text-xs leading-relaxed text-muted-foreground">
                {isTempTwoHouseAvailable
                  ? '종전 주택을 기한 내 처분할 계획이면 조정대상지역에서도 1주택 표준세율(1~3%)이 적용됩니다.'
                  : '취득 후 2주택일 때만 선택할 수 있습니다.'}
              </p>
            </div>
          </div>

          {/* 잔금일 · 등기 예정일 */}
          <div className="space-y-2.5">
            <div>
              <span className="block text-base font-bold text-foreground">
                잔금일·등기 예정일 (선택)
              </span>
              <p className="mt-0.5 text-xs text-muted-foreground">
                날짜를 넣으면 지방세법 기준 취득세 신고·납부 마감일을 함께
                계산합니다.
              </p>
            </div>

            <LandPermitTaxDeadlineOption
              checked={query.paidBeforeLandPermit ?? false}
              onChange={paidBeforeLandPermit =>
                update({ paidBeforeLandPermit })
              }
            />
            <div className="grid calculator-fields gap-3">
              <div className="space-y-1">
                <Label
                  htmlFor="acquisition-tax-acquisition-date"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  잔금일 (취득일)
                </Label>
                <Input
                  id="acquisition-tax-acquisition-date"
                  type="date"
                  value={query.acquisitionDate}
                  onChange={event =>
                    update({ acquisitionDate: event.target.value })
                  }
                  className="bg-card text-sm"
                />
                <AutoFillProvenanceHint
                  sourceTool={autoFilledFields.acquisitionDate}
                  fieldLabel="잔금일"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="acquisition-tax-registration-date"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  등기 예정일 (선택)
                </Label>
                <Input
                  id="acquisition-tax-registration-date"
                  type="date"
                  value={query.registrationDate}
                  onChange={event =>
                    update({ registrationDate: event.target.value })
                  }
                  className="bg-card text-sm"
                />
                <AutoFillProvenanceHint
                  sourceTool={autoFilledFields.registrationDate}
                  fieldLabel="등기 예정일"
                />
              </div>
            </div>
          </div>

          <AcquisitionTaxResultView
            result={result}
            paidBeforeLandPermit={query.paidBeforeLandPermit}
            actionSlot={
              homeBuyingFundsHref ? (
                <Button
                  type="button"
                  size="lg"
                  className="h-auto min-h-11 w-full max-w-full px-3 py-2 whitespace-normal break-keep wrap-anywhere sm:w-auto"
                  onClick={handleGoToHomeBuyingFunds}
                >
                  중개보수·법무사까지 전체 비용 보기
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
              ) : null
            }
          />

          <div className="flex flex-wrap gap-2">
            <ShareButton buildShareUrl={buildShareUrl} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
