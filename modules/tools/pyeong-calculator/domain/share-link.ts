import type { AreaUnit } from './area.ts';

export const PYEONG_CALCULATOR_PATH = '/tools/pyeong-calculator';

/** URL 공유 상태의 쿼리 키. 바꾸면 이미 공유된 링크가 깨진다. */
export const PYEONG_QUERY_KEYS = {
  unit: 'unit',
  area: 'area',
  supply: 'supply',
} as const;

/** 평단가 영역의 쿼리 키. 금액을 넣었을 때만 주소에 붙는다. */
export const PYEONG_PRICE_QUERY_KEYS = {
  priceMode: 'priceMode',
  price: 'price',
  pyeongPrice: 'pyeongPrice',
  basis: 'basis',
} as const;

/** 허브 등 다른 화면에서 같은 입력으로 평수 계산기를 여는 링크를 만든다. */
export function buildPyeongCalculatorHref(input: {
  area?: string | null;
  unit?: AreaUnit;
  supply?: string | null;
}): string {
  const params = new URLSearchParams();
  const area = input.area?.trim();
  const supply = input.supply?.trim();

  if (input.unit === 'pyeong') {
    params.set(PYEONG_QUERY_KEYS.unit, 'pyeong');
  }
  if (area) {
    params.set(PYEONG_QUERY_KEYS.area, area);
  }
  if (supply) {
    params.set(PYEONG_QUERY_KEYS.supply, supply);
  }

  const query = params.toString();
  return query ? `${PYEONG_CALCULATOR_PATH}?${query}` : PYEONG_CALCULATOR_PATH;
}
