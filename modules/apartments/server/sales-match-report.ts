import type { PublicApartmentSaleItem } from '../../public-data/public.ts';
import {
  listApartmentSales,
  type DataGoKrClientOptions,
} from '../../public-data/server.ts';
import { toDeferredRecord } from '../domain/district-directory.ts';
import {
  attachSalesToComplexes,
  buildRecentContractMonths,
  type AttachSalesToComplexesResult,
} from '../domain/match-sales.ts';
import { readDistrictDirectory } from './district-store.ts';

export interface SalesMatchReport {
  districtCode: string;
  regionLabel: string;
  complexCount: number;
  requestedMonths: string[];
  failedMonths: string[];
  totalRows: number;
  matchedRows: number;
  unmatchedRows: number;
  cancelledRows: number;
  /** 해제 거래를 포함한 전체 거래 중 단지에 연결된 비율(0~1) */
  matchRate: number;
  complexesWithoutSales: string[];
  unmatchedSamples: AttachSalesToComplexesResult['unmatchedSamples'];
}

export interface ReportSalesMatchInput {
  districtCode: string;
  dataDir?: string;
  monthCount?: number;
  now?: Date;
  dataGoKr?: DataGoKrClientOptions;
}

/**
 * 수집한 시군구 단지에 최근 실거래를 연결해 보고, 공개 전에 연결률과 미연결 거래를 확인한다.
 * 공개 여부와 관계없이 시군구 파일이 있으면 계산한다.
 */
export async function reportSalesMatch({
  districtCode,
  dataDir,
  monthCount = 12,
  now = new Date(),
  dataGoKr = {},
}: ReportSalesMatchInput): Promise<SalesMatchReport | null> {
  const directory = readDistrictDirectory(districtCode, dataDir);
  if (!directory) return null;

  const months = buildRecentContractMonths(now, monthCount);
  const sales: PublicApartmentSaleItem[] = [];
  const succeededMonths: string[] = [];
  const failedMonths: string[] = [];
  for (const contractMonth of months) {
    const result = await listApartmentSales(
      { districtCode, contractMonth },
      dataGoKr
    );
    if (result.ok) {
      sales.push(...result.data);
      succeededMonths.push(contractMonth);
    } else {
      failedMonths.push(contractMonth);
    }
  }

  const attached = attachSalesToComplexes({
    complexes: directory.complexes.map(complex =>
      toDeferredRecord({ ...complex, districtCode }, directory.asOfDate)
    ),
    sales,
    asOfDate: directory.asOfDate,
    requestedMonths: months,
    succeededMonths,
    failedMonths,
  });
  const activeRows = attached.matchedRows + attached.unmatchedRows;

  return {
    districtCode,
    regionLabel: directory.regionLabel,
    complexCount: directory.complexes.length,
    requestedMonths: months,
    failedMonths,
    totalRows: sales.length,
    matchedRows: attached.matchedRows,
    unmatchedRows: attached.unmatchedRows,
    cancelledRows: attached.cancelledRows,
    matchRate: activeRows === 0 ? 0 : attached.matchedRows / activeRows,
    complexesWithoutSales: attached.complexes
      .filter(complex => complex.sales.records.length === 0)
      .map(complex => complex.name),
    unmatchedSamples: attached.unmatchedSamples,
  };
}
