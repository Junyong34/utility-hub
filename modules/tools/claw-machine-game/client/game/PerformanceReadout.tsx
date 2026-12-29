import { useEffect, useRef } from 'react';

import type { ClawSession } from './claw-session.ts';

const INTERVAL_MS = 1000;

/** 주소에 ?debug를 붙였을 때만 보인다. 휴대폰 통과 조건을 재는 데 쓴다. */
export function PerformanceReadout({ session }: { session: ClawSession }) {
  const output = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let last = performance.now();
    session.takeStats();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const { frames, stepMs } = session.takeStats();
      if (output.current) {
        const perSecond = Math.round((frames * 1000) / (now - last));
        output.current.textContent = `초당 ${perSecond}장 · 물리 ${stepMs.toFixed(1)}ms`;
      }
      last = now;
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [session]);

  return (
    <p
      ref={output}
      className="pointer-events-none absolute left-3 bottom-2 rounded bg-white/80 text-[#211712] px-2 py-1 text-xs tabular-nums"
    />
  );
}
