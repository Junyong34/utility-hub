import {
  useEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';

const XL_QUERY = '(min-width: 1280px)';

function subscribeXl(callback: () => void) {
  const mq = window.matchMedia(XL_QUERY);
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getXlSnapshot() {
  return window.matchMedia(XL_QUERY).matches;
}

/** 세 영역을 나란히 놓는 폭인지 알려 준다. */
export function useIsXl(): boolean {
  return useSyncExternalStore(subscribeXl, getXlSnapshot, () => false);
}

/**
 * 1280px 이상에서 화면 아래까지 채울 작업 영역의 높이. 그보다 좁으면 null.
 * `layoutKey`에는 작업 영역 위의 안내처럼 시작 위치를 바꾸는 상태를 넣는다.
 */
export function useWorkspaceHeight(
  gridRef: RefObject<HTMLElement | null>,
  layoutKey: string
): number | null {
  const [workspaceHeight, setWorkspaceHeight] = useState<number | null>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const mq = window.matchMedia(XL_QUERY);
    let rafId: number | null = null;
    let active = true;

    const measure = () => {
      rafId = null;
      if (!active) return;
      if (!mq.matches) {
        setWorkspaceHeight(null);
        return;
      }
      const docTop = grid.getBoundingClientRect().top + window.scrollY;
      const next = Math.max(240, Math.floor(window.innerHeight - docTop - 16));
      setWorkspaceHeight(prev => (prev === next ? prev : next));
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('resize', schedule);
    mq.addEventListener('change', schedule);
    document.fonts?.ready?.then(() => {
      if (active) schedule();
    });

    return () => {
      active = false;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', schedule);
      mq.removeEventListener('change', schedule);
    };
  }, [gridRef, layoutKey]);

  return workspaceHeight;
}
