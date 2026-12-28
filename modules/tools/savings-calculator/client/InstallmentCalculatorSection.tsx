'use client';

import {
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import { BottomSheet } from '@/shared/client/bottom-sheet';
import { TooltipProvider } from '@/shared/ui/tooltip';
import { InstallmentInputForm, InstallmentResultCard } from '../ui.ts';
import { SavingsResultsView } from './SavingsResultsView.tsx';
import { ShareButton } from './ShareButton.tsx';
import { useInstallmentCalculator } from './useInstallmentCalculator.ts';

export function InstallmentCalculatorSection() {
  const {
    monthly,
    monthlyDisplay,
    rate,
    periodMode,
    period,
    periodExtraMonths,
    interestType,
    taxType,
    customTaxRate,
    showResults,
    hasCalculated,
    canCalculate,
    result,
    isSharePreview,
    suggestionItems,
    shareUrl,
    setRate,
    setPeriod,
    setInterestType,
    setTaxType,
    setCustomTaxRate,
    setShowResults,
    handlePeriodModeChange,
    handleReset,
    resetAll,
    returnToMine,
    applySharePreview,
    handleMonthlyChange,
    handleCalculate,
    addToMonthly,
    addToRate,
    addToPeriod,
  } = useInstallmentCalculator();

  return (
    <TooltipProvider delayDuration={0} skipDelayDuration={0}>
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <CalculatorResetMenu
            onResetCurrent={handleReset}
            onResetAll={resetAll}
            scopeLabel="적금 탭"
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

        <div className="rounded-lg bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800 p-4">
          <h2 className="text-sm font-semibold text-indigo-900 dark:text-indigo-100 mb-2">
            🏦 적금(정기적금)이란?
          </h2>
          <p className="text-sm text-indigo-800 dark:text-indigo-200">
            매월 일정 금액을 납입하여 만기에 모은 원금과 이자를 받는
            금융상품입니다. 목돈 마련을 위해 계획적으로 저축할 수 있으며, 각
            납입금에 대해 이자가 계산됩니다.
          </p>
        </div>

        <InstallmentInputForm
          monthly={monthly}
          monthlyDisplay={monthlyDisplay}
          rate={rate}
          periodMode={periodMode}
          period={period}
          periodExtraMonths={periodExtraMonths}
          interestType={interestType}
          taxType={taxType}
          customTaxRate={customTaxRate}
          canCalculate={canCalculate}
          onMonthlyChange={handleMonthlyChange}
          onRateChange={setRate}
          onPeriodModeChange={handlePeriodModeChange}
          onPeriodChange={setPeriod}
          onInterestTypeChange={setInterestType}
          onTaxTypeChange={setTaxType}
          onCustomTaxRateChange={setCustomTaxRate}
          onReset={handleReset}
          onCalculate={handleCalculate}
          addToMonthly={addToMonthly}
          addToRate={addToRate}
          addToPeriod={addToPeriod}
        />

        {hasCalculated && result && (
          <InstallmentResultCard
            result={result}
            monthly={monthly}
            rate={rate}
            interestType={interestType}
            taxType={taxType}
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
          title="월별 적립 상세"
          maxHeight="90vh"
        >
          {hasCalculated && result && (
            <SavingsResultsView
              result={result}
              title="적금 월별 적립 내역"
              type="installment"
              monthly={monthly}
              rate={rate}
              interestType={interestType}
              taxType={taxType}
            />
          )}
        </BottomSheet>
      </section>
    </TooltipProvider>
  );
}
