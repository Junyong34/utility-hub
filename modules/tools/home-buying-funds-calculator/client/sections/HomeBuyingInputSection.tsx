'use client';

import { useState } from 'react';
import {
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
  type SuggestionGroupItem,
} from '@/modules/calculator-session/client';
import { Button } from '@/shared/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/collapsible';
import {
  summarizeRequiredCash,
  type HomeBuyingInput,
  type HomeBuyingResult,
} from '../../public';
import { AdvancedOptionsCard } from '../components/AdvancedOptionsCard';
import { BasicInfoCard } from '../components/BasicInfoCard';
import { PracticalCostCard } from '../components/PracticalCostCard';
import { TaxRuleCard } from '../components/TaxRuleCard';
import type { FundsAutoFilledFields } from '../hooks/useHomeBuyingFundsCalculator';

interface HomeBuyingInputSectionProps {
  input: HomeBuyingInput;
  result: HomeBuyingResult;
  onChange: (updates: Partial<HomeBuyingInput>) => void;
  onReset: () => void;
  onResetAll: () => void;
  hasMortgageLimitCalculator?: boolean;
  giftTaxHref?: string;
  isSharePreview?: boolean;
  onReturnToMine?: () => void;
  onApplyShared?: () => void;
  autoFilledFields?: FundsAutoFilledFields;
  suggestionItems?: readonly SuggestionGroupItem[];
  isStandardPriceAuto?: boolean;
  onResetStandardPriceAuto?: () => void;
}

export function HomeBuyingInputSection({
  input,
  result,
  onChange,
  onReset,
  onResetAll,
  hasMortgageLimitCalculator = false,
  giftTaxHref,
  isSharePreview = false,
  onReturnToMine,
  onApplyShared,
  autoFilledFields,
  suggestionItems = [],
  isStandardPriceAuto = false,
  onResetStandardPriceAuto,
}: HomeBuyingInputSectionProps) {
  const [isPracticalOpen, setIsPracticalOpen] = useState(false);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const { requiredCash, judgement } = summarizeRequiredCash(input, result);

  // 모바일은 결과가 입력 아래에 있어 합계를 먼저 보여 준다.
  const mobileSummary =
    judgement.status !== 'awaiting-price' ? (
      <a
        href="#home-buying-result"
        data-testid="home-buying-mobile-summary"
        className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-hairline bg-surface/65 px-4 py-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
      >
        <span className="min-w-0">
          <span className="block text-caption text-muted-foreground">
            필요한 현금
            {judgement.status === 'loan-exceeds-price'
              ? ' · 대출금 확인 필요'
              : ''}
          </span>
          <span className="block text-lg font-bold wrap-anywhere text-foreground tabular-nums">
            {requiredCash.toLocaleString('ko-KR')}원
          </span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-primary-text">
          결과 보기
        </span>
      </a>
    ) : null;

  return (
    <div className="space-y-5">
      {/* 입력 영역 상단 액션 */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-muted-foreground">조건 입력</p>
        <CalculatorResetMenu onResetCurrent={onReset} onResetAll={onResetAll} />
      </div>

      {isSharePreview && onReturnToMine && onApplyShared ? (
        <SharePreviewBanner
          onReturnToMine={onReturnToMine}
          onApplyShared={onApplyShared}
        />
      ) : null}

      <SharedSuggestionBanner items={suggestionItems} />

      {/* 기본 정보 - 항상 표시 */}
      <BasicInfoCard
        input={input}
        onChange={onChange}
        hasMortgageLimitCalculator={hasMortgageLimitCalculator}
        giftTaxHref={giftTaxHref}
        autoFilledFields={autoFilledFields}
        balanceExcessAmount={result.balanceExcessAmount}
        priceSummarySlot={mobileSummary}
      />

      {/* 모바일 빠른 결과 이동 */}
      <div className="lg:hidden">
        <Button
          asChild
          variant="secondary"
          className="w-full justify-center font-semibold"
        >
          <a href="#home-buying-result">계산 결과로 이동</a>
        </Button>
      </div>

      {/* 세금/규제 정보 - 항상 표시 */}
      <TaxRuleCard
        input={input}
        onChange={onChange}
        autoFilledFields={autoFilledFields}
        isStandardPriceAuto={isStandardPriceAuto}
        onResetStandardPriceAuto={onResetStandardPriceAuto}
      />

      {/* 실무 비용 - 접을 수 있음 */}
      <Collapsible open={isPracticalOpen} onOpenChange={setIsPracticalOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between bg-card"
            type="button"
          >
            <span className="font-semibold">실무 비용 (선택사항)</span>
            <span className="text-xs font-medium text-muted-foreground">
              {isPracticalOpen ? '접기' : '펼치기'}
            </span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <PracticalCostCard input={input} onChange={onChange} />
        </CollapsibleContent>
      </Collapsible>

      {/* 고급 옵션 - 접을 수 있음 */}
      <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between bg-card"
            type="button"
          >
            <span className="font-semibold">고급 옵션</span>
            <span className="text-xs font-medium text-muted-foreground">
              {isAdvancedOpen ? '접기' : '펼치기'}
            </span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <AdvancedOptionsCard input={input} onChange={onChange} />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
