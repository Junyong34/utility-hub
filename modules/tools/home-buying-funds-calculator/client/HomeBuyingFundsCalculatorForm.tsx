'use client';

import { useHydrated } from '@/shared/client/use-hydrated';
import { HomeBuyingShareUrlProvider } from './components/ShareButton';
import { useHomeBuyingFundsCalculator } from './hooks/useHomeBuyingFundsCalculator';
import { HomeBuyingInputSection } from './sections/HomeBuyingInputSection';
import { HomeBuyingResultSection } from './sections/HomeBuyingResultSection';

export interface HomeBuyingFundsCalculatorFormProps {
  hasMortgageLimitCalculator?: boolean;
  giftTaxHref?: string;
  rentalYieldHref?: string | null;
}

export function HomeBuyingFundsCalculatorForm({
  hasMortgageLimitCalculator = false,
  giftTaxHref,
  rentalYieldHref = null,
}: HomeBuyingFundsCalculatorFormProps) {
  const hydrated = useHydrated();
  const {
    input,
    result,
    updateInput,
    reset,
    resetAll,
    buildShareUrl,
    isSharePreview,
    returnToMyConditions,
    applySharedConditions,
    autoFilledFields,
    suggestionItems,
    isStandardPriceAuto,
    resetStandardPriceToAuto,
  } = useHomeBuyingFundsCalculator();

  return (
    <HomeBuyingShareUrlProvider buildShareUrl={buildShareUrl}>
      <div className="space-y-8">
        {/* 2열 레이아웃: 데스크톱에서 좌측 입력, 우측 결과 */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* 입력 섹션 */}
          <fieldset
            aria-label="주택 구입 비용 입력"
            disabled={!hydrated}
            className="min-w-0 lg:col-span-5"
          >
            <HomeBuyingInputSection
              input={input}
              result={result}
              onChange={updateInput}
              onReset={reset}
              onResetAll={resetAll}
              hasMortgageLimitCalculator={hasMortgageLimitCalculator}
              giftTaxHref={giftTaxHref}
              isSharePreview={isSharePreview}
              onReturnToMine={returnToMyConditions}
              onApplyShared={applySharedConditions}
              autoFilledFields={autoFilledFields}
              suggestionItems={suggestionItems}
              isStandardPriceAuto={isStandardPriceAuto}
              onResetStandardPriceAuto={resetStandardPriceToAuto}
            />
          </fieldset>

          {/* 결과 섹션 */}
          <div id="home-buying-result" className="scroll-mt-24 lg:col-span-7">
            <HomeBuyingResultSection
              result={result}
              currentCash={input.currentCash}
              input={input}
              rentalYieldHref={rentalYieldHref}
              onChange={updateInput}
            />
          </div>
        </div>
      </div>
    </HomeBuyingShareUrlProvider>
  );
}
