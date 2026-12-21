export type {
  ApartmentAreaBand,
  ApartmentAreaFilter,
  ApartmentAreaGroupLatestSummary,
  ApartmentCoordinates,
  ApartmentDataMode,
  ApartmentDetail,
  ApartmentDetailResponse,
  ApartmentDistrictSalesResponse,
  ApartmentExploreHistoryState,
  ApartmentFacilityItem,
  ApartmentManagementFeeItem,
  ApartmentMapViewState,
  ApartmentQuickAreaBand,
  ApartmentQuickBandLatestSummary,
  ApartmentRecentSaleSummary,
  ApartmentSaleRecord,
  ApartmentSalesCoverage,
  ApartmentSalesCoverageState,
  ApartmentSaleSummaryFields,
  ApartmentSearchResponse,
  ApartmentSectionKey,
  ApartmentSectionPayload,
  ApartmentSectionResponse,
  ApartmentSectionStatus,
  ApartmentSortKey,
  ApartmentSummary,
} from './domain/contract.ts';
export {
  buildApartmentAreaGroups,
  buildQuickBandSummaries,
  compareSalesDeterministic,
  formatAreaGroupLabel,
  getExclusiveAreaBand,
  matchesAreaFilter,
  type ApartmentAreaGroup,
} from './domain/area-groups.ts';
export {
  DEFAULT_EXPLORE_FILTER_STATE,
  MAX_TEN_MILLION_UNITS,
  TEN_MILLION_WON,
  filterAndSortApartments,
  formatPriceRangeChipLabel,
  formatTenMillionAmountKorean,
  hasCompleteSalesBaseline,
  parseTenMillionSingleValue,
  requiresSalesData,
  selectDetailSaleForEntry,
  selectRepresentativeSaleForComplex,
  validateTenMillionPriceDraft,
  wonToTenMillionInput,
  type DetailSaleEntryMatchResult,
  type ExploreFilterState,
  type FilterAndSortApartmentsResult,
  type FilteredApartmentItem,
  type TenMillionRangeValidationResult,
  type TenMillionSingleParseResult,
} from './domain/explore-filters.ts';
export {
  buildPriceSummary,
  computePricePerPyeongManWon,
  formatCompactKoreanWon,
  formatShortContractDate,
  isDirectDeal,
  splitFacilityChips,
  type ApartmentPriceSummary,
  type PriceDisplayMode,
} from './domain/price-summary.ts';
export {
  calculateBudgetLoanWon,
  parseApartmentBudget,
  solveApartmentBudget,
  type ApartmentBudget,
  type ApartmentBudgetResult,
} from './domain/budget.ts';
export {
  DEFAULT_QUICK_CALC_CONDITIONS,
  buildApartmentReportHandoffPayload,
  computeApartmentQuickCalculation,
  findSidoForDistrict,
  resolveDirectInputRegionCode,
  type ApartmentQuickCalcConditions,
  type ApartmentQuickCalculationResult,
  type ApartmentReportHandoffInput,
  type BuildApartmentReportHandoffInput,
  type ComputeApartmentQuickCalculationInput,
  type ExploreReliefType,
} from './domain/quick-calculation.ts';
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
  sanitizePublicLabel,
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
export {
  mergeDistrictSales,
  mergeSectionPayload,
} from './domain/deferred-sections.ts';
export {
  DEFAULT_DISTRICT_CODE,
  DISTRICT_CODE_PATTERN,
  type DistrictIndexEntry,
} from './domain/district-directory.ts';
export {
  APARTMENT_LIST_PAGE_SIZE,
  paginateApartmentList,
  resolveVisibleCountForItem,
  type ApartmentListPage,
} from './domain/list-pagination.ts';
