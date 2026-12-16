import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type {
  PublicApartmentSaleItem,
  PublicCommonCharges,
  PublicComplexFacilities,
  PublicComplexListItem,
  PublicComplexProfile,
  PublicDataErrorReason,
  PublicRepairReserveCharge,
  PublicUsageCharges,
} from '../../public-data/public.ts';
import {
  getCommonCharges,
  getComplexFacilities,
  getComplexProfile,
  getRepairReserveCharge,
  getUsageCharges,
  listApartmentSales,
  listComplexes,
  type DataGoKrClientOptions,
} from '../../public-data/server.ts';
import type { ApartmentSalesCoverage } from '../domain/contract.ts';
import {
  attachSalesToComplexes,
  buildRecentContractMonths,
} from '../domain/match-sales.ts';
import {
  buildRecentManagementFeeMonths,
  normalizeComplexManagementFee,
} from '../domain/normalize-management-fee.ts';
import {
  normalizeCollectedComplexes,
  type CollectedApartmentRecord,
  type CollectedApartmentsDataset,
  type ExistingCollectedAddressRecord,
} from '../domain/normalize.ts';

export interface RefreshApartmentDataInput extends DataGoKrClientOptions {
  districtCode: string;
  regionLabel: string;
  legalDongs?: readonly string[];
  outputPath: string;
  concurrency?: number;
  requestDelayMs?: number;
  onlyMissingD2?: boolean;
  includeSales?: boolean;
  salesMonthCount?: number;
  skipComplexRefresh?: boolean;
  includeManagementFees?: boolean;
  managementFeeMonths?: readonly string[];
  onlyMissingManagementFees?: boolean;
  now?: Date;
}

export type RefreshApartmentDataResult =
  | {
      ok: true;
      outputPath: string;
      complexCount: number;
      profileFailures: number;
      facilityFailures: number;
      salesMonthsFetched: number;
      salesMonthsFailed: number;
      salesTotalRows: number;
      salesMatchedRows: number;
      salesUnmatchedRows: number;
      salesCancelledRows: number;
      complexesWithSales: number;
      complexesWithManagementFees: number;
      managementFeePartialCount: number;
      managementFeeFailures: number;
      unmatchedSamples: Array<{
        legalDongName: string;
        aptName: string;
        roadAddress: string | null;
        jibun: string | null;
        count: number;
      }>;
      requestCount: number;
      asOfDate: string;
    }
  | {
      ok: false;
      reason: PublicDataErrorReason | 'write-failed';
      requestCount: number;
    };

function readExistingDatasetSnapshot(outputPath: string): {
  recordsByCode: Map<string, CollectedApartmentRecord>;
  salesCoverage?: ApartmentSalesCoverage;
} {
  const map = new Map<string, CollectedApartmentRecord>();
  if (!existsSync(outputPath)) {
    return { recordsByCode: map };
  }

  try {
    const raw = JSON.parse(
      readFileSync(outputPath, 'utf8')
    ) as Partial<CollectedApartmentsDataset>;
    if (!Array.isArray(raw.complexes)) {
      return { recordsByCode: map };
    }

    for (const item of raw.complexes) {
      if (item && typeof item.kaptCode === 'string') {
        map.set(item.kaptCode, item);
      }
    }
    return {
      recordsByCode: map,
      ...(raw.salesCoverage ? { salesCoverage: raw.salesCoverage } : {}),
    };
  } catch {
    // 기존 파일이 손상되었어도 신규 수집은 정상 진행한다.
  }

  return { recordsByCode: map };
}

async function runWithConcurrency<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  const queue = [...items];
  const workerCount = Math.max(1, Math.min(concurrency, queue.length));

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (queue.length > 0) {
        const next = queue.shift();
        if (next !== undefined) {
          await worker(next);
        }
      }
    })
  );
}

