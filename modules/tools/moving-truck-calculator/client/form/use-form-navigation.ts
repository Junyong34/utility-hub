import { useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import type { InventoryDraft } from '../../domain/types.ts';
import { selectFocusTarget } from '../../ui/calculator/screen-targets.ts';

type View = 'input' | 'result';

/**
 * 입력과 결과 사이의 이동, 짐 패널 접기, 그때의 스크롤과 초점.
 * 숨긴 영역은 초점을 받지 못하므로 `flushSync`로 먼저 그린 뒤 옮긴다.
 */
export function useFormNavigation({
  rootRef,
  inventoryRef,
  resultRef,
  headingRef,
  mobileHeadingRef,
}: {
  rootRef: RefObject<HTMLElement | null>;
  inventoryRef: RefObject<HTMLElement | null>;
  resultRef: RefObject<HTMLElement | null>;
  headingRef: RefObject<HTMLElement | null>;
  mobileHeadingRef: RefObject<HTMLElement | null>;
}) {
  const [requestedView, setView] = useState<View>('input');
  const [collapsed, setCollapsed] = useState(false);
  const inventoryScrollTopRef = useRef(0);
  /** 결과를 보고 돌아올 때 복구할 입력 화면의 위치. */
  const inputPlaceRef = useRef<{ focus: HTMLElement | null; scrollY: number }>({
    focus: null,
    scrollY: 0,
  });

  const restoreInventoryScroll = () => {
    if (inventoryRef.current)
      inventoryRef.current.scrollTop = inventoryScrollTopRef.current;
  };

  const getVisibleResultHeading = () =>
    mobileHeadingRef.current && mobileHeadingRef.current.offsetParent !== null
      ? mobileHeadingRef.current
      : headingRef.current;

  const goToResult = (selector: string) => {
    const target =
      resultRef.current?.querySelector<HTMLElement>(selector) ??
      resultRef.current;
    target?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  };

  /** 결과의 안내에서 입력 화면의 특정 위치로 바로 간다. */
  const goToInput = (selector: string) => {
    flushSync(() => {
      setView('input');
      setCollapsed(false);
    });
    restoreInventoryScroll();
    const target = rootRef.current?.querySelector<HTMLElement>(selector);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center' });
  };

  return {
    requestedView,
    collapsed,
    getVisibleResultHeading,
    goToInput,
    rememberInputFocus: (focus: HTMLElement) => {
      inputPlaceRef.current.focus = focus;
    },
    showResult: () => {
      inputPlaceRef.current.scrollY = window.scrollY;
      flushSync(() => setView('result'));
      getVisibleResultHeading()?.focus({ preventScroll: true });
      rootRef.current?.scrollIntoView({ block: 'start' });
    },
    showInput: () => {
      flushSync(() => setView('input'));
      const { focus, scrollY } = inputPlaceRef.current;
      if (focus?.isConnected) focus.focus({ preventScroll: true });
      window.scrollTo({ top: scrollY });
    },
    collapseInventory: () => {
      inventoryScrollTopRef.current = inventoryRef.current?.scrollTop ?? 0;
      setCollapsed(true);
    },
    expandInventory: () => {
      flushSync(() => setCollapsed(false));
      restoreInventoryScroll();
    },
    viewRecommendation: () => goToResult(selectFocusTarget('recommendation')),
    viewShownReason: () => goToResult(selectFocusTarget('shown-combination')),
    viewItems: ({ rows }: InventoryDraft) =>
      goToInput(
        selectFocusTarget(
          rows.some(row => row.kind === 'item')
            ? 'items'
            : rows.length > 0
              ? 'boxes'
              : 'unmeasured'
        )
      ),
    reset: () => {
      setView('input');
      setCollapsed(false);
      inventoryScrollTopRef.current = 0;
      inputPlaceRef.current = { focus: null, scrollY: 0 };
    },
  };
}
