import { useEffect, useLayoutEffect, type RefObject } from 'react';

/**
 * 화면을 가득 채운 동안 뒤의 페이지로 초점이 가지 않게 막는다.
 * step이 바뀌면서 누르던 버튼이 사라지면 초점을 화면으로 되돌린다.
 */
export function useFullScreen(
  screenRef: RefObject<HTMLElement | null>,
  step: string
) {
  // Radix 창은 body에 포털로 열리므로 이 화면도 body에 띄우고 배경 main을 inert로 막는다.
  useLayoutEffect(() => {
    const main = document.querySelector('main');
    if (main) main.inert = true;
    screenRef.current?.focus({ preventScroll: true });
    return () => {
      if (main) main.inert = false;
    };
  }, [screenRef]);

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const active = document.activeElement;
    if (!screen.contains(active) && !active?.closest('[role="dialog"]'))
      screen.focus({ preventScroll: true });
  }, [screenRef, step]);
}
