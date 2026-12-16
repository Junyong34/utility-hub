export type ApartmentDataMode = 'collected' | 'sample' | 'unavailable';

export type ApartmentSectionStatus =
  | 'fresh'
  | 'empty'
  | 'partial'
  | 'missing'
  | 'delayed'
  /** 아직 조회하지 않음. 사용자가 펼치면 서버가 조회한다. */
  | 'deferred';

/** 사용자가 펼칠 때 조회하는 상세 구역 */
export type ApartmentSectionKey = 'sales' | 'managementFee' | 'facilities';

export type ApartmentSalesCoverageState =
  | 'complete'
  | 'partial'
  | 'failed'
  | 'unverified';

export interface ApartmentSalesCoverage {
  state: ApartmentSalesCoverageState;
  requestedMonths: string[];
  succeededMonths: string[];
  failedMonths: string[];
  lastCompleteAsOfDate: string | null;
}

export type ApartmentAreaFilter =
  | 'all'
  | 'le60'
  | 'gt60-le85'
  | 'gt85'
  | 'band-59'
  | 'band-84';

export type ApartmentSortKey = 'recent' | 'price-asc' | 'households-desc';

export interface ApartmentCoordinates {
  lat: number;
  lng: number;
  sourceLabel: string;
}

export interface ApartmentMapViewState {
  lat: number;
  lng: number;
  zoom: number;
}

export interface ApartmentSaleRecord {
  id: string;
  contractDate: string;
  exclusiveAreaM2: number;
  floor: number;
  priceWon: number;
  status: 'active' | 'cancelled';
  dealingType?: string;
  aptDong?: string;
  registrationDate?: string;
  landLeasehold?: boolean;
}

export type ApartmentAreaBand = 'le60' | 'gt60-le85' | 'gt85';

export type ApartmentQuickAreaBand = 'band-59' | 'band-84';

export interface ApartmentAreaGroupLatestSummary {
  groupKey: string;
  label: string;
  band: ApartmentAreaBand;
  minAreaM2: number;
  maxAreaM2: number;
  latestContractDate: string;
  latestDaySales: ApartmentSaleRecord[];
}

export interface ApartmentQuickBandLatestSummary {
  bandKey: ApartmentQuickAreaBand;
  latestContractDate: string;
  latestDaySales: ApartmentSaleRecord[];
}

export interface ApartmentRecentSaleSummary {
  count12m: number;
  latestContractDate: string;
  latestAreaM2: number;
  latestPriceWon: number;
}

export interface ApartmentSummary {
  id: string;
  name: string;
  phaseLabel?: string;
  districtCode: string;
  sidoName: string;
  districtName: string;
  legalDong: string;
  roadAddress: string;
  jibunAddress: string;
  approvalYear?: number;
  households?: number;
  coordinates: ApartmentCoordinates | null;
  coordinateStatus: 'verified' | 'missing';
  recentSaleSummary: ApartmentRecentSaleSummary | null;
  saleStatus: ApartmentSectionStatus;
  salesCoverageState?: ApartmentSalesCoverageState;
  salesHasCompleteBaseline?: boolean;
  salesAsOfDate?: string;
  areaGroupSummaries?: ApartmentAreaGroupLatestSummary[];
  quickBandSummaries?: ApartmentQuickBandLatestSummary[];
  managementFeeStatus: ApartmentSectionStatus;
  isSampleData: boolean;
  disambiguationNote?: string;
}

export interface ApartmentManagementFeeItem {
  label: string;
  amountWon: number | null;
  unit: string;
  note?: string;
}

export interface ApartmentFacilityItem {
  category: 'subway' | 'bus' | 'school' | 'convenience';
  name: string;
  distanceType: 'straight' | 'registered' | 'walk';
  distanceLabel: string;
  note?: string;
}

export interface ApartmentDetail {
  id: string;
  name: string;
  phaseLabel?: string;
  districtCode: string;
  sidoName: string;
  districtName: string;
  legalDong: string;
  roadAddress: string;
  jibunAddress: string;
  approvalYear?: number;
  households?: number;
  buildingsCount?: number;
  heatingType?: string;
  parkingInfo?: string;
  coordinates: ApartmentCoordinates | null;
  coordinateStatus: 'verified' | 'missing';
  disambiguationNote?: string;
  isSampleData: boolean;
  sales: {
    status: ApartmentSectionStatus;
    asOfDate: string;
    sourceLabel: string;
    coverage?: ApartmentSalesCoverage;
    exclusiveAreasM2: number[];
    records: ApartmentSaleRecord[];
    excludedCancelledCount: number;
  };
  managementFee: {
    status: ApartmentSectionStatus;
    referenceMonth: string | null;
    sourceLabel: string;
    unitLabel: string;
    items: ApartmentManagementFeeItem[];
    includedItems: string[];
    excludedItems: string[];
    monthlyEstimatePerHouseholdWon: number | null;
    canAutoConvert: boolean;
    note: string;
  };
  facilities: {
    status: ApartmentSectionStatus;
    asOfDate: string;
    sourceLabel: string;
    items: ApartmentFacilityItem[];
  };
}

export interface ApartmentSearchResponse {
  mode: ApartmentDataMode;
  regionLabel: string;
  asOfDate: string;
  sourceLabel: string;
  totalCount: number;
  complexes: ApartmentSummary[];
}

export interface ApartmentDetailResponse {
  mode: ApartmentDataMode;
  complex: ApartmentDetail;
}

/** 펼칠 때 조회한 구역. 브라우저 캐시에도 같은 모양으로 저장한다. */
export type ApartmentSectionPayload =
  | { section: 'sales'; sales: ApartmentDetail['sales'] }
  | {
      section: 'managementFee';
      managementFee: ApartmentDetail['managementFee'];
    }
  | {
      section: 'facilities';
      facilities: ApartmentDetail['facilities'];
      parkingInfo?: string;
    };

export interface ApartmentSectionResponse {
  payload: ApartmentSectionPayload;
  /** 일부 실패 없이 확인한 자료만 브라우저에 보관한다. */
  cacheable: boolean;
}

export type ApartmentSaleSummaryFields = Pick<
  ApartmentSummary,
  | 'recentSaleSummary'
  | 'saleStatus'
  | 'salesCoverageState'
  | 'salesHasCompleteBaseline'
  | 'salesAsOfDate'
  | 'areaGroupSummaries'
  | 'quickBandSummaries'
>;

export interface ApartmentDistrictSalesResponse {
  districtCode: string;
  asOfDate: string;
  salesById: Record<string, ApartmentSaleSummaryFields>;
}

export interface ApartmentExploreHistoryState {
  query: string;
  districtCode?: string;
  districtSalesLoaded?: boolean;
  selectedComplexId: string | null;
  selectedAreaGroupKey: string | null;
  selectedAreaM2: number | null;
  dong: string;
  areaFilter: ApartmentAreaFilter;
  minHouseholds: number | null;
  maxAgeYears: number | null;
  sortBy: ApartmentSortKey;
  mobileView: 'map' | 'list' | 'detail';
  listScrollTop?: number;
  focusComplexId?: string | null;
  mapView?: ApartmentMapViewState | null;
}
