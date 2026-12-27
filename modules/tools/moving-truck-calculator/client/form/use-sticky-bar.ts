import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';

/**
 * 글자를 입력하다 다른 카드를 누르면 탭이 끝날 때까지 하단 막대를 숨겨 둔다.
 * 먼저 나타나면 카드 대신 막대가 눌린다.
 */
export function useStickyBarHold(
  rootRef: RefObject<HTMLElement | null>,
  barRef: RefObject<HTMLElement | null>
) {
  const [held, setHeld] = useState(false);
  const holdingRef = useRef(false);

  const release = useCallback(() => {
    holdingRef.current = false;
    setHeld(false);
  }, []);

  useEffect(() => {
    if (!held) return;
    let rafId: number | null = null;
    const releaseNow = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      release();
    };
    const releaseNextFrame = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(releaseNow);
    };
    window.addEventListener('click', releaseNow);
    window.addEventListener('mouseup', releaseNextFrame);
    window.addEventListener('pointercancel', releaseNow);
    window.addEventListener('touchcancel', releaseNow);
    window.addEventListener('scroll', releaseNow, {
      passive: true,
      capture: true,
    });
    window.addEventListener('keydown', releaseNow);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('click', releaseNow);
      window.removeEventListener('mouseup', releaseNextFrame);
      window.removeEventListener('pointercancel', releaseNow);
      window.removeEventListener('touchcancel', releaseNow);
      window.removeEventListener('scroll', releaseNow, { capture: true });
      window.removeEventListener('keydown', releaseNow);
    };
  }, [held, release]);

  const holdForTap = (eventTarget: EventTarget | null) => {
    if (holdingRef.current) return;
    const active = document.activeElement;
    if (
      active instanceof HTMLInputElement &&
      rootRef.current?.contains(active) &&
      eventTarget !== active &&
      !(eventTarget instanceof Node && barRef.current?.contains(eventTarget))
    ) {
      holdingRef.current = true;
      flushSync(() => setHeld(true));
    }
  };

  return { held, holdForTap, release };
}

/** 첫 담기나 키보드 닫기 직후 하단 막대가 누른 행을 가릴 때만 움직인다. */
export function useRevealAboveBar(
  barRef: RefObject<HTMLElement | null>,
  inventoryRef: RefObject<HTMLElement | null>,
  visible: boolean
) {
  useLayoutEffect(() => {
    const bar = barRef.current;
    const target = document.activeElement;
    if (
      !visible ||
      !bar?.offsetHeight ||
      !target ||
      !inventoryRef.current?.contains(target)
    )
      return;
    const overlap =
      target.getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
    if (overlap > 0) window.scrollBy({ top: overlap + 8, behavior: 'instant' });
  }, [barRef, inventoryRef, visible]);
}
