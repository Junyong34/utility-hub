import { SIDO_RECORDS } from './administrative-districts.ts';
import type { HousingRegion, SidoOption } from './contract.ts';
import {
  findDefenseFundZoneException,
  findDefenseFundZoneSplit,
} from './defense-fund-zones.ts';
import {
  ADJUSTMENT_TARGET_AREAS,
  SPECULATIVE_OVERHEATED_AREAS,
} from './regulated-areas.ts';

/** 행정구역·규제지역·방공제 구역을 원문과 마지막으로 함께 대조한 날짜 */
const VERIFIED_ON = '2026-12-11';

/** 시·군·구 코드에 해당하는 전체 행정구역 이름. */
export function getHousingRegionLabel(code: string): string | null {
  for (const sido of SIDO_RECORDS) {
    const district = sido.districts.find(
      ([districtCode]) => districtCode === code
    );
    if (district) {
      const [, districtName, city] = district;
      return city
        ? `${sido.name} ${city} ${districtName}`
        : `${sido.name} ${districtName}`;
    }
  }
  return null;
}

/**
 * 시·군·구 code로 대출·취득세·방공제 판정을 각각 돌려준다.
 * 목록에 없는 code(폐지된 코드, 시·도 코드, 일반구가 있는 시의 코드 포함)는
 * 비규제로 추정하지 않고 null을 돌려준다.
 */
export function resolveHousingRegion(code: string): HousingRegion | null {
  const sido = SIDO_RECORDS.find(({ districts }) =>
    districts.some(([districtCode]) => districtCode === code)
  );

  if (!sido) {
    return null;
  }

  const isDesignatedIn = (areas: ReadonlySet<string>) =>
    areas.has(code) || areas.has(sido.code);
  const isAdjustmentTarget = isDesignatedIn(ADJUSTMENT_TARGET_AREAS);

  return {
    isCapitalArea: sido.isCapitalArea,
    isRegulated:
      isDesignatedIn(SPECULATIVE_OVERHEATED_AREAS) || isAdjustmentTarget,
    isTaxAdjusted: isAdjustmentTarget,
    defenseFundZone:
      findDefenseFundZoneException(code) ?? sido.defaultDefenseFundZone,
    asOf: VERIFIED_ON,
  };
}

/** 시·도와 그 아래 시·군·구 선택지. 수도권을 먼저 놓는다. */
export function listRegionOptions(): SidoOption[] {
  return SIDO_RECORDS.map(({ code, name, districts }) => ({
    code,
    name,
    districts: districts.map(([districtCode, districtName, city]) => ({
      code: districtCode,
      name: city ? `${city} ${districtName}` : districtName,
      defenseFundZoneSplit: findDefenseFundZoneSplit(districtCode),
    })),
  }));
}

/** 일반구와 상위 도시를 구분한다. 지역 조회는 항상 5자리 코드로 한다. */
export function listDistrictPaths() {
  return SIDO_RECORDS.map(({ code, name, districts }) => ({
    code,
    name,
    districts: districts.map(([code, name, city]) => ({ code, name, city })),
  }));
}
