'use client';

import * as React from 'react';
import {
  validateTenMillionPriceDraft,
  wonToTenMillionInput,
} from '../public.ts';

export interface UseExploreFilterBarOptions {
  minPriceWon: number | null;
  maxPriceWon: number | null;
  layoutDependencies: ReadonlyArray<unknown>;
  onChangePriceRange: (minWon: number | null, maxWon: number | null) => void;
}

export function useExploreFilterBar({
  minPriceWon,
  maxPriceWon,
  layoutDependencies,
  onChangePriceRange,
}: UseExploreFilterBarOptions) {
  const railRef = React.useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);

  const [pricePopoverOpen, setPricePopoverOpen] = React.useState(false);
  const [minDraft, setMinDraft] = React.useState(() =>
    wonToTenMillionInput(minPriceWon)
  );
  const [maxDraft, setMaxDraft] = React.useState(() =>
    wonToTenMillionInput(maxPriceWon)
  );
  const [priceError, setPriceError] = React.useState<string | null>(null);

  const updateScrollEdges = React.useCallback(() => {
    const rail = railRef.current;
    if (!rail) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    if (maxScroll <= 2) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }
    setCanScrollPrev(rail.scrollLeft > 2);
    setCanScrollNext(rail.scrollLeft < maxScroll - 2);
  }, []);

  React.useEffect(() => {
    updateScrollEdges();
    const rail = railRef.current;
    if (!rail || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      updateScrollEdges();
    });
    observer.observe(rail);
    for (const child of rail.children) {
      observer.observe(child);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 조건명·동 목록 변경 시 칩 너비 재측정
  }, [updateScrollEdges, ...layoutDependencies]);

  const scrollRailStep = React.useCallback((direction: 'prev' | 'next') => {
    const rail = railRef.current;
    if (!rail) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const items = Array.from(rail.children) as HTMLElement[];

    if (direction === 'next') {
      const currentRight = rail.scrollLeft + rail.clientWidth;
      const hiddenItem = items.find(
        el => el.offsetLeft + el.offsetWidth > currentRight - 2
      );
      const targetLeft = hiddenItem
        ? Math.min(
            maxScroll,
            Math.max(
              rail.scrollLeft + 96,
              hiddenItem.offsetLeft +
                hiddenItem.offsetWidth -
                rail.clientWidth +
                12
            )
          )
        : maxScroll;
      rail.scrollTo({ left: targetLeft, behavior });
      return;
    }

    const prevHidden = [...items]
      .reverse()
      .find(el => el.offsetLeft < rail.scrollLeft + 2);
    const targetLeft = prevHidden
      ? Math.max(0, Math.min(rail.scrollLeft - 96, prevHidden.offsetLeft - 8))
      : 0;
    rail.scrollTo({ left: targetLeft, behavior });
  }, []);

  const handleRailFocusCapture = React.useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      const rail = railRef.current;
      const target = event.target as HTMLElement | null;
      if (!rail || !target || !rail.contains(target)) return;

      const targetLeft = target.offsetLeft;
      const targetRight = targetLeft + target.offsetWidth;
      const viewLeft = rail.scrollLeft;
      const viewRight = viewLeft + rail.clientWidth;

      if (targetLeft < viewLeft) {
        rail.scrollTo({ left: Math.max(0, targetLeft - 8), behavior: 'auto' });
      } else if (targetRight > viewRight) {
        rail.scrollTo({
          left: Math.min(
            rail.scrollWidth - rail.clientWidth,
            targetRight - rail.clientWidth + 8
          ),
          behavior: 'auto',
        });
      }
    },
    []
  );

  const handleRailMouseDown = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, select, input, a, label')) {
        return;
      }
      const rail = railRef.current;
      if (!rail || rail.scrollWidth <= rail.clientWidth + 2) return;

      const startX = event.clientX;
      const startScrollLeft = rail.scrollLeft;
      let dragging = false;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const deltaX = moveEvent.clientX - startX;
        if (!dragging && Math.abs(deltaX) > 4) {
          dragging = true;
        }
        if (dragging) {
          rail.scrollLeft = startScrollLeft - deltaX;
        }
      };

      const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    []
  );

  const handlePricePopoverOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setMinDraft(wonToTenMillionInput(minPriceWon));
        setMaxDraft(wonToTenMillionInput(maxPriceWon));
        setPriceError(null);
      } else {
        setMinDraft(wonToTenMillionInput(minPriceWon));
        setMaxDraft(wonToTenMillionInput(maxPriceWon));
        setPriceError(null);
      }
      setPricePopoverOpen(nextOpen);
    },
    [minPriceWon, maxPriceWon]
  );

  const handleFillPricePreset = React.useCallback(
    (minText: string, maxText: string) => {
      setMinDraft(minText);
      setMaxDraft(maxText);
      setPriceError(null);
    },
    []
  );

  const handleApplyPriceDraft = React.useCallback(() => {
    const validated = validateTenMillionPriceDraft(minDraft, maxDraft);
    if (!validated.valid) {
      setPriceError(validated.error);
      return;
    }
    setPriceError(null);
    onChangePriceRange(validated.minPriceWon, validated.maxPriceWon);
    setPricePopoverOpen(false);
  }, [minDraft, maxDraft, onChangePriceRange]);

  const handleCancelPriceDraft = React.useCallback(() => {
    setMinDraft(wonToTenMillionInput(minPriceWon));
    setMaxDraft(wonToTenMillionInput(maxPriceWon));
    setPriceError(null);
    setPricePopoverOpen(false);
  }, [minPriceWon, maxPriceWon]);

  const resetRailAndPriceDraft = React.useCallback(() => {
    setPricePopoverOpen(false);
    setMinDraft('');
    setMaxDraft('');
    setPriceError(null);
    railRef.current?.scrollTo({ left: 0, behavior: 'auto' });
  }, []);

  return {
    railRef,
    canScrollPrev,
    canScrollNext,
    updateScrollEdges,
    scrollRailStep,
    handleRailFocusCapture,
    handleRailMouseDown,
    pricePopoverOpen,
    minDraft,
    maxDraft,
    priceError,
    setMinDraft: (next: string) => {
      setMinDraft(next);
      if (priceError) setPriceError(null);
    },
    setMaxDraft: (next: string) => {
      setMaxDraft(next);
      if (priceError) setPriceError(null);
    },
    handlePricePopoverOpenChange,
    handleFillPricePreset,
    handleApplyPriceDraft,
    handleCancelPriceDraft,
    resetRailAndPriceDraft,
  };
}
