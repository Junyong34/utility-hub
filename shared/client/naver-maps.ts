import { readPublicEnv } from '@/config/env/public';

const SDK_ORIGIN = 'https://oapi.map.naver.com/openapi/v3';
const LOAD_TIMEOUT_MS = 10000;

let mapsLoading: Promise<void> | undefined;
let panoramaLoading: Promise<void> | undefined;
let unauthorized = false;
const failureListeners = new Set<() => void>();

function appendScript(
  src: string,
  isReady: () => boolean,
  onStart?: (fail: () => void) => void
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error('Naver Maps script unavailable'));
    };
    const timer = window.setTimeout(fail, LOAD_TIMEOUT_MS);
    onStart?.(fail);
    script.onload = () => {
      window.clearTimeout(timer);
      if (isReady()) resolve();
      else fail();
    };
    script.onerror = fail;
    script.src = src;
    document.head.append(script);
  });
}

/** 인증 실패 뒤에는 SDK가 `naver.maps`를 비우므로 호출 전에 확인한다. */
export function isNaverMapsUnauthorized(): boolean {
  return unauthorized;
}

/** 인증 실패를 이미 그려진 지도에도 알린다. */
export function subscribeNaverMapsFailure(listener: () => void): () => void {
  failureListeners.add(listener);
  return () => {
    failureListeners.delete(listener);
  };
}

export function loadNaverMaps(): Promise<void> {
  const key = readPublicEnv().naverMapClientId;
  if (!key || unauthorized) {
    return Promise.reject(new Error('Naver Maps unavailable'));
  }
  if (!mapsLoading) {
    mapsLoading = appendScript(
      `${SDK_ORIGIN}/maps.js?ncpKeyId=${encodeURIComponent(key)}`,
      () => typeof naver !== 'undefined' && Boolean(naver.maps?.Map),
      fail => {
        Object.assign(window, {
          navermap_authFailure: () => {
            unauthorized = true;
            fail();
            failureListeners.forEach(notify => notify());
          },
        });
      }
    ).catch(() => {
      mapsLoading = undefined;
      throw new Error('Naver Maps unavailable');
    });
  }
  return mapsLoading;
}

/** 거리뷰 서브 모듈. 지도 SDK를 먼저 불러와야 한다. */
export async function loadNaverPanorama(): Promise<void> {
  await loadNaverMaps();
  if (!panoramaLoading) {
    panoramaLoading = appendScript(`${SDK_ORIGIN}/maps-panorama.js`, () =>
      Boolean(naver.maps?.Panorama)
    ).catch(() => {
      panoramaLoading = undefined;
      throw new Error('Naver Panorama unavailable');
    });
  }
  return panoramaLoading;
}
