export type {
  ApartmentCoordinates,
  ApartmentDataMode,
  ApartmentDetail,
  ApartmentDetailResponse,
  ApartmentExploreHistoryState,
  ApartmentFacilityItem,
  ApartmentManagementFeeItem,
  ApartmentRecentSaleSummary,
  ApartmentSaleRecord,
  ApartmentSearchResponse,
  ApartmentSectionStatus,
  ApartmentSummary,
} from './domain/contract.ts';
export {
  computeCoordinateBounds,
  filterActiveSales,
  formatAreaWithPyeong,
  matchesApartmentQuery,
  normalizeSearchText,
  type CoordinateBoundsResult,
  type ProjectedMarker,
} from './domain/search.ts';
export {
  normalizeCollectedComplexes,
  type CollectedApartmentRecord,
  type CollectedApartmentsDataset,
  type ExistingCollectedAddressRecord,
  type NormalizeCollectedComplexesInput,
} from './domain/normalize.ts';
export {
  attachSalesToComplexes,
  buildRecentContractMonths,
  type AttachSalesToComplexesInput,
  type AttachSalesToComplexesResult,
} from './domain/match-sales.ts';
export {
  buildRecentManagementFeeMonths,
  normalizeComplexManagementFee,
  type NormalizeComplexManagementFeeInput,
} from './domain/normalize-management-fee.ts';
