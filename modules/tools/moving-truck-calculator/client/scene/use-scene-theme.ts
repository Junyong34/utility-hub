'use client';

import { useMemo, useSyncExternalStore } from 'react';

export interface SceneTheme {
  dark: boolean;
  ink: string;
  primary: string;
  cab: string;
  chassis: string;
  wall: string;
  floor: string;
  glass: string;
  items: string[];
}

/** 선택 표시와 헷갈리지 않게 주황은 넣지 않는다. */
const ITEM_COLORS = [
  '#e3bf7c',
  '#a9b792',
  '#b5835a',
  '#9db4bd',
  '#d9a08b',
  '#8f7a5d',
  '#d8cba8',
  '#7f9a86',
];

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function isDark() {
  return document.documentElement.classList.contains('dark');
}

export function useSceneTheme(): SceneTheme {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  return useMemo(() => {
    const style = getComputedStyle(document.documentElement);
    // three.js는 투명도가 있는 CSS 색을 읽지 못하므로 불투명한 토큰만 쓴다.
    const token = (name: string, fallback: string) =>
      style.getPropertyValue(name).trim() || fallback;

    return {
      dark,
      ink: token('--ink', dark ? '#fff6e8' : '#211712'),
      primary: token('--primary', dark ? '#ff7a18' : '#ff6a00'),
      cab: token('--cream-deeper', dark ? '#4d3419' : '#f3d997'),
      chassis: token('--stone', '#8f7a5d'),
      wall: token('--beige-deep', dark ? '#725936' : '#dfc99e'),
      floor: token('--cream', dark ? '#332314' : '#fff2cd'),
      glass: dark ? '#6f8791' : '#a9c0c8',
      items: ITEM_COLORS,
    };
  }, [dark]);
}
