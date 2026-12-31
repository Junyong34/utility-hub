'use client';

import { useEffect, useRef } from 'react';
import {
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import { BottomSheet } from '@/shared/client/bottom-sheet';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { TooltipProvider } from '@/shared/ui/tooltip';
import { LoanInputForm, LoanResultCard } from '../ui.ts';
import { LoanScenarioSection } from './LoanScenarioSection.tsx';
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
    termExtraMonths,
    method,
    months,
    showResults,
    resultFocusRequest,
    hasCalculated,
    canCalculate,
    result,
    isSharePreview,
    pendingScheduleHandoff,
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
    applyScheduleHandoff,
    dismissScheduleHandoff,
    applyConditions,
    handlePrincipalChange,
    handleCalculate,
    addToPrincipal,
    addToRate,
    addToTerm,
  } = useLoanCalculator();
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (resultFocusRequest === 0) return;
    resultRef.current?.scrollIntoView({ block: 'start' });
    resultRef.current?.focus({ preventScroll: true });
  }, [resultFocusRequest]);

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

        {!isSharePreview && pendingScheduleHandoff ? (
          <div
            role="region"
            aria-label="홈에서 계산한 조건 적용"
            data-testid="loan-schedule-handoff-banner"
            className="flex flex-col gap-3 rounded-xl border border-beige-deep bg-cream-soft p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1 text-sm">
              <p className="font-bold text-foreground">
                홈에서 계산한 조건이 있어요
              </p>
              <p className="text-muted-foreground tabular-nums">
                {formatCurrencyToKoreanUnits(pendingScheduleHandoff.principal)}{' '}
                · 연 {pendingScheduleHandoff.annualRate}% ·{' '}
                {pendingScheduleHandoff.termMonths % 12 === 0
                  ? `${pendingScheduleHandoff.termMonths / 12}년`
                  : `${pendingScheduleHandoff.termMonths}개월`}{' '}
                ·{' '}
                {pendingScheduleHandoff.repaymentMethod === 'equal-principal'
                  ? '원금균등'
                  : pendingScheduleHandoff.repaymentMethod === 'lump-sum'
                    ? '만기일시'
                    : '원리금균등'}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button type="button" size="sm" onClick={applyScheduleHandoff}>
                조건 적용
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={dismissScheduleHandoff}
              >
                기존 입력 유지
              </Button>
            </div>
          </div>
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
          termExtraMonths={termExtraMonths}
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
          <section
            ref={resultRef}
            tabIndex={-1}
            aria-label="대출 계산 결과"
            className="scroll-mt-28 outline-none"
          >
            <LoanScenarioSection
              principal={Number(principal)}
              annualRate={Number(annualRate)}
              months={months}
              method={method}
              onApply={applyConditions}
              onOpenSchedule={() => setShowResults(true)}
            >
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
            </LoanScenarioSection>
          </section>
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
              shareUrl={shareUrl}
            />
          )}
        </BottomSheet>
      </section>
    </TooltipProvider>
  );
}