export async function refreshApartmentData({
  districtCode,
  regionLabel,
  legalDongs,
  outputPath,
  concurrency = 1,
  requestDelayMs,
  onlyMissingD2 = false,
  includeSales = false,
  salesMonthCount = 12,
  skipComplexRefresh = false,
  includeManagementFees = false,
  managementFeeMonths,
  onlyMissingManagementFees = false,
  now = new Date(),
  serviceKey,
  fetchImpl,
  timeoutMs,
  maxRetries,
  retryDelayMs,
}: RefreshApartmentDataInput): Promise<RefreshApartmentDataResult> {
  const effectiveDelayMs = requestDelayMs ?? (fetchImpl ? 0 : 200);
  const clientOptions: DataGoKrClientOptions = {
    ...(serviceKey !== undefined ? { serviceKey } : {}),
    ...(fetchImpl !== undefined ? { fetchImpl } : {}),
    ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    ...(maxRetries !== undefined ? { maxRetries } : {}),
    ...(retryDelayMs !== undefined ? { retryDelayMs } : {}),
  };

  let totalRequests = 0;
  const {
    recordsByCode: existingByCode,
    salesCoverage: existingSalesCoverage,
  } = readExistingDatasetSnapshot(outputPath);
  const kstIsoDate = new Date(now.getTime() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  let profileFailures = 0;
  let facilityFailures = 0;
  let complexes: CollectedApartmentRecord[];
  let resolvedLegalDongs: string[];

  if (skipComplexRefresh && existingByCode.size > 0) {
    complexes = [...existingByCode.values()].sort(
      (left, right) =>
        left.legalDong.localeCompare(right.legalDong, 'ko') ||
        left.name.localeCompare(right.name, 'ko') ||
        left.kaptCode.localeCompare(right.kaptCode)
    );
    resolvedLegalDongs = legalDongs
      ? [...legalDongs]
      : [...new Set(complexes.map(item => item.legalDong))];
  } else {
    const listResult = await listComplexes(
      { sigunguCode: districtCode },
      clientOptions
    );
    totalRequests += listResult.requestCount;

    const canFallbackToExistingList =
      onlyMissingD2 &&
      existingByCode.size > 0 &&
      !listResult.ok &&
      (listResult.reason === 'upstream' || listResult.reason === 'quota');

    if (!listResult.ok && !canFallbackToExistingList) {
      return {
        ok: false,
        reason: listResult.reason,
        requestCount: totalRequests,
      };
    }

    const baseListItems: PublicComplexListItem[] = listResult.ok
      ? listResult.data
      : [...existingByCode.values()].map(record => ({
          kaptCode: record.kaptCode,
          kaptName: record.name,
          bjdCode: `${record.districtCode}00000`,
          sidoName: record.sidoName,
          sigunguName: record.districtName,
          legalDongName: record.legalDong,
          riName: null,
        }));

    const dongSet =
      legalDongs && legalDongs.length > 0 ? new Set(legalDongs) : null;
    const targetItems = dongSet
      ? baseListItems.filter(item => dongSet.has(item.legalDongName))
      : baseListItems;

    const profilesByCode = new Map<string, PublicComplexProfile>();
    const facilitiesByCode = new Map<string, PublicComplexFacilities>();

    await runWithConcurrency(targetItems, concurrency, async item => {
      const prior = existingByCode.get(item.kaptCode);
      const skipProfile = onlyMissingD2 && prior?.households !== undefined;
      const skipFacilities =
        onlyMissingD2 &&
        prior !== undefined &&
        (prior.facilities.items.length > 0 || prior.parkingInfo !== undefined);

      if (!skipProfile) {
        const profileRes = await getComplexProfile(
          { kaptCode: item.kaptCode },
          clientOptions
        );
        totalRequests += profileRes.requestCount;
        if (profileRes.ok) {
          profilesByCode.set(item.kaptCode, profileRes.data);
        } else {
          profileFailures += 1;
        }
        if (effectiveDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, effectiveDelayMs));
        }
      }

      if (!skipFacilities) {
        const facilityRes = await getComplexFacilities(
          { kaptCode: item.kaptCode },
          clientOptions
        );
        totalRequests += facilityRes.requestCount;
        if (facilityRes.ok) {
          facilitiesByCode.set(item.kaptCode, facilityRes.data);
        } else {
          facilityFailures += 1;
        }
        if (effectiveDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, effectiveDelayMs));
        }
      }
    });

    const existingAddressByCode = new Map<
      string,
      ExistingCollectedAddressRecord
    >(
      [...existingByCode.entries()].map(([code, item]) => [
        code,
        {
          kaptCode: item.kaptCode,
          id: item.id,
          roadAddress: item.roadAddress,
          jibunAddress: item.jibunAddress,
          previousAddresses: item.previousAddresses,
        },
      ])
    );

    const normalized = normalizeCollectedComplexes({
      listItems: targetItems,
      profilesByCode,
      facilitiesByCode,
      existingByCode: existingAddressByCode,
      asOfDate: kstIsoDate,
    });

    // 개별 D2 호출이 일시 실패한 경우 직전에 정상 수집된 상세·주변시설 및 기존 실거래 정보를 유지한다.
    complexes = normalized.map(record => {
      const prior = existingByCode.get(record.kaptCode);
      if (!prior) return record;

      const hasNewProfile = profilesByCode.has(record.kaptCode);
      const hasNewFacilities = facilitiesByCode.has(record.kaptCode);

      return {
        ...record,
        ...(prior.legalDong === record.legalDong &&
        prior.districtCode === record.districtCode &&
        (!hasNewProfile || prior.roadAddress === record.roadAddress)
          ? {
              coordinates: prior.coordinates,
              coordinateStatus: prior.coordinateStatus,
            }
          : {}),
        sales: prior.sales,
        managementFee: prior.managementFee,
        ...(!hasNewProfile && prior.households !== undefined
          ? {
              roadAddress: prior.roadAddress,
              jibunAddress: prior.jibunAddress,
              approvalYear: prior.approvalYear,
              households: prior.households,
              buildingsCount: prior.buildingsCount,
              heatingType: prior.heatingType,
              disambiguationNote: prior.disambiguationNote,
            }
          : {}),
        ...(!hasNewFacilities &&
        (prior.facilities.items.length > 0 || prior.parkingInfo !== undefined)
          ? {
              parkingInfo: prior.parkingInfo,
              facilities: prior.facilities,
            }
          : {}),
      };
    });

    resolvedLegalDongs = legalDongs
      ? [...legalDongs]
      : [...new Set(targetItems.map(item => item.legalDongName))];
  }

  let salesMonthsFetched = 0;
  let salesMonthsFailed = 0;
  let salesTotalRows = 0;
  let salesMatchedRows = 0;
  let salesUnmatchedRows = 0;
  let salesCancelledRows = 0;
  let complexesWithSales = complexes.filter(
    item => item.sales.records.length > 0
  ).length;
  let resolvedSalesCoverage: ApartmentSalesCoverage | undefined =
    existingSalesCoverage;
  let unmatchedSamples: RefreshApartmentDataResult extends infer T
    ? T extends { ok: true; unmatchedSamples: infer U }
      ? U
      : never
    : never = [];

  if (includeSales) {
    const months = buildRecentContractMonths(now, salesMonthCount);
    const collectedSales: PublicApartmentSaleItem[] = [];
    const succeededMonths: string[] = [];
    const failedMonths: string[] = [];

    for (const contractMonth of months) {
      const salesRes = await listApartmentSales(
        { districtCode, contractMonth },
        clientOptions
      );
      totalRequests += salesRes.requestCount;
      if (salesRes.ok) {
        salesMonthsFetched += 1;
        succeededMonths.push(contractMonth);
        collectedSales.push(...salesRes.data);
      } else {
        salesMonthsFailed += 1;
        failedMonths.push(contractMonth);
      }

      if (effectiveDelayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, effectiveDelayMs));
      }
    }

    salesTotalRows = collectedSales.length;
    const attached = attachSalesToComplexes({
      complexes,
      sales: collectedSales,
      asOfDate: kstIsoDate,
      requestedMonths: months,
      succeededMonths,
      failedMonths,
    });

    complexes = attached.complexes;
    resolvedSalesCoverage = attached.salesCoverage;
    salesMatchedRows = attached.matchedRows;
    salesUnmatchedRows = attached.unmatchedRows;
    salesCancelledRows = attached.cancelledRows;
    complexesWithSales = attached.complexesWithSales;
    unmatchedSamples = attached.unmatchedSamples;
  }

  let managementFeeFailures = 0;
  if (includeManagementFees) {
    const candidateMonths =
      managementFeeMonths && managementFeeMonths.length > 0
        ? [...managementFeeMonths]
        : buildRecentManagementFeeMonths(now, 2);

    const updatedByCode = new Map<string, CollectedApartmentRecord>();
    let consecutiveOutages = 0;
    let circuitBroken = false;

    for (const complex of complexes) {
      if (
        onlyMissingManagementFees &&
        complex.managementFee.status === 'fresh'
      ) {
        updatedByCode.set(complex.kaptCode, complex);
        continue;
      }

      if (circuitBroken) {
        updatedByCode.set(complex.kaptCode, complex);
        continue;
      }

      let resolvedFee: CollectedApartmentRecord['managementFee'] | null = null;
      let hadTransportFailure = false;

      for (const billingMonth of candidateMonths) {
        // D6(1회 호출)로 게이트웨이 상태·월 공개 여부를 먼저 확인하고 D4→D5를 순차 조회한다.
        const reserveRes = await getRepairReserveCharge(
          { kaptCode: complex.kaptCode, billingMonth },
          clientOptions
        );
        totalRequests += reserveRes.requestCount;
        if (effectiveDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, effectiveDelayMs));
        }

        const commonRes = await getCommonCharges(
          { kaptCode: complex.kaptCode, billingMonth },
          clientOptions
        );
        totalRequests += commonRes.requestCount;
        if (effectiveDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, effectiveDelayMs));
        }

        const shouldSkipUsage = !reserveRes.ok && !commonRes.ok;
        const usageRes = shouldSkipUsage
          ? ({
              ok: false,
              reason: commonRes.reason,
              requestCount: 0,
            } as const)
          : await getUsageCharges(
              { kaptCode: complex.kaptCode, billingMonth },
              clientOptions
            );
        totalRequests += usageRes.requestCount;
        if (!shouldSkipUsage && effectiveDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, effectiveDelayMs));
        }

        const commonCharges: PublicCommonCharges | null = commonRes.ok
          ? commonRes.data
          : null;
        const usageCharges: PublicUsageCharges | null = usageRes.ok
          ? usageRes.data
          : null;
        const repairReserve: PublicRepairReserveCharge | null = reserveRes.ok
          ? reserveRes.data
          : null;

        if (!commonRes.ok || !usageRes.ok || !reserveRes.ok) {
          hadTransportFailure = true;
        }

        if (commonCharges || usageCharges || repairReserve) {
          resolvedFee = normalizeComplexManagementFee({
            billingMonth,
            households: complex.households,
            commonCharges,
            usageCharges,
            repairReserve,
          });
          break;
        }

        if (shouldSkipUsage) {
          // 게이트웨이 장애 시 직전 월 중복 재시도를 생략한다.
          break;
        }
      }

      if (resolvedFee) {
        consecutiveOutages = 0;
        updatedByCode.set(complex.kaptCode, {
          ...complex,
          managementFee: resolvedFee,
        });
      } else {
        if (hadTransportFailure) {
          managementFeeFailures += 1;
          consecutiveOutages += 1;
        }
        const hadPreviousItems = complex.managementFee.items.length > 0;
        updatedByCode.set(complex.kaptCode, {
          ...complex,
          managementFee: hadPreviousItems
            ? {
                ...complex.managementFee,
                status: 'delayed',
              }
            : normalizeComplexManagementFee({
                billingMonth: candidateMonths[0] ?? '202610',
                households: complex.households,
                commonCharges: null,
                usageCharges: null,
                repairReserve: null,
              }),
        });

        if (consecutiveOutages >= 5) {
          circuitBroken = true;
        }
      }
    }

    complexes = complexes.map(
      complex => updatedByCode.get(complex.kaptCode) ?? complex
    );
  }

  const complexesWithManagementFees = complexes.filter(
    item => item.managementFee.items.length > 0
  ).length;
  const managementFeePartialCount = complexes.filter(
    item => item.managementFee.status === 'partial'
  ).length;

  const hasAnyRealSales =
    (includeSales && salesMonthsFetched > 0) ||
    complexes.some(
      item =>
        item.sales.records.length > 0 ||
        item.sales.coverage !== undefined ||
        item.sales.sourceLabel.includes('실거래가')
    );
  const hasAnyManagementFees =
    (includeManagementFees && complexesWithManagementFees > 0) ||
    complexes.some(
      item =>
        item.managementFee.items.length > 0 ||
        item.managementFee.status !== 'missing'
    );

  const sourceParts = ['국토교통부 K-apt 공동주택 단지 목록·기본정보'];
  if (hasAnyRealSales) {
    sourceParts.push('아파트 매매 실거래가');
  }
  if (hasAnyManagementFees) {
    sourceParts.push('관리비');
  }

  const dataset: CollectedApartmentsDataset = {
    schemaVersion: 1,
    regionLabel,
    districtCode,
    legalDongs: resolvedLegalDongs,
    collectedAt: now.toISOString(),
    asOfDate: kstIsoDate,
    sourceLabel: sourceParts.join('·'),
    ...(resolvedSalesCoverage ? { salesCoverage: resolvedSalesCoverage } : {}),
    complexes,
  };

  const tempPath = `${outputPath}.tmp`;
  try {
    mkdirSync(path.dirname(outputPath), { recursive: true });
    const serialized = JSON.stringify(dataset, null, 2);
    writeFileSync(tempPath, `${serialized}\n`, 'utf8');

    // 저장 직전 임시 파일 파싱 검증 후 원자적 교체
    const verified = JSON.parse(
      readFileSync(tempPath, 'utf8')
    ) as CollectedApartmentsDataset;
    if (verified.schemaVersion !== 1 || !Array.isArray(verified.complexes)) {
      throw new Error('Invalid normalized apartment dataset');
    }

    renameSync(tempPath, outputPath);
  } catch {
    rmSync(tempPath, { force: true });
    return {
      ok: false,
      reason: 'write-failed',
      requestCount: totalRequests,
    };
  }

  return {
    ok: true,
    outputPath,
    complexCount: complexes.length,
    profileFailures,
    facilityFailures,
    salesMonthsFetched,
    salesMonthsFailed,
    salesTotalRows,
    salesMatchedRows,
    salesUnmatchedRows,
    salesCancelledRows,
    complexesWithSales,
    complexesWithManagementFees,
    managementFeePartialCount,
    managementFeeFailures,
    unmatchedSamples,
    requestCount: totalRequests,
    asOfDate: kstIsoDate,
  };
}
