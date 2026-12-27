import { useEffect, useRef, useState } from 'react';

/** 이만큼 움직여야 누르기가 아니라 끌기로 본다. */
const DRAG_THRESHOLD_PX = 5;
/** 놓는 순간의 속도로 더 미끄러질 시간. */
const GLIDE_MS = 180;

/** 칸의 왼쪽을 앞 칸이 살짝 보이는 자리에 맞춘 스크롤 위치. */
function getStops(rail: HTMLElement, peek: number): number[] {
  const origin = rail.getBoundingClientRect().left - rail.scrollLeft + peek;
  const max = rail.scrollWidth - rail.clientWidth;
  return [...rail.children]
    .map(cell => cell.getBoundingClientRect().left - origin)
    .map(left => Math.min(Math.max(left, 0), max))
    .concat(max);
}

function glideTo(rail: HTMLElement, left: number) {
  rail.scrollTo({
    left,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  });
}

/**
 * 마우스로 줄을 끌어 넘긴다. 터치는 브라우저의 스크롤을 그대로 쓴다.
 * 줄 끝에 겹쳐 둔 화살표에서 시작해도 끌리게 둘을 감싼 `frame`에서 받는다.
 */
function enableDrag(
  rail: HTMLElement,
  frame: HTMLElement,
  peek: number,
  signal: AbortSignal
) {
  let drag: {
    moved: boolean;
    startX: number;
    startLeft: number;
    lastX: number;
    lastTime: number;
    velocity: number;
  } | null = null;
  let suppressClick = false;

  const end = (event: PointerEvent) => {
    if (!drag) return;
    const { moved, lastTime, velocity } = drag;
    drag = null;
    if (!moved) return;
    delete rail.dataset.dragging;
    suppressClick = true;
    // 멈췄다가 놓으면 미끄러지지 않는다.
    const speed = event.timeStamp - lastTime < 80 ? velocity : 0;
    const goal = rail.scrollLeft - speed * GLIDE_MS;
    glideTo(
      rail,
      getStops(rail, peek).reduce((best, stop) =>
        Math.abs(stop - goal) < Math.abs(best - goal) ? stop : best
      )
    );
  };

  frame.addEventListener(
    'pointerdown',
    event => {
      suppressClick = false;
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = {
        moved: false,
        startX: event.clientX,
        startLeft: rail.scrollLeft,
        lastX: event.clientX,
        lastTime: event.timeStamp,
        velocity: 0,
      };
    },
    { signal }
  );
  frame.addEventListener(
    'pointermove',
    event => {
      if (!drag) return;
      if (event.buttons === 0) return end(event);
      if (!drag.moved) {
        if (Math.abs(event.clientX - drag.startX) < DRAG_THRESHOLD_PX) return;
        drag.moved = true;
        drag.startX = event.clientX;
        drag.startLeft = rail.scrollLeft;
        rail.setPointerCapture(event.pointerId);
        rail.dataset.dragging = '';
        // 끄는 동안 칸에 달라붙지 않게 한다. 놓을 때는 직접 맞춘다.
        rail.style.scrollSnapType = 'none';
        // 끌기 시작한 카드가 고른 것처럼 보이지 않게 한다.
        const focused = document.activeElement;
        if (focused instanceof HTMLElement && rail.contains(focused))
          focused.blur();
      }
      const elapsed = event.timeStamp - drag.lastTime;
      if (elapsed > 0) drag.velocity = (event.clientX - drag.lastX) / elapsed;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
      rail.scrollLeft = drag.startLeft - (event.clientX - drag.startX);
    },
    { signal }
  );
  frame.addEventListener('pointerup', end, { signal });
  frame.addEventListener('pointercancel', end, { signal });
  frame.addEventListener('dragstart', event => event.preventDefault(), {
    signal,
  });
  // 끌고 놓은 자리의 카드가 열리지 않게 한다. 키보드로 누른 것은 막지 않는다.
  frame.addEventListener(
    'click',
    event => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true, signal }
  );
}

/**
 * 가로로 넘기는 줄의 양끝 상태와 넘기는 동작.
 * `peek`은 넘긴 뒤 앞 칸을 살짝 보여 줄 폭이다. 화살표는 줄과 같은 부모 안에 둔다.
 */
export function useRailScroll<T extends HTMLElement>(peek: number) {
  const railRef = useRef<T>(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const update = () => {
      const atStart = rail.scrollLeft <= 1;
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
      setEdges(current =>
        current.atStart === atStart && current.atEnd === atEnd
          ? current
          : { atStart, atEnd }
      );
    };
    const listeners = new AbortController();
    const { signal } = listeners;
    // 관찰을 시작할 때도 한 번 불려 처음 상태를 맞춘다.
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    rail.addEventListener('scroll', update, { passive: true, signal });
    enableDrag(rail, rail.parentElement ?? rail, peek, signal);
    return () => {
      observer.disconnect();
      listeners.abort();
    };
  }, [peek]);

  /** 잘려 보이던 칸이 다음 화면에서 온전히 보이게 넘긴다. */
  const move = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    const view = rail.getBoundingClientRect();
    const cells = [...rail.children].map(cell => cell.getBoundingClientRect());
    const stops = getStops(rail, peek);
    const from = rail.scrollLeft;
    if (direction === 1) {
      const cut = cells.findIndex(({ right }) => right > view.right + 1);
      const stop = stops[cut];
      glideTo(
        rail,
        stop !== undefined && stop > from + 1 ? stop : from + rail.clientWidth
      );
      return;
    }
    const cut = cells.findLast(({ left }) => left < view.left - 1);
    // 잘린 칸이 오른쪽 끝에 온전히 들어오는 가장 앞자리.
    const earliest = cut ? from + cut.right - view.right + peek : 0;
    const stop = stops.find(left => left >= earliest);
    glideTo(
      rail,
      stop !== undefined && stop < from - 1 ? stop : from - rail.clientWidth
    );
  };

  return { railRef, ...edges, move };
}
