'use client';

import { useCallback, useState } from 'react';

export function useLotto() {
  const [currentGames, setCurrentGames] = useState<number[][]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // 생성 요청이 들어오면 일단 로딩 상태를 올리고,
  // delayMs 동안 실제 setCurrentGames 반영을 지연시켜 UI 전환 여유를 줍니다.
  const generateFromGames = useCallback(
    (games: number[][], delayMs: number = 300) => {
      setIsGenerating(true);
      setTimeout(() => {
        setCurrentGames(games);
        setIsGenerating(false);
      }, delayMs);
    },
    []
  );

  // 결과 리스트를 즉시 비웁니다(애니메이션/공유 상태 초기화 목적)
  const clearCurrent = useCallback(() => {
    setCurrentGames([]);
  }, []);

  return {
    currentGames,
    isGenerating,
    generateFromGames,
    clearCurrent,
  };
}
