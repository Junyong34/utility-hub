export interface StreetViewPoint {
  lat: number;
  lng: number;
}

// 좌표 순서가 뒤바뀌거나 자릿수가 빠진 값을 걸러 내는 대한민국 범위.
const KOREA = { minLat: 33, maxLat: 39, minLng: 124, maxLng: 132 } as const;

/** 마크다운 속성에 적은 `위도,경도`를 읽는다. 잘못된 값은 null이다. */
export function parseStreetViewPoint(
  value: string | undefined
): StreetViewPoint | null {
  const match = /^\s*(\d+\.\d+)\s*,\s*(\d+\.\d+)\s*$/.exec(value ?? '');
  if (!match) return null;

  const lat = Number(match[1]);
  const lng = Number(match[2]);
  const inKorea =
    lat >= KOREA.minLat &&
    lat <= KOREA.maxLat &&
    lng >= KOREA.minLng &&
    lng <= KOREA.maxLng;

  return inKorea ? { lat, lng } : null;
}

/** 방위각을 -180~180 사이 숫자로 읽는다. 잘못된 값은 북쪽(0)이다. */
export function parsePan(value: string | undefined): number {
  const pan = Number(value ?? 0);
  return Number.isFinite(pan) && Math.abs(pan) <= 180 ? pan : 0;
}

/** 거리뷰 촬영일(`2026-06-14 10:21:33.0` 형식)을 `2026년 6월`로 줄인다. */
export function formatPhotoMonth(photodate: string | undefined): string | null {
  const match = /^(\d{4})-(\d{2})/.exec(photodate ?? '');
  if (!match) return null;
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? `${match[1]}년 ${month}월` : null;
}

export function naverMapSearchUrl(query: string): string {
  return `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
}
