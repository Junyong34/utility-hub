'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays } from 'lucide-react';
import { resolveHousingRegion } from '@/modules/housing-region/public';
import { trackGaEvent } from '@/shared/client/analytics';
import { writeHandoff } from '@/shared/client/session-handoff';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import {
  DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT,
  calculateDefenseFundAmount,
  calculateNationalHousingBondBreakdown,
  getAcquisitionTaxDeadline,
  isNationalHousingBondMetro,
  resolvePurchasePrice,
  sumHomeAcquisitionCosts,
  summarizePaidAmounts,
  summarizeRequiredCash,
  type AcquisitionTaxDeadline,
  type HomeBuyingInput,
  type HomeBuyingResult,
} from '../../public';
import { FinalCashHeroCard } from '../components/FinalCashHeroCard';
import { CostSummaryCards } from '../components/CostSummaryCards';
import { CostBreakdownTable } from '../components/CostBreakdownTable';
import { SpendingFlowChart } from '../../ui';
import { ShareButton } from '../components/ShareButton';
import { LoanBreakdownCard } from '../components/LoanBreakdownCard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';

interface HomeBuyingResultSectionProps {
  result: HomeBuyingResult;
  currentCash: number;
  input: HomeBuyingInput;
  rentalYieldHref: string | null;
  onChange?: (updates: Partial<HomeBuyingInput>) => void;
}

