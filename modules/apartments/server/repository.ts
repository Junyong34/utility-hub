import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { allowsApartmentSampleData } from '../../../config/runtime/verification.server.ts';
import {
  buildApartmentAreaGroups,
  buildQuickBandSummaries,
} from '../domain/area-groups.ts';
import type {
  ApartmentDataMode,
  ApartmentDetail,
  ApartmentDetailResponse,
  ApartmentSearchResponse,
  ApartmentSummary,
} from '../domain/contract.ts';
import {
  type CollectedApartmentsDataset,
  sanitizePublicLabel,
} from '../domain/normalize.ts';
import {
  DEFAULT_DISTRICT_CODE,
  toDeferredRecord,
} from '../domain/district-directory.ts';
import { filterActiveSales, matchesApartmentQuery } from '../domain/search.ts';
import {
  listApartmentDistricts,
  readDistrictDirectory,
} from './district-store.ts';
import {
  SAMPLE_APARTMENT_AS_OF_DATE,
  SAMPLE_APARTMENT_DETAILS,
  SAMPLE_APARTMENT_SOURCE_LABEL,
} from './sample-dataset.ts';

export const DEFAULT_COLLECTED_DATASET_PATH = path.join(
  process.cwd(),
  'data/apartments/magok-complexes.json'
);

export interface RepositoryOptions {
  allowSampleData?: boolean;
  preferSampleData?: boolean;
  forceUnavailable?: boolean;
  /** 거래·관리비까지 담은 수집 파일. 지정하면 시군구 목록 대신 읽는다. */
  datasetPath?: string;
  districtCode?: string;
  districtDataDir?: string;
}

export interface SearchApartmentsInput extends RepositoryOptions {
  query?: string;
}

export interface ApartmentPilotSummary {
  mode: ApartmentDataMode;
  regionLabel: string;
  previewRegionLabel: string;
  asOfDate: string;
  totalCount: number;
  mapComplexes: Pick<
    ApartmentSummary,
    | 'id'
    | 'name'
    | 'districtCode'
    | 'legalDong'
    | 'households'
    | 'roadAddress'
    | 'coordinates'
  >[];
  featuredComplexes: Array<{
    id: string;
    name: string;
    districtCode: string;
    legalDong: string;
    roadAddress: string;
    households?: number;
  }>;
}

interface LoadedDataset {
  mode: ApartmentDataMode;
  regionLabel: string;
  asOfDate: string;
  sourceLabel: string;
  details: readonly ApartmentDetail[];
}

export function normalizeDetail(detail: ApartmentDetail): ApartmentDetail {
  const { activeRecords, excludedCancelledCount } = filterActiveSales(
    detail.sales.records
  );
  const coverage = detail.sales.coverage ?? {
    state: 'unverified' as const,
    requestedMonths: [],
    succeededMonths: [],
    failedMonths: [],
    lastCompleteAsOfDate: null,
  };

  return {
    ...detail,
    coordinates: detail.coordinates
      ? {
          ...detail.coordinates,
          sourceLabel: sanitizePublicLabel(detail.coordinates.sourceLabel),
        }
      : null,
    sales: {
      ...detail.sales,
      sourceLabel: sanitizePublicLabel(detail.sales.sourceLabel),
      coverage,
      records: activeRecords,
      excludedCancelledCount:
        detail.sales.excludedCancelledCount > 0
          ? detail.sales.excludedCancelledCount
          : excludedCancelledCount,
    },
    managementFee: {
      ...detail.managementFee,
      sourceLabel: sanitizePublicLabel(detail.managementFee.sourceLabel),
      unitLabel: sanitizePublicLabel(detail.managementFee.unitLabel),
      note: sanitizePublicLabel(detail.managementFee.note),
      items: detail.managementFee.items.map(item => ({
        ...item,
        label: sanitizePublicLabel(item.label),
      })),
      excludedItems:
        detail.managementFee.excludedItems.map(sanitizePublicLabel),
    },
    facilities: {
      ...detail.facilities,
      sourceLabel: sanitizePublicLabel(detail.facilities.sourceLabel),
    },
  };
}

