import { useEffect } from 'react';

import { canAim } from '../../domain/play-state.ts';
import type { ClawSession } from './claw-session.ts';

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
const TURN_KEYS: Readonly<Record<string, number>> = { KeyQ: -1, KeyE: 1 };

export function isKeyboardFocusedControl(
  target: EventTarget | null,
  selector: string
): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest(selector);
  return control !== null && control.matches(':focus-visible');
}

/** 방향키로 옮기고 Q·E로 돌리고 스페이스로 내린다. 동전 넣기와 인형 꺼내기는 Enter다. 한글 입력 상태에서도 된다. */
export function useKeyboardControls(session: ClawSession, onEnter: () => void) {
  useEffect(() => {
    const held = new Set<string>();
    const applyStick = () => {
      let x = 0;
      let y = 0;
      for (const code of held) {
        x += ARROWS[code][0];
        y += ARROWS[code][1];
      }
      session.setStick({ x, y });
    };
    const handleDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // 설정이나 바구니를 연 동안에는 키를 그 창에 맡긴다.
      if (
        event.target instanceof Element &&
        event.target.closest('[role=dialog]')
      )
        return;
      if (event.code in ARROWS) {
        if (!canAim(session.current.phase)) return;
        event.preventDefault();
        held.add(event.code);
        applyStick();
      } else if (event.code in TURN_KEYS) {
        if (!canAim(session.current.phase)) return;
        session.turn(TURN_KEYS[event.code]);
      } else if (event.code === 'Space') {
        if (event.target instanceof Element && event.target.closest('input'))
          return;
        if (isKeyboardFocusedControl(event.target, 'button, a')) return;
        event.preventDefault();
        if (event.repeat) return;
        session.drop();
      } else if (event.code === 'Enter') {
        if (isKeyboardFocusedControl(event.target, 'button, a')) return;
        event.preventDefault();
        if (event.repeat) return;
        onEnter();
      }
    };
    const handleUp = (event: KeyboardEvent) => {
      if (held.delete(event.code)) applyStick();
    };
    const handleBlur = () => {
      held.clear();
      applyStick();
    };
    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [onEnter, session]);
}
