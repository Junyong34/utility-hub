'use client';

import {
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import { BottomSheet } from '@/shared/client/bottom-sheet';
import { TooltipProvider } from '@/shared/ui/tooltip';
import { DepositInputForm, DepositResultCard } from '../ui.ts';
import { SavingsResultsView } from './SavingsResultsView.tsx';
import { ShareButton } from './ShareButton.tsx';
import { useDepositCalculator } from './useDepositCalculator.ts';

export function DepositCalculatorSection() {
  const {
    amount,
    amountDisplay,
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
    handleAmountChange,
    handleCalculate,
    addToAmount,
    addToRate,
    addToPeriod,
  } = useDepositCalculator();

  return (
    <TooltipProvider delayDuration={0} skipDelayDuration={0}>
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <CalculatorResetMenu
            onResetCurrent={handleReset}
            onResetAll={resetAll}
            scopeLabel="예금 탭"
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

        <div className="rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 p-4">
          <h2 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
            💰 예금(정기예금)이란?
          </h2>
          <p className="text-sm text-blue-800 dark:text-blue-200">
            한 번에 목돈을 예치하고 만기에 원금과 이자를 받는 금융상품입니다.
            예치 기간 동안 자금을 인출하지 않고 고정된 이자율로 이자를 받을 수
            있습니다.
          </p>
        </div>

        <DepositInputForm
          amount={amount}
          amountDisplay={amountDisplay}
          rate={rate}
          periodMode={periodMode}
          period={period}
          periodExtraMonths={periodExtraMonths}
          interestType={interestType}
          taxType={taxType}
          customTaxRate={customTaxRate}
          canCalculate={canCalculate}
          onAmountChange={handleAmountChange}
          onRateChange={setRate}
          onPeriodModeChange={handlePeriodModeChange}
          onPeriodChange={setPeriod}
          onInterestTypeChange={setInterestType}
          onTaxTypeChange={setTaxType}
          onCustomTaxRateChange={setCustomTaxRate}
          onReset={handleReset}
          onCalculate={handleCalculate}
          addToAmount={addToAmount}
          addToRate={addToRate}
          addToPeriod={addToPeriod}
        />

        {hasCalculated && result && (
          <DepositResultCard
            result={result}
            amount={amount}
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
          title="월별 이자 상세"
          maxHeight="90vh"
        >
          {hasCalculated && result && (
            <SavingsResultsView
              result={result}
              title="예금 월별 이자 내역"
              type="deposit"
              amount={amount}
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
