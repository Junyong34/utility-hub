import { useEffect, useState } from 'react';

const SETTLE_MS = 700;

/** 값을 빠르게 바꾸는 동안은 읽지 않고, 멈춘 뒤의 문장만 `role="status"`에 넘긴다. */
export function useSettledText(text: string): string {
  const [settled, setSettled] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(text), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [text]);

  return settled;
}
