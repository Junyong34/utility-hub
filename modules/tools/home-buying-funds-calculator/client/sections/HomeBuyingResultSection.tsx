'use client';

import {
  calculateDefenseFundAmount,
  resolvePurchasePrice,
  summarizePaidAmounts,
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
}

export function HomeBuyingResultSection({
  result,
  currentCash,
  input,
}: HomeBuyingResultSectionProps) {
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
  const requiredCash = Math.max(
    0,
    result.minRequiredCash - paidSummary.totalPaidAmount
  );

  return (
    <div className="space-y-5">
      {/* 결과 영역 상단 액션 */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-muted-foreground">계산 결과</p>
        <ShareButton />
      </div>

      {/* 핵심 결과 카드: 부족한 현금 / 남는 현금 */}
      <FinalCashHeroCard
        requiredCash={requiredCash}
        currentCash={currentCash}
        totalPaidAmount={paidSummary.totalPaidAmount}
      />

      {/* 금액 그룹 3단 요약 (매매·분양 현금 / 세금·부대비용 / 총 필요 현금) */}
      <CostSummaryCards
        housingCashAmount={housingCashAmount}
        extraCostsAmount={totalExtraCosts}
        requiredCashAmount={requiredCash}
        hasPaidAmount={paidSummary.hasAnyPaidAmount}
        isPresale={priceSummary.isPresale}
      />

      {/* 자금 구성 한눈에 보기 (비중 막대 + 3대 금액 그룹) */}
      <LoanBreakdownCard
        priceSummary={priceSummary}
        loanAmount={input.loanAmount}
        hasDefenseFund={input.hasDefenseFund}
        defenseFundAmount={defenseFundAmount}
        housingCash={totalHousingCash}
        totalTaxes={totalTaxes}
        totalPracticalCosts={totalPracticalCosts}
        totalOtherCosts={totalOtherCosts}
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
