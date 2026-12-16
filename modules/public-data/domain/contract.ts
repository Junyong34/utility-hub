export type PublicDataErrorReason =
  | 'auth'
  | 'quota'
  | 'timeout'
  | 'upstream'
  | 'invalid-response'
  | 'missing-config';

export type PublicDataResult<T> =
  | {
      ok: true;
      data: T;
      fetchedAt: string;
      requestCount: number;
    }
  | {
      ok: false;
      reason: PublicDataErrorReason;
      statusCode?: number;
      requestCount: number;
    };

export interface ComplexListQuery {
  sigunguCode: string;
  numOfRows?: number;
}

export interface ComplexCodeQuery {
  kaptCode: string;
}

export interface PublicComplexListItem {
  kaptCode: string;
  kaptName: string;
  bjdCode: string;
  sidoName: string;
  sigunguName: string;
  legalDongName: string;
  riName: string | null;
}

export interface PublicComplexProfile {
  kaptCode: string;
  kaptName: string;
  bjdCode: string | null;
  jibunAddress: string | null;
  roadAddress: string | null;
  approvalDate: string | null;
  approvalYear: number | null;
  buildingsCount: number | null;
  households: number | null;
  heatingType: string | null;
  saleType: string | null;
  hallType: string | null;
  areaBuckets: {
    upTo60: number | null;
    upTo85: number | null;
    upTo135: number | null;
    over135: number | null;
  };
}

export interface PublicComplexFacilities {
  kaptCode: string;
  parkingGround: number | null;
  parkingUnderground: number | null;
  busWalkTime: string | null;
  subwayLine: string | null;
  subwayStation: string | null;
  subwayWalkTime: string | null;
  convenientFacility: string | null;
  educationFacility: string | null;
  welfareFacility: string | null;
}

export type PublicDataServiceId =
  | 'D1'
  | 'D2-profile'
  | 'D2-facilities'
  | 'D3'
  | 'D4'
  | 'D5'
  | 'D6'
  | 'J1'
  | 'J2';

export interface ManagementFeeQuery {
  kaptCode: string;
  billingMonth: string;
}

export interface PublicCommonChargeItem {
  itemKey: string;
  label: string;
  amountWon: number;
}

export interface PublicCommonCharges {
  kaptCode: string;
  billingMonth: string;
  items: PublicCommonChargeItem[];
  totalWon: number;
  missingItemLabels: string[];
}

export interface PublicUsageChargeItem {
  itemKey: string;
  label: string;
  commonWon: number;
  privateWon: number;
  totalWon: number;
}

export interface PublicUsageCharges {
  kaptCode: string;
  billingMonth: string;
  items: PublicUsageChargeItem[];
  totalWon: number;
  missingItemLabels: string[];
}

export interface PublicRepairReserveCharge {
  kaptCode: string;
  billingMonth: string;
  monthlyLevyWon: number;
}

export interface ApartmentSalesQuery {
  districtCode: string;
  contractMonth: string;
  numOfRows?: number;
}

export interface PublicApartmentSaleItem {
  sourceRecordKey: string;
  aptSeq: string | null;
  districtCode: string;
  legalDongCode: string | null;
  legalDongName: string;
  aptName: string;
  jibun: string | null;
  bonbun: string | null;
  bubun: string | null;
  roadName: string | null;
  roadBuildingNumber: string | null;
  buildYear: number | null;
  contractDate: string;
  exclusiveAreaM2: number;
  floor: number;
  priceWon: number;
  status: 'active' | 'cancelled';
  cancelDate: string | null;
  dealingType: string | null;
  aptDong?: string | null;
  registrationDate?: string | null;
  landLeasehold?: boolean | null;
}

export interface PublicDataCatalogEntry {
  id: PublicDataServiceId;
  functionName:
    | 'listComplexes'
    | 'getComplexProfile'
    | 'getComplexFacilities'
    | 'listApartmentSales'
    | 'getCommonCharges'
    | 'getUsageCharges'
    | 'getRepairReserveCharge'
    | 'findAddresses'
    | 'getBuildingCoordinates';
  provider: 'data-go-kr' | 'juso';
  version: string;
  specUrl: string;
  authEnvKey: 'DATA_GO_KR_SERVICE_KEY' | 'JUSO_SEARCH_KEY' | 'JUSO_COORD_KEY';
  quotaGroup:
    | 'apt-list'
    | 'apt-basis-info'
    | 'apt-trade-dev'
    | 'apt-common-cost'
    | 'apt-usage-cost'
    | 'apt-repair-reserve'
    | 'juso-search'
    | 'juso-coord';
}
