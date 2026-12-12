import { resolveHousingRegion } from './housing-region.ts';

export type SubscriptionDesignation =
  | 'auto'
  | 'ordinary'
  | 'regulated'
  | 'shrinking';

export function subscriptionRegion(
  district: string,
  designation: SubscriptionDesignation
) {
  const location = resolveHousingRegion(district);
  if (!location) return null;
  // 대출 규제와 청약 구분은 다를 수 있어 공고에서 확인한 지역이 우선이다.
  const regulated =
    designation === 'auto' ? location.isRegulated : designation === 'regulated';
  const zone =
    designation === 'shrinking'
      ? 'shrinking'
      : regulated
        ? 'regulated'
        : location.isCapitalArea
          ? 'capital'
          : 'other';
  return {
    zone,
    capital: location.isCapitalArea,
    asOf: location.asOf,
  } as const;
}

export function depositRegion(address: string) {
  if (!resolveHousingRegion(address)) return null;
  const sido = address.slice(0, 2);
  if (sido === '11' || sido === '26') return 'seoulBusan';
  // 통합 전 광주광역시 5개 구는 기존 광역시 예치금 기준 유지.
  if (
    ['27', '28', '30', '31'].includes(sido) ||
    ['12210', '12240', '12270', '12300', '12330'].includes(address)
  )
    return 'metro';
  return 'other';
}
