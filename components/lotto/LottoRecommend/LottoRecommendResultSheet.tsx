'use client';

import { useEffect, useRef } from 'react';
import { BottomSheet } from '@/shared/client/bottom-sheet';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { celebrate } from '@/shared/client/confetti';
import { LottoAnalysisLoading } from './LottoAnalysisLoading';
import { LottoRecommendActions } from './LottoRecommendActions';
import { LottoRecommendResults } from './LottoRecommendResults';
import { useLottoRecommend } from './LottoRecommendProvider';

export function LottoRecommendResultSheet() {
  const {
    state: {
      isGenerating,
      currentGames,
      resultSheetOpen,
      analysisStages,
      analysisStage,
      analysisStepIndex,
      analysisProgress,
    },
    actions: { openResultSheet, closeResultSheet },
  } = useLottoRecommend();

  // Track previous isGenerating state to detect transition
  const prevIsGeneratingRef = useRef<boolean>(isGenerating);

  // Trigger confetti when analysis completes (번호 분석 중 -> 추천 번호 결과)
  useEffect(() => {
    const wasGenerating = prevIsGeneratingRef.current;
    const justFinished = wasGenerating && !isGenerating;

    if (justFinished && currentGames.length > 0 && resultSheetOpen) {
      // Small delay to ensure the UI has updated
      const timer = setTimeout(() => {
        celebrate();
      }, 300);

      return () => clearTimeout(timer);
    }

    prevIsGeneratingRef.current = isGenerating;
  }, [isGenerating, currentGames.length, resultSheetOpen]);

  // 결과가 생성되었거나 분석 중일 때만 시트를 렌더링해 불필요한 DOM 생성 방지.
  const hasRenderableContent = isGenerating || currentGames.length > 0;
  if (!hasRenderableContent) return null;

  return (
    <div className="space-y-3">
      {!resultSheetOpen && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={openResultSheet}
          >
            {isGenerating ? '분석 창 다시 열기' : '결과 다시 보기'}
          </Button>
        </div>
      )}

      <BottomSheet
        isOpen={resultSheetOpen}
        onClose={closeResultSheet}
        title={isGenerating ? '번호 분석 중' : '추천 번호 결과'}
        maxHeight="85vh"
      >
        <div
          className={cn(
            'space-y-4 transition-all duration-300',
            resultSheetOpen
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-2'
          )}
        >
          {isGenerating ? (
            <LottoAnalysisLoading
              stages={analysisStages}
              currentStage={analysisStage}
              currentStepIndex={analysisStepIndex}
              progress={analysisProgress}
            />
          ) : (
            <>
              <LottoRecommendActions />
              <LottoRecommendResults />
            </>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
