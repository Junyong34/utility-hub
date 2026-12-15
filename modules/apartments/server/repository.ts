import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { allowsApartmentSampleData } from '../../../config/runtime/verification.server.ts';
import type {
  ApartmentDataMode,
  ApartmentDetail,
  ApartmentDetailResponse,
  ApartmentSearchResponse,
  ApartmentSummary,
} from '../domain/contract.ts';
import type { CollectedApartmentsDataset } from '../domain/normalize.ts';
import { filterActiveSales, matchesApartmentQuery } from '../domain/search.ts';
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
  datasetPath?: string;
}

export interface SearchApartmentsInput extends RepositoryOptions {
  query?: string;
  districtCode?: string;
}

export interface ApartmentPilotSummary {
  mode: ApartmentDataMode;
  regionLabel: string;
  asOfDate: string;
  totalCount: number;
  featuredComplexes: Array<{
    id: string;
    name: string;
    legalDong: string;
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

function normalizeDetail(detail: ApartmentDetail): ApartmentDetail {
  const { activeRecords, excludedCancelledCount } = filterActiveSales(
    detail.sales.records
  );

  return {
    ...detail,
    sales: {
      ...detail.sales,
      records: activeRecords,
      excludedCancelledCount:
        detail.sales.excludedCancelledCount > 0
          ? detail.sales.excludedCancelledCount
          : excludedCancelledCount,
    },
  };
}

function toSummary(detail: ApartmentDetail): ApartmentSummary {
  const activeRecords = detail.sales.records;
  const latest = activeRecords[0] ?? null;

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
  datasetPath = DEFAULT_COLLECTED_DATASET_PATH,
}: RepositoryOptions = {}): LoadedDataset {
  if (preferSampleData && allowSampleData) {
    return {
      mode: 'sample',
      regionLabel: 'A01 검증용 가상 시범 지역',
      asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
      sourceLabel: SAMPLE_APARTMENT_SOURCE_LABEL,
      details: SAMPLE_APARTMENT_DETAILS.map(normalizeDetail),
    };
  }

  const collected = readCollectedDataset(datasetPath);
  if (collected && collected.complexes.length > 0) {
    return {
      mode: 'collected',
      regionLabel: collected.regionLabel,
      asOfDate: collected.asOfDate,
      sourceLabel: collected.sourceLabel,
      details: collected.complexes.map(normalizeDetail),
    };
  }

  if (allowSampleData) {
    return {
      mode: 'sample',
      regionLabel: 'A01 검증용 가상 시범 지역',
      asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
      sourceLabel: SAMPLE_APARTMENT_SOURCE_LABEL,
      details: SAMPLE_APARTMENT_DETAILS.map(normalizeDetail),
    };
  }

  return {
    mode: 'unavailable',
    regionLabel: '시범 단지 자료 준비 중',
    asOfDate: SAMPLE_APARTMENT_AS_OF_DATE,
    sourceLabel: '시범 단지 자료 준비 중',
    details: [],
  };
}

export async function searchApartments({
  query = '',
  districtCode,
  allowSampleData,
  preferSampleData,
  datasetPath,
}: SearchApartmentsInput = {}): Promise<ApartmentSearchResponse> {
  const dataset = loadDataset({
    allowSampleData,
    preferSampleData,
    datasetPath,
  });

  const filtered = dataset.details
    .filter(detail => {
      if (districtCode && detail.districtCode !== districtCode) {
        return false;
      }
      return matchesApartmentQuery(detail, query);
    })
    .map(toSummary);

  return {
    mode: dataset.mode,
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

  const dataset = loadDataset(options);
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

  return {
    mode: dataset.mode,
    regionLabel: dataset.regionLabel,
    asOfDate: dataset.asOfDate,
    totalCount: dataset.details.length,
    featuredComplexes: featured.map(complex => ({
      id: complex.id,
      name: complex.name,
      legalDong: complex.legalDong,
      ...(complex.households !== undefined
        ? { households: complex.households }
        : {}),
    })),
  };
}
