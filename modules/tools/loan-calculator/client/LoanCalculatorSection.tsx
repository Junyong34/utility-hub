'use client';

import {
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import { BottomSheet } from '@/shared/client/bottom-sheet';
import { TooltipProvider } from '@/shared/ui/tooltip';
import { LoanInputForm, LoanResultCard } from '../ui.ts';
import { LoanResultsView } from './LoanResultsView.tsx';
import { ShareButton } from './ShareButton.tsx';
import { useLoanCalculator } from './useLoanCalculator.ts';

export function LoanCalculatorSection() {
  const {
    principal,
    principalDisplay,
    annualRate,
    termMode,
    termValue,
    method,
    showResults,
    hasCalculated,
    canCalculate,
    result,
    isSharePreview,
    suggestionItems,
    shareUrl,
    setAnnualRate,
    setTermValue,
    setMethod,
    setShowResults,
    handleTermModeChange,
    handleReset,
    resetAll,
    returnToMine,
    applySharePreview,
    handlePrincipalChange,
    handleCalculate,
    addToPrincipal,
    addToRate,
    addToTerm,
  } = useLoanCalculator();

  return (
    <TooltipProvider delayDuration={0} skipDelayDuration={0}>
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <CalculatorResetMenu
            onResetCurrent={handleReset}
            onResetAll={resetAll}
            scopeLabel="대출 계산기 탭"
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

        <LoanInputForm
          principal={principal}
          principalDisplay={principalDisplay}
          annualRate={annualRate}
          termMode={termMode}
          termValue={termValue}
          method={method}
          canCalculate={canCalculate}
          onPrincipalChange={handlePrincipalChange}
          onAnnualRateChange={setAnnualRate}
          onTermModeChange={handleTermModeChange}
          onTermValueChange={setTermValue}
          onMethodChange={setMethod}
          onReset={handleReset}
          onCalculate={handleCalculate}
          addToPrincipal={addToPrincipal}
          addToRate={addToRate}
          addToTerm={addToTerm}
        />

        {hasCalculated && result && (
          <LoanResultCard
            result={result}
            principal={principal}
            annualRate={annualRate}
            method={method}
            action={
              <ShareButton
                variant="outline"
                size="sm"
                showLabel={false}
                url={shareUrl}
              />
            }
          />
        )}

        <BottomSheet
          isOpen={showResults && hasCalculated && !!result}
          onClose={() => setShowResults(false)}
          title="상환 계획 상세"
          maxHeight="90vh"
        >
          {hasCalculated && result && (
            <LoanResultsView
              result={result}
              principal={principal}
              annualRate={annualRate}
              method={method}
            />
          )}
        </BottomSheet>
      </section>
    </TooltipProvider>
  );
}
