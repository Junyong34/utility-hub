import { listDistrictPaths } from '../../housing-region/public.ts';
import type { ApartmentDetail } from './contract.ts';
import type { CollectedApartmentRecord } from './normalize.ts';

/** 지도·목록에 필요한 단지 정보만 담는다. 거래·관리비·시설은 펼칠 때 조회한다. */
export type DirectoryComplex = Omit<
  CollectedApartmentRecord,
  'sales' | 'managementFee' | 'facilities' | 'parkingInfo' | 'isSampleData'
> & {
  /** 기본정보 조회에 성공한 날짜. null이면 다음 수집에서 다시 조회한다. */
  profileCheckedAt: string | null;
  /** 좌표 조회를 끝낸 날짜(찾지 못한 경우 포함). null이면 다시 조회한다. */
  coordinatesCheckedAt: string | null;
};

export interface DistrictDirectory {
  schemaVersion: 1;
  districtCode: string;
  regionLabel: string;
  asOfDate: string;
  sourceLabel: string;
  /** 모든 단지를 한 번 이상 조회했을 때만 true이며 화면에 공개한다. */
  complete: boolean;
  complexes: DirectoryComplex[];
}

export interface DistrictIndexEntry {
  districtCode: string;
  regionLabel: string;
  asOfDate: string;
  complexCount: number;
  locatedCount: number;
  dongs: { name: string; count: number }[];
}

export interface DistrictIndex {
  schemaVersion: 1;
  districts: DistrictIndexEntry[];
}

/** 지역을 고르지 않았을 때 보여주는 시군구(서울 강서구) */
export const DEFAULT_DISTRICT_CODE = '11500';

export const DISTRICT_CODE_PATTERN = /^\d{5}$/;

function shortSidoName(sidoName: string): string {
  return sidoName.replace(
    /(?:통합특별시|특별자치시|특별자치도|특별시|광역시|도)$/,
    ''
  );
}

/**
 * 행정구역 목록의 경로로 지역 이름을 만든다. 공급처는 `성남분당구`처럼 시와 구를 붙여 주므로
 * `경기 성남시 분당구`로 바꾼다. 목록에 없는 코드는 공급처 이름을 쓴다.
 */
export function buildRegionLabel(
  districtCode: string,
  sidoName: string,
  districtName: string
): string {
  for (const sido of listDistrictPaths()) {
    const district = sido.districts.find(item => item.code === districtCode);
    if (district) {
      return [shortSidoName(sido.name), district.city, district.name]
        .filter(Boolean)
        .join(' ');
    }
  }
  const shortSido = shortSidoName(sidoName);
  return districtName.startsWith(shortSido)
    ? districtName
    : `${shortSido} ${districtName}`;
}

export function toDirectoryComplex(
  record: CollectedApartmentRecord,
  checked: Pick<DirectoryComplex, 'profileCheckedAt' | 'coordinatesCheckedAt'>
): DirectoryComplex {
  const base: DirectoryComplex & Partial<CollectedApartmentRecord> = {
    ...record,
    ...checked,
  };
  delete base.sales;
  delete base.managementFee;
  delete base.facilities;
  delete base.parkingInfo;
  delete base.isSampleData;
  return base;
}

const DEFERRED_FEE: ApartmentDetail['managementFee'] = {
  status: 'deferred',
  referenceMonth: null,
  sourceLabel: '국토교통부 K-apt 공동주택 관리비',
  unitLabel: '아직 조회하지 않음',
  items: [],
  includedItems: [],
  excludedItems: [],
  monthlyEstimatePerHouseholdWon: null,
  canAutoConvert: false,
  note: '관리비 보기를 누르면 최근 공개 내역을 조회합니다.',
};

export function toDeferredRecord(
  complex: DirectoryComplex,
  asOfDate: string
): CollectedApartmentRecord {
  const base: Omit<
    DirectoryComplex,
    'profileCheckedAt' | 'coordinatesCheckedAt'
  > &
    Partial<DirectoryComplex> = { ...complex };
  delete base.profileCheckedAt;
  delete base.coordinatesCheckedAt;
  return {
    ...base,
    isSampleData: false,
    sales: {
      status: 'deferred',
      asOfDate,
      sourceLabel: '국토교통부 아파트 매매 실거래가',
      coverage: {
        state: 'unverified',
        requestedMonths: [],
        succeededMonths: [],
        failedMonths: [],
        lastCompleteAsOfDate: null,
      },
      exclusiveAreasM2: [],
      records: [],
      excludedCancelledCount: 0,
    },
    managementFee: DEFERRED_FEE,
    facilities: {
      status: 'deferred',
      asOfDate,
      sourceLabel: '국토교통부 K-apt 공동주택 기본정보',
      items: [],
    },
  };
}
