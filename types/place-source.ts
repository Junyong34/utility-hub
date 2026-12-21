/** 블로그 글과 혜택 데이터가 함께 쓰는 지역·검증 타입 */

/** 수도권 지역 슬러그 */
export type RegionSlug =
  | 'seoul'
  | 'gyeonggi-south'
  | 'gyeonggi-north'
  | 'incheon';

/** 연령대 구분 */
export type AgeBand =
  | '0-12m' // 0~12개월
  | '1-3y' // 1~3세
  | '3-6y' // 3~6세
  | '6-10y' // 6~10세
  | 'all'; // 전 연령

/** 실내/외 구분 */
export type IndoorOutdoor = 'indoor' | 'outdoor' | 'both';

/** 검증 상태. 공식·준공식 소스로 확인한 항목만 발행한다. */
export type VerificationStatus =
  | 'official_verified'
  | 'semi_verified'
  | 'needs_refresh'
  | 'discovery_only';

/** 발행 가능 상태 집합 */
export const PUBLISHABLE_STATUSES: VerificationStatus[] = [
  'official_verified',
  'semi_verified',
];