export function toSummary(detail: ApartmentDetail): ApartmentSummary {
  const activeRecords = detail.sales.records;
  const latest = activeRecords[0] ?? null;
  const groups = buildApartmentAreaGroups(activeRecords);
  const quickBands = buildQuickBandSummaries(activeRecords);
  const coverageState = detail.sales.coverage?.state ?? 'unverified';
  const hasCompleteBaseline =
    coverageState === 'complete' ||
    detail.sales.coverage?.lastCompleteAsOfDate !== null ||
    (coverageState === 'unverified' &&
      (detail.sales.status === 'fresh' ||
        detail.sales.status === 'delayed' ||
        activeRecords.length > 0));

  return {
    id: detail.id,
    name: detail.name,
    ...(detail.phaseLabel ? { phaseLabel: detail.phaseLabel } : {}),
    districtCode: detail.districtCode,
    sidoName: detail.sidoName,
    districtName: detail.districtName,
    legalDong: detail.legalDong,
    roadAddress: detail.roadAddress,
    jibunAddress: detail.jibunAddress,
    ...(detail.approvalYear !== undefined
      ? { approvalYear: detail.approvalYear }
      : {}),
    ...(detail.households !== undefined
      ? { households: detail.households }
      : {}),
    coordinates: detail.coordinates,
    coordinateStatus: detail.coordinateStatus,
    recentSaleSummary: latest
      ? {
          count12m: activeRecords.length,
          latestContractDate: latest.contractDate,
          latestAreaM2: latest.exclusiveAreaM2,
          latestPriceWon: latest.priceWon,
        }
      : null,
    saleStatus: detail.sales.status,
    salesCoverageState: coverageState,
    salesHasCompleteBaseline: hasCompleteBaseline,
    salesAsOfDate: detail.sales.asOfDate,
    areaGroupSummaries: groups.map(group => ({
      groupKey: group.groupKey,
      label: group.label,
      band: group.band,
      minAreaM2: group.minAreaM2,
      maxAreaM2: group.maxAreaM2,
      latestContractDate: group.latestContractDate,
      latestDaySales: group.latestDaySales,
    })),
    quickBandSummaries: quickBands,
    managementFeeStatus: detail.managementFee.status,
    isSampleData: detail.isSampleData,
    ...(detail.disambiguationNote
      ? { disambiguationNote: detail.disambiguationNote }
      : {}),
  };
}

function readCollectedDataset(
  datasetPath: string
): CollectedApartmentsDataset | null {
  if (!existsSync(datasetPath)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      readFileSync(datasetPath, 'utf8')
    ) as Partial<CollectedApartmentsDataset>;

    if (
      parsed.schemaVersion !== 1 ||
      typeof parsed.asOfDate !== 'string' ||
      typeof parsed.sourceLabel !== 'string' ||
      !Array.isArray(parsed.complexes)
    ) {
      return null;
    }

    return parsed as CollectedApartmentsDataset;
  } catch {
    return null;
  }
}

function loadDataset({
  allowSampleData = allowsApartmentSampleData(),
  preferSampleData = false,
  forceUnavailable = false,
  datasetPath = DEFAULT_COLLECTED_DATASET_PATH,
}: RepositoryOptions = {}): LoadedDataset {
  if (forceUnavailable && allowSampleData) {
    return {
      mode: 'unavailable',
      regionLabel: '단지 자료 준비 중',
      asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
      sourceLabel: '단지 자료 준비 중',
      details: [],
    };
  }

  if (preferSampleData && allowSampleData) {
    return {
      mode: 'sample',
      regionLabel: '예시 지역',
      asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
      sourceLabel: sanitizePublicLabel(SAMPLE_APARTMENT_SOURCE_LABEL),
      details: SAMPLE_APARTMENT_DETAILS.map(normalizeDetail),
    };
  }

  const collected = readCollectedDataset(datasetPath);
  if (collected && collected.complexes.length > 0) {
    return {
      mode: 'collected',
      regionLabel: collected.regionLabel,
      asOfDate: collected.asOfDate,
      sourceLabel: sanitizePublicLabel(collected.sourceLabel),
      details: collected.complexes.map(normalizeDetail),
    };
  }

  if (allowSampleData) {
    return {
      mode: 'sample',
      regionLabel: '예시 지역',
      asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
      sourceLabel: sanitizePublicLabel(SAMPLE_APARTMENT_SOURCE_LABEL),
      details: SAMPLE_APARTMENT_DETAILS.map(normalizeDetail),
    };
  }

  return {
    mode: 'unavailable',
    regionLabel: '단지 자료 준비 중',
    asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
    sourceLabel: '단지 자료 준비 중',
    details: [],
  };
}

