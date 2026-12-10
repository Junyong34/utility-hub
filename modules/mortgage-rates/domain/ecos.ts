import type { MarketObservation } from './contract.ts';

/** 한국은행 ECOS `StatisticSearch` 응답 행 중 쓰는 값 */
export interface EcosRow {
  /** 일별 자료의 기준일 `YYYYMMDD` */
  TIME: string;
  DATA_VALUE: string | null;
}

/** 시장금리(일별) 통계표 */
export const ECOS_MARKET_RATE_TABLE = '817Y002';

/**
 * 수집하는 지표와 화면 순서. 이름은 ECOS 항목 이름 그대로 쓰고 금융채로 부르지 않는다.
 * 이름은 `market-series.json`의 키이기도 하다.
 */
export const ECOS_MARKET_INDICATORS = [
  { itemCode: '010502000', name: 'CD(91일)' },
  { itemCode: '010260000', name: '산금채(1년)' },
  { itemCode: '010200000', name: '국고채(3년)' },
  { itemCode: '010200001', name: '국고채(5년)' },
] as const;

export type EcosMarketIndicatorName =
  (typeof ECOS_MARKET_INDICATORS)[number]['name'];

/** `market-series.json`의 형태. 아직 수집하지 않은 지표는 없거나 빈 배열이다. */
export type CollectedMarketSeries = Partial<
  Record<EcosMarketIndicatorName, MarketObservation[]>
>;

export function normalizeEcosObservations(
  rows: readonly EcosRow[]
): MarketObservation[] {
  return rows.map(({ TIME, DATA_VALUE }) => {
    const value = DATA_VALUE?.trim() ? Number(DATA_VALUE) : null;

    if (!/^\d{8}$/.test(TIME) || Number.isNaN(value)) {
      throw new Error(`ECOS 관측값 형식이 다릅니다: ${TIME} ${DATA_VALUE}`);
    }

    return {
      date: `${TIME.slice(0, 4)}-${TIME.slice(4, 6)}-${TIME.slice(6, 8)}`,
      value,
    };
  });
}
