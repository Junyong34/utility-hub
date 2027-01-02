'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { Pause, Play } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';

// WebGPU 엔진은 첫 화면에 필요하지 않으므로 조건에 맞는 기기에서만 따로 받는다.
const HomeHeroBackdropShader = dynamic(
  () =>
    import('./HomeHeroBackdropShader.tsx').then(
      module => module.HomeHeroBackdropShader,
      // 장식 파일을 못 받았다고 홈 전체가 오류 화면이 되지 않게 정지 이미지로 남긴다.
      () => () => null
    ),
  { ssr: false }
);

/** 배터리와 데이터를 아끼려고 마우스를 쓰는 넓은 화면에서만 움직인다. */
const LIVE_BACKDROP_QUERY =
  '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function subscribeLiveBackdrop(callback: () => void) {
  const media = window.matchMedia(LIVE_BACKDROP_QUERY);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function supportsLiveBackdrop() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  return (
    'gpu' in navigator &&
    !connection?.saveData &&
    window.matchMedia(LIVE_BACKDROP_QUERY).matches
  );
}

/** 페이지 로드가 끝나고 브라우저가 한가해진 뒤에 true가 된다. */
function useIdleAfterLoad(isEnabled: boolean) {
  const [isIdle, setIsIdle] = useState(false);

  useEffect(() => {
    if (!isEnabled) return;

    // Safari에는 requestIdleCallback이 없는 버전이 있다.
    const hasIdleCallback = 'requestIdleCallback' in window;
    let handle: number | undefined;
    const waitForIdle = () => {
      const markIdle = () => setIsIdle(true);
      handle = hasIdleCallback
        ? window.requestIdleCallback(markIdle, { timeout: 3000 })
        : Number(setTimeout(markIdle, 500));
    };

    if (document.readyState === 'complete') {
      waitForIdle();
    } else {
      window.addEventListener('load', waitForIdle, { once: true });
    }

    return () => {
      window.removeEventListener('load', waitForIdle);
      if (handle === undefined) return;
      if (hasIdleCallback) window.cancelIdleCallback(handle);
      else clearTimeout(handle);
    };
  }, [isEnabled]);

  return isIdle;
}

/**
 * 홈 히어로의 새벽빛 배경. 같은 장면의 정지 이미지를 먼저 깔고, 가능한 기기에서만 셰이더로 바꾼다.
 */
export function HomeHeroBackdrop() {
  const canPlay = useSyncExternalStore(
    subscribeLiveBackdrop,
    supportsLiveBackdrop,
    () => false
  );
  const isIdle = useIdleAfterLoad(canPlay);
  const [isPaused, setIsPaused] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isUnavailable, setIsUnavailable] = useState(false);

  const canShowShader = canPlay && isIdle && !isUnavailable;
  const isPlaying = canShowShader && !isPaused;

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="home-hero-backdrop"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[url(/images/home/hero-dawn.webp)] bg-cover bg-center [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_55%,transparent)] md:[mask-image:linear-gradient(to_bottom,black_55%,transparent)] dark:hidden"
      >
        {isPlaying ? (
          <div
            className={cn(
              'size-full transition-opacity duration-1000',
              isReady ? 'opacity-100' : 'opacity-0'
            )}
          >
            <HomeHeroBackdropShader
              onReady={() => setIsReady(true)}
              onUnavailable={() => setIsUnavailable(true)}
            />
          </div>
        ) : null}
        {/* 글자가 놓이는 가운데 폭은 크림색으로 덮어 대비를 지키고, 바깥쪽만 진하게 남긴다. */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,transparent,var(--cream-soft)_calc(50%-32rem),var(--cream-soft)_calc(50%+32rem),transparent)] opacity-65" />
      </div>

      {canShowShader && (isReady || isPaused) ? (
        <button
          type="button"
          aria-label={isPaused ? '배경 움직임 재생' : '배경 움직임 멈추기'}
          onClick={() => {
            setIsReady(false);
            setIsPaused(!isPaused);
          }}
          className="absolute right-4 bottom-4 z-10 inline-flex size-8 items-center justify-center rounded-full border border-hairline bg-canvas/85 text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 dark:hidden"
        >
          {isPaused ? (
            <Play aria-hidden="true" className="size-3.5" />
          ) : (
            <Pause aria-hidden="true" className="size-3.5" />
          )}
        </button>
      ) : null}
    </>
  );
}