/** 탐색 화면은 선택한 시군구의 목록만 읽고, 거래·관리비·시설은 조회 전 상태로 둔다. */
function loadExploreDataset(options: RepositoryOptions): LoadedDataset {
  const allowSampleData =
    options.allowSampleData ?? allowsApartmentSampleData();
  if (
    options.datasetPath !== undefined ||
    (options.preferSampleData && allowSampleData)
  ) {
    return loadDataset(options);
  }

  const directory = readDistrictDirectory(
    options.districtCode ?? DEFAULT_DISTRICT_CODE,
    options.districtDataDir
  );
  if (!directory?.complete) {
    return {
      mode: 'unavailable',
      regionLabel: '단지 자료 준비 중',
      asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
      sourceLabel: '단지 자료 준비 중',
      details: [],
    };
  }
  return {
    mode: 'collected',
    regionLabel: directory.regionLabel,
    asOfDate: directory.asOfDate,
    sourceLabel: directory.sourceLabel,
    details: directory.complexes.map(complex =>
      normalizeDetail(toDeferredRecord(complex, directory.asOfDate))
    ),
  };
}

export async function searchApartments({
  query = '',
  ...options
}: SearchApartmentsInput = {}): Promise<ApartmentSearchResponse> {
  const { districtCode } = options;
  const dataset = loadExploreDataset(options);

  const filtered = dataset.details
    .filter(detail => {
      // 시군구 파일은 이미 한 지역만 담고 있다.
      if (
        dataset.mode !== 'collected' &&
        districtCode &&
        detail.districtCode !== districtCode
      ) {
        return false;
      }
      return matchesApartmentQuery(detail, query);
    })
    .map(toSummary);

  return {
    mode: dataset.mode,
    regionLabel: dataset.regionLabel,
    asOfDate: dataset.asOfDate,
    sourceLabel: dataset.sourceLabel,
    totalCount: filtered.length,
    complexes: filtered,
  };
}

export async function getApartmentDetail(
  complexId: string,
  options: RepositoryOptions = {}
): Promise<ApartmentDetailResponse | null> {
  const trimmedId = complexId.trim();
  if (!trimmedId) {
    return null;
  }

  const dataset = loadExploreDataset(options);
  const found = dataset.details.find(detail => detail.id === trimmedId);
  if (!found) {
    return null;
  }

  return {
    mode: dataset.mode,
    complex: found,
  };
}

export async function getApartmentPilotSummary(
  options: RepositoryOptions = {}
): Promise<ApartmentPilotSummary> {
  const dataset = loadDataset(options);
  const byHouseholds = [...dataset.details].sort(
    (left, right) => (right.households ?? 0) - (left.households ?? 0)
  );
  const magokTop = byHouseholds
    .filter(complex => complex.legalDong === '마곡동')
    .slice(0, 2);
  const selectedIds = new Set(magokTop.map(complex => complex.id));
  const featured = [
    ...magokTop,
    ...byHouseholds.filter(complex => !selectedIds.has(complex.id)),
  ].slice(0, 3);

  // 지도와 주요 단지는 마곡 자료로 보여주되, 지원 범위는 수집한 전체 지역으로 알린다.
  const districts =
    dataset.mode === 'collected' && options.datasetPath === undefined
      ? listApartmentDistricts(options.districtDataDir)
      : [];
  const sidoNames = new Set(
    districts.map(item => item.regionLabel.split(' ')[0])
  );
  const coverage = districts.length
    ? {
        regionLabel: `${[...sidoNames].join('·')} ${districts.length}개 시·군·구`,
        asOfDate: districts.map(item => item.asOfDate).sort()[0],
        totalCount: districts.reduce((sum, item) => sum + item.complexCount, 0),
      }
    : {
        regionLabel: dataset.regionLabel,
        asOfDate: dataset.asOfDate,
        totalCount: dataset.details.length,
      };

  return {
    mode: dataset.mode,
    ...coverage,
    previewRegionLabel: dataset.regionLabel,
    mapComplexes:
      dataset.mode === 'collected'
        ? dataset.details
            .filter(c => c.coordinateStatus === 'verified' && c.coordinates)
            .map(
              ({
                id,
                name,
                districtCode,
                legalDong,
                households,
                roadAddress,
                coordinates,
              }) => ({
                id,
                name,
                districtCode,
                legalDong,
                ...(households !== undefined ? { households } : {}),
                roadAddress,
                coordinates,
              })
            )
        : [],
    featuredComplexes: featured.map(complex => ({
      id: complex.id,
      name: complex.name,
      districtCode: complex.districtCode,
      legalDong: complex.legalDong,
      roadAddress: complex.roadAddress,
      ...(complex.households !== undefined
        ? { households: complex.households }
        : {}),
    })),
  };
}
