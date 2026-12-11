'use client';

import { HomeBuyingShareUrlProvider } from './components/ShareButton';
import { useHomeBuyingFundsCalculator } from './hooks/useHomeBuyingFundsCalculator';
import { HomeBuyingInputSection } from './sections/HomeBuyingInputSection';
import { HomeBuyingResultSection } from './sections/HomeBuyingResultSection';

export interface HomeBuyingFundsCalculatorFormProps {
  hasMortgageLimitCalculator?: boolean;
}

export function HomeBuyingFundsCalculatorForm({
  hasMortgageLimitCalculator = false,
}: HomeBuyingFundsCalculatorFormProps) {
  const { input, result, updateInput, reset, buildShareUrl } =
    useHomeBuyingFundsCalculator();

  return (
    <HomeBuyingShareUrlProvider buildShareUrl={buildShareUrl}>
      <div className="space-y-8">
        {/* 2열 레이아웃: 데스크톱에서 좌측 입력, 우측 결과 */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* 입력 섹션 */}
          <div className="lg:col-span-5">
            <HomeBuyingInputSection
              input={input}
              onChange={updateInput}
              onReset={reset}
              hasMortgageLimitCalculator={hasMortgageLimitCalculator}
            />
          </div>

          {/* 결과 섹션 */}
          <div id="home-buying-result" className="scroll-mt-24 lg:col-span-7">
            <HomeBuyingResultSection
              result={result}
              currentCash={input.currentCash}
              input={input}
              onChange={updateInput}
            />
          </div>
        </div>
      </div>
    </HomeBuyingShareUrlProvider>
  );
}