export function HomeBuyingResultSection({
  result,
  currentCash,
  input,
  rentalYieldHref,
  onChange,
}: HomeBuyingResultSectionProps) {
  const router = useRouter();
  const [rentalHandoffFailed, setRentalHandoffFailed] = useState(false);
  // 매매·분양 취득가액 요약
  const priceSummary = resolvePurchasePrice(input);
  const downPayment =
    result.breakdown.find(item => item.id === 'down-payment')?.amount ?? 0;
  const balance =
    result.breakdown.find(item => item.id === 'balance')?.amount ?? 0;
  const defenseFundAmount =
    input.manualDefenseFundAmount ??
    calculateDefenseFundAmount(input.regionalType);

  // 이미 납부한 금액 (계약금·옵션·중도금 1~n차, 레거시 플래그 호환)
  const paidSummary = summarizePaidAmounts({
    ...input,
    salePrice: priceSummary.totalPrice,
  });

  // 세금, 실비용, 기타 합계
  const totalTaxes = result.breakdown
    .filter(
      item =>
        item.category === 'public' || item.category === 'loan-registration'
    )
    .reduce((sum, item) => sum + item.amount, 0);

  const totalPracticalCosts = result.breakdown
    .filter(item => item.category === 'practical')
    .reduce((sum, item) => sum + item.amount, 0);

  // 기타 비용 (예비비 등)
  const totalOtherCosts = result.breakdown
    .filter(
      item =>
        item.category === 'other' &&
        item.id !== 'down-payment' &&
        item.id !== 'balance'
    )
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExtraCosts = totalTaxes + totalPracticalCosts + totalOtherCosts;
  const totalHousingCash = Math.max(0, downPayment + balance);
  const housingCashAmount = Math.max(
    0,
    totalHousingCash - paidSummary.totalPaidAmount
  );

  // 이미 납부한 금액이 있으면 총 필요 현금에서 차감해 앞으로 필요한 현금과 현재 남은 현금을 바로 대조한다.
  const { requiredCash, judgement } = summarizeRequiredCash(input, result);

  const resolvedRegion = input.regionCode
    ? resolveHousingRegion(input.regionCode)
    : null;
  const isMetro =
    input.regionCode && resolvedRegion
      ? isNationalHousingBondMetro(input.regionCode)
      : input.regionalType === 'seoul' || input.regionalType === 'metro';
  const bondDiscountRatePercent =
    typeof input.nationalHousingBondDiscountRatePercent === 'number' &&
    Number.isFinite(input.nationalHousingBondDiscountRatePercent)
      ? Math.min(50, Math.max(0, input.nationalHousingBondDiscountRatePercent))
      : DEFAULT_NATIONAL_HOUSING_BOND_DISCOUNT_RATE_PERCENT;
  const bondBreakdown = calculateNationalHousingBondBreakdown(
    input.standardPrice,
    isMetro,
    bondDiscountRatePercent / 100
  );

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

  const handleSendToPlanner = () => {
    trackGaEvent('tool_handoff_click', {
      from_tool: 'home-buying-funds-calculator',
      to_tool: 'move-in-planner',
    });

    const scheduleDueDate =
      input.registrationDate && input.acquisitionDate
        ? (taxDeadline?.dueDate ?? input.registrationDate)
        : input.registrationDate || input.acquisitionDate;

    const costs = result.breakdown
      .filter(
        item =>
          item.id !== 'down-payment' && item.id !== 'balance' && item.amount > 0
      )
      .map(item => ({
        label: item.label,
        amount: item.amount,
        ...(item.note ? { memo: item.note } : {}),
      }));

    writeHandoff('zento:planner-handoff:v1', {
      ...(!input.paidBeforeLandPermit && input.acquisitionDate
        ? { acquisitionDate: input.acquisitionDate }
        : {}),
      ...(!input.paidBeforeLandPermit && input.registrationDate
        ? { registrationDate: input.registrationDate }
        : {}),
      ...(!input.paidBeforeLandPermit && scheduleDueDate
        ? {
            acquisitionTaxSchedule: {
              title: '취득세 신고·납부 기한',
              dueDate: scheduleDueDate,
              memo: '등기를 미루면 잔금일로부터 60일까지',
            },
          }
        : {}),
      costs,
    });

    router.push('/tools/move-in-planner/schedule');
  };

  const sendAcquisitionCosts = () => {
    if (!rentalYieldHref) return;
    const saved = writeHandoff('zento:rental-yield-handoff:v1', {
      purchasePrice: priceSummary.totalPrice,
      acquisitionCosts: sumHomeAcquisitionCosts(result.breakdown),
      ...(input.regionCode && resolvedRegion
        ? { regionCode: input.regionCode }
        : {}),
    });
    if (saved) router.push(rentalYieldHref);
    else setRentalHandoffFailed(true);
  };

  const heroCard = (
    <FinalCashHeroCard
      judgement={judgement}
      requiredCash={requiredCash}
      currentCash={currentCash}
      totalPaidAmount={paidSummary.totalPaidAmount}
      priceLabel={priceSummary.isPresale ? '총 분양가' : '매매가'}
    />
  );

  // 매매가가 없으면 이사비·예비비만 더한 금액이 결과처럼 보이므로 상세를 숨긴다.
  if (judgement.status === 'awaiting-price') {
    return (
      <div className="space-y-5">
        <p className="text-sm font-semibold text-muted-foreground">계산 결과</p>
        {heroCard}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 결과 영역 상단 액션 */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-muted-foreground">계산 결과</p>
        <ShareButton />
      </div>

      {/* 핵심 결과 카드: 필요한 현금 → 부족·여유 */}
      {heroCard}

      {/* 금액 그룹 3단 요약 (매매·분양 현금 / 세금·부대비용 / 총 필요 현금) */}
      <CostSummaryCards
        housingCashAmount={housingCashAmount}
        extraCostsAmount={totalExtraCosts}
        requiredCashAmount={requiredCash}
        totalPrice={priceSummary.totalPrice}
        hasPaidAmount={paidSummary.hasAnyPaidAmount}
        isPresale={priceSummary.isPresale}
      />

      {/* E3: 취득세 신고·납부 기한 & 입주 플래너 연동 */}
      <Card className="border-hairline-soft bg-surface/65 shadow-subtle">
        <CardContent className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <CalendarDays
                className="h-4 w-4 text-primary-deep"
                aria-hidden="true"
              />
              <span>
                {input.paidBeforeLandPermit
                  ? '계산한 부대비용을 플래너에 담을 수 있어요'
                  : taxDeadline
                    ? `취득세 신고·납부 기한: ${taxDeadline.dueDate}`
                    : '계산한 부대비용과 취득세 기한을 플래너에 담을 수 있어요'}
              </span>
            </div>
            <p className="leading-relaxed text-muted-foreground">
              {input.paidBeforeLandPermit
                ? '취득세 일정은 관할 세무부서에서 기한을 확인한 뒤 추가하세요.'
                : taxDeadline
                  ? taxDeadline.notice
                  : '세금·규제 정보에서 잔금일을 넣으면 취득세 신고·납부 기한 일정도 함께 넘어갑니다.'}
            </p>
          </div>
          <Button
            type="button"
            variant="cream"
            size="sm"
            onClick={handleSendToPlanner}
            className="shrink-0"
          >
            {input.paidBeforeLandPermit
              ? '플래너로 비용 넘기기'
              : '플래너로 일정·비용 넘기기'}
          </Button>
        </CardContent>
      </Card>

      {rentalYieldHref && priceSummary.totalPrice > 0 ? (
        <div className="flex flex-col items-start gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={sendAcquisitionCosts}
            className="min-h-11 max-w-full whitespace-normal text-start"
          >
            임대수익률에 취득 비용 가져가기
          </Button>
          {rentalHandoffFailed ? (
            <p role="alert" className="text-sm text-destructive">
              브라우저 저장소를 쓸 수 없어 취득 비용을 가져가지 못했어요.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* 자금 구성 한눈에 보기 (비중 막대 + 3대 금액 그룹) */}
      <LoanBreakdownCard
        priceSummary={priceSummary}
        loanAmount={input.loanAmount}
        hasDefenseFund={input.hasDefenseFund}
        defenseFundAmount={defenseFundAmount}
        loanExcessAmount={result.loanExcessAmount}
        housingCash={totalHousingCash}
        totalTaxes={totalTaxes}
        totalPracticalCosts={totalPracticalCosts}
        totalOtherCosts={totalOtherCosts}
        requiredCash={requiredCash}
        paidSummary={paidSummary}
      />

      {/* 상세 탭: 필요한 지출 / 순서 흐름도 */}
      <Tabs defaultValue="breakdown" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="breakdown">필요한 지출</TabsTrigger>
          <TabsTrigger value="flow">순서 흐름도</TabsTrigger>
        </TabsList>

        <TabsContent value="breakdown" className="mt-4">
          <CostBreakdownTable
            breakdown={result.breakdown}
            totalPaidAmount={paidSummary.totalPaidAmount}
            hasPaidDownPayment={paidSummary.paidDownPayment > 0}
            bondPurchaseAmount={bondBreakdown.purchaseAmount}
            bondDiscountRatePercent={bondDiscountRatePercent}
            manualNationalHousingBond={input.manualNationalHousingBond}
            onManualBondLossChange={
              onChange
                ? value => onChange({ manualNationalHousingBond: value })
                : undefined
            }
          />
        </TabsContent>

        <TabsContent value="flow" className="mt-4">
          <SpendingFlowChart
            breakdown={result.breakdown}
            totalPaidAmount={paidSummary.totalPaidAmount}
            hasPaidDownPayment={paidSummary.paidDownPayment > 0}
          />
        </TabsContent>
      </Tabs>

      <p className="rounded-lg border border-hairline-soft bg-surface/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        계산 결과는 입력 조건을 바탕으로 한 참고용 추정치입니다. 결과를 100%
        그대로 신뢰하기보다 여유 자금을 두고 보수적으로 접근하시고, 실제 대출
        한도와 필요 자금은 반드시 은행 대출 상담 및 법무사·세무사 확인을 통해
        계산하세요.
      </p>
    </div>
  );
}
