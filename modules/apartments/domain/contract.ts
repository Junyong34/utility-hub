export type ApartmentDataMode = 'collected' | 'sample' | 'unavailable';

export type ApartmentSectionStatus =
  | 'fresh'
  | 'empty'
  | 'partial'
  | 'missing'
  | 'delayed';

export interface ApartmentCoordinates {
  lat: number;
  lng: number;
  sourceLabel: string;
}

export interface ApartmentSaleRecord {
  id: string;
  contractDate: string;
  exclusiveAreaM2: number;
  floor: number;
  priceWon: number;
  status: 'active' | 'cancelled';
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
  asOfDate: string;
  sourceLabel: string;
  totalCount: number;
  complexes: ApartmentSummary[];
}

export interface ApartmentDetailResponse {
  mode: ApartmentDataMode;
  complex: ApartmentDetail;
}

export interface ApartmentExploreHistoryState {
  query: string;
  selectedComplexId: string | null;
  selectedAreaM2: number | null;
  customPriceWon: number;
  priceSourceLabel: string;
  priceModified: boolean;
  mobileView: 'map' | 'list' | 'detail';
}
