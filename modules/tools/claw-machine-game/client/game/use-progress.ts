import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { isBroke, refundOnLeave } from '../../domain/coin-wallet.ts';
import type { PlayPhase } from '../../domain/play-state.ts';
import { createProgress, type Progress } from '../../domain/progress.ts';
import { advanceRefill } from '../../domain/refill.ts';
import { readSave, writeSave } from '../../domain/save.ts';

const SAVE_KEY = 'zento:claw-machine:save:v1';
const CLOCK_MS = 500;

function loadText(): string | null {
  try {
    return window.localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

function saveText(text: string) {
  try {
    window.localStorage.setItem(SAVE_KEY, text);
  } catch {
    // 저장이 막혀 있으면 페이지를 연 동안에만 이어진다.
  }
}

function listenForOtherTabs(onChange: () => void) {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

/** 지난번에 남긴 것. 가게에 들어가기 전에 알려 준다. 없으면 null */
export function useLastVisit(): { coins: number; kinds: number } | null {
  const text = useSyncExternalStore(listenForOtherTabs, loadText, () => null);
  if (text === null) return null;
  const { wallet, shelf } = readSave(text, () => 0);
  return { coins: wallet.coins, kinds: shelf.length };
}

/** 동전, 퀘스트, 진열장을 갖고 있다가 바뀔 때마다 브라우저에 저장한다. */
export function useProgress({
  phase,
  isIdle,
  onRefill,
}: {
  /** 하고 있는 판의 단계. 기계 앞이 아니면 READY */
  phase: PlayPhase;
  /** 판 사이라서 무료 충전을 진행해도 되는지 */
  isIdle: boolean;
  /** 기다린 동전이 들어왔을 때. 몇 번째인지 함께 알린다. */
  onRefill: (round: number) => void;
}) {
  const [progress, setProgress] = useState(() => createProgress(Math.random));
  const [isLoaded, setIsLoaded] = useState(false);
  const [now, setNow] = useState(0);
  // 한 번에 여러 가지가 바뀌어도 늘 마지막 값에서 이어 간다.
  const latest = useRef(progress);

  const update = useCallback((change: (before: Progress) => Progress) => {
    const next = change(latest.current);
    if (next === latest.current) return;
    latest.current = next;
    setProgress(next);
  }, []);

  /** 가게에 들어올 때 부른다. 다른 탭에서 한 것도 이어진다. */
  const load = useCallback(() => {
    const text = loadText();
    if (text !== null) update(() => readSave(text, Math.random));
    setIsLoaded(true);
  }, [update]);

  const { wallet, refill } = progress;
  useEffect(() => {
    if (!isLoaded) return;
    // 새로 고쳐도 나갈 때와 똑같이, 아직 안 한 판의 동전은 돌려준다.
    saveText(
      writeSave({ ...progress, wallet: refundOnLeave(wallet, phase, 'exit') })
    );
  }, [isLoaded, phase, progress, wallet]);

  const needsClock =
    isLoaded &&
    isIdle &&
    (refill.readyAt !== null || (isBroke(wallet) && refill.taken > 0));
  useEffect(() => {
    if (!needsClock) return;
    const tick = () => {
      const time = Date.now();
      const { taken } = latest.current.refill;
      setNow(time);
      update(before => advanceRefill(before, time));
      if (latest.current.refill.taken > taken)
        onRefill(latest.current.refill.taken);
    };
    const first = window.setTimeout(tick);
    const clock = window.setInterval(tick, CLOCK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(clock);
    };
  }, [needsClock, onRefill, update]);

  /** 바뀐 값을 바로 읽어야 하는 이벤트 처리에서만 쓴다. */
  const read = useCallback(() => latest.current, []);

  return { progress, now, load, read, update };
}
