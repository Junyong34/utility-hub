import { SQUARE_METERS_PER_PYEONG } from './area.ts';

/** 평단가를 나누는 기준 면적 */
export type PriceBasis = 'supply' | 'exclusive';

export const PRICE_BASES = [
  'supply',
  'exclusive',
] as const satisfies readonly PriceBasis[];

/** 구하려는 값: unit = 매매가 → 평단가, total = 평단가 → 매매가 */
export type PriceMode = 'unit' | 'total';

export const PRICE_MODES = [
  'unit',
  'total',
] as const satisfies readonly PriceMode[];

/**
 * 금액 입력 상한(1,000억원). 면적 상한(MAX_AREA_INPUT)과 곱해도
 * 원 단위 정수가 정확히 표현되는 범위다.
 */
export const MAX_WON_INPUT = 100_000_000_000;

const MAX_WON_DIGITS = String(MAX_WON_INPUT).length;

export interface UnitPrice {
  /** 평당 가격 (원 단위 반올림) */
  perPyeong: number;
  /** ㎡당 가격 (원 단위 반올림) */
  perSquareMeter: number;
}

/** 금액 입력칸과 URL에 남길 원 단위 숫자만 남긴다. 소수점 아래는 버린다. */
export function sanitizeWonText(raw: string): string {
  return raw
    .split('.')[0]
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, MAX_WON_DIGITS);
}

/** 원 단위 금액 문자열을 숫자로 바꾼다. 비었거나 0이거나 상한을 넘으면 null. */
export function parseWonInput(raw: string): number | null {
  const value = Number(sanitizeWonText(raw));
  return value > 0 && value <= MAX_WON_INPUT ? value : null;
}

/**
 * 매매가 → 평당·㎡당 가격.
 * 면적은 반올림하지 않은 ㎡ 값을 받고, 마지막 금액만 원 단위로 반올림한다.
 */
export function calculateUnitPrice(
  totalPrice: number | null,
  squareMeters: number | null
): UnitPrice | null {
  if (!totalPrice || !squareMeters) {
    return null;
  }

  return {
    perPyeong: Math.round(
      (totalPrice * SQUARE_METERS_PER_PYEONG) / squareMeters
    ),
    perSquareMeter: Math.round(totalPrice / squareMeters),
  };
}

/** 평당 가격 → 매매가. 반올림 규칙은 calculateUnitPrice와 같다. */
export function calculateTotalPrice(
  pricePerPyeong: number | null,
  squareMeters: number | null
): number | null {
  if (!pricePerPyeong || !squareMeters) {
    return null;
  }

  return Math.round((pricePerPyeong * squareMeters) / SQUARE_METERS_PER_PYEONG);
}
