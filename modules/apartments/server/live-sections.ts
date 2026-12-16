import type {
  PublicApartmentSaleItem,
  PublicDataErrorReason,
  PublicDataResult,
} from '../../public-data/public.ts';
import {
  getCommonCharges,
  getComplexFacilities,
  getRepairReserveCharge,
  getUsageCharges,
  listApartmentSales,
  type DataGoKrClientOptions,
} from '../../public-data/server.ts';
import type {
  ApartmentDetail,
  ApartmentDistrictSalesResponse,
  ApartmentSaleSummaryFields,
  ApartmentSectionKey,
  ApartmentSectionResponse,
} from '../domain/contract.ts';
import {
  toDeferredRecord,
  type DistrictDirectory,
} from '../domain/district-directory.ts';
import {
  attachSalesToComplexes,
  buildRecentContractMonths,
} from '../domain/match-sales.ts';
import {
  buildRecentManagementFeeMonths,
  normalizeComplexManagementFee,
} from '../domain/normalize-management-fee.ts';
import {
  buildFacilityItems,
  formatParkingInfo,
  type CollectedApartmentRecord,
} from '../domain/normalize.ts';
import { createCallGuard } from './call-guard.ts';
import { readDistrictDirectory } from './district-store.ts';
import { normalizeDetail, toSummary } from './repository.ts';

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
const SALES_MONTH_COUNT = 12;
/** 신고 기한(계약 후 30일)과 해제 신고가 몰리는 최근 계약월은 자주 다시 확인한다. */
const RECENT_MONTH_COUNT = 3;
const RECENT_SALES_TTL = DAY;
const PAST_SALES_TTL = 7 * DAY;
const MONTHLY_TTL = 30 * DAY;
const MONTH_CONCURRENCY = 4;
/** 서버 함수 실행 한도 안에서 응답하도록 한 요청의 공공 API 호출을 모두 이 시간에 끝낸다. */
const REQUEST_DEADLINE_MS = 8_000;
const PARTIAL_FEE_TTL_MS = 10 * 60 * 1000;
const PARTIAL_FEE_MAX_ENTRIES = 200;

/** 성공한 결과만 저장하고, load가 던진 오류는 저장하지 않는 공용 캐시 */
export type SharedCache = <T>(
  key: string,
  revalidateSeconds: number,
  load: () => Promise<T>
) => Promise<T>;

export class LiveSectionError extends Error {
  readonly reason: PublicDataErrorReason | 'not-found';

  constructor(reason: PublicDataErrorReason | 'not-found') {
    super(`Apartment section unavailable: ${reason}`);
    this.reason = reason;
  }
}

export interface LiveSectionReaderOptions {
  cache: SharedCache;
  dataDir?: string;
  serviceKey?: string;
  fetchImpl?: DataGoKrClientOptions['fetchImpl'];
  now?: () => Date;
}

export interface LiveSectionReader {
  readSection: (input: {
    districtCode: string;
    complexId: string;
    section: ApartmentSectionKey;
  }) => Promise<ApartmentSectionResponse>;
  readDistrictSales: (
    districtCode: string
  ) => Promise<ApartmentDistrictSalesResponse>;
}

function toKstDate(isoDateTime: string): string {
  return new Date(Date.parse(isoDateTime) + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function unwrap<T>(result: PublicDataResult<T>): {
  data: T;
  fetchedAt: string;
} {
  if (!result.ok) throw new LiveSectionError(result.reason);
  return { data: result.data, fetchedAt: result.fetchedAt };
}

export function createLiveSectionReader({
  cache,
  dataDir,
  serviceKey,
  fetchImpl,
  now = () => new Date(),
}: LiveSectionReaderOptions): LiveSectionReader {
  const guardedFetch = createCallGuard({ fetchImpl, now });
  const inFlight = new Map<string, Promise<unknown>>();
  const partialFees = new Map<
    string,
    { expiresAt: number; fee: ApartmentDetail['managementFee'] }
  >();

  function clientOptions(): DataGoKrClientOptions {
    const deadline = AbortSignal.timeout(REQUEST_DEADLINE_MS);
    return {
      ...(serviceKey === undefined ? {} : { serviceKey }),
      maxRetries: 1,
      retryDelayMs: 200,
      fetchImpl: (input, init) =>
        guardedFetch(input, {
          ...init,
          signal: init?.signal
            ? AbortSignal.any([init.signal, deadline])
            : deadline,
        }),
    };
  }

  /** 같은 자료를 동시에 요청하면 공공 API는 한 번만 호출한다. */
  function once<T>(key: string, load: () => Promise<T>): Promise<T> {
    const running = inFlight.get(key) as Promise<T> | undefined;
    if (running) return running;
    const started = load().finally(() => inFlight.delete(key));
    inFlight.set(key, started);
    return started;
  }

  function shared<T>(key: string, ttl: number, load: () => Promise<T>) {
    return once(key, () => cache(key, ttl, load));
  }

  function requireDirectory(districtCode: string): DistrictDirectory {
    const directory = readDistrictDirectory(districtCode, dataDir);
    if (!directory?.complete) throw new LiveSectionError('not-found');
    return directory;
  }

  async function readSalesRecords(directory: DistrictDirectory): Promise<{
    asOfDate: string;
    complexes: CollectedApartmentRecord[];
  }> {
    const months = [
      ...buildRecentContractMonths(now(), SALES_MONTH_COUNT),
    ].sort((left, right) => right.localeCompare(left));
    const options = clientOptions();
    const sales: PublicApartmentSaleItem[] = [];
    const succeededMonths: string[] = [];
    const failedMonths: string[] = [];
    const recentFetchDates: string[] = [];
    let firstFailure: LiveSectionError | null = null;

    for (let start = 0; start < months.length; start += MONTH_CONCURRENCY) {
      await Promise.all(
        months
          .slice(start, start + MONTH_CONCURRENCY)
          .map(async (contractMonth, offset) => {
            const isRecent = start + offset < RECENT_MONTH_COUNT;
            try {
              const month = await shared(
                `apartment-sales:v1:${directory.districtCode}:${contractMonth}`,
                isRecent ? RECENT_SALES_TTL : PAST_SALES_TTL,
                async () =>
                  unwrap(
                    await listApartmentSales(
                      {
                        districtCode: directory.districtCode,
                        contractMonth,
                      },
                      options
                    )
                  )
              );
              sales.push(...month.data);
              succeededMonths.push(contractMonth);
              if (isRecent) recentFetchDates.push(toKstDate(month.fetchedAt));
            } catch (error) {
              failedMonths.push(contractMonth);
              firstFailure ??=
                error instanceof LiveSectionError
                  ? error
                  : new LiveSectionError('upstream');
            }
          })
      );
    }

    if (succeededMonths.length === 0) {
      throw firstFailure ?? new LiveSectionError('upstream');
    }

    const asOfDate =
      recentFetchDates.sort()[0] ?? toKstDate(now().toISOString());
    const { complexes } = attachSalesToComplexes({
      complexes: directory.complexes.map(complex =>
        toDeferredRecord(
          // 거래는 조회한 시군구 코드로 내려온다.
          { ...complex, districtCode: directory.districtCode },
          asOfDate
        )
      ),
      sales,
      asOfDate,
      requestedMonths: months,
      succeededMonths: succeededMonths.sort().reverse(),
      failedMonths: failedMonths.sort().reverse(),
    });
    return { asOfDate, complexes };
  }

  function loadSales(directory: DistrictDirectory) {
    return once(`sales-records:${directory.districtCode}`, () =>
      readSalesRecords(directory)
    );
  }

  async function fetchManagementFee(complex: CollectedApartmentRecord) {
    const options = clientOptions();
    const months = buildRecentManagementFeeMonths(now(), 2);

    // 1회만 쓰는 장기수선충당금으로 공개된 기준월을 먼저 찾는다.
    let billingMonth = months[months.length - 1];
    let repairReserve: Awaited<
      ReturnType<typeof getRepairReserveCharge>
    > | null = null;
    for (const month of months) {
      const reserve = await getRepairReserveCharge(
        { kaptCode: complex.kaptCode, billingMonth: month },
        options
      );
      if (reserve.ok) {
        billingMonth = month;
        repairReserve = reserve;
        break;
      }
      if (reserve.reason === 'quota' || reserve.reason === 'auth') {
        throw new LiveSectionError(reserve.reason);
      }
    }

    const query = { kaptCode: complex.kaptCode, billingMonth };
    const [common, usage] = await Promise.all([
      getCommonCharges(query, options),
      getUsageCharges(query, options),
    ]);
    if (!repairReserve && !common.ok && !usage.ok) {
      throw new LiveSectionError(common.reason);
    }

    return normalizeComplexManagementFee({
      billingMonth,
      households: complex.households,
      commonCharges: common.ok ? common.data : null,
      usageCharges: usage.ok ? usage.data : null,
      repairReserve: repairReserve?.ok ? repairReserve.data : null,
    });
  }

  /** 일부 항목만 확인한 관리비는 공용 캐시에 오래 두지 않고 잠시만 재사용한다. */
  class PartialFee extends Error {
    readonly fee: ApartmentDetail['managementFee'];
    constructor(fee: ApartmentDetail['managementFee']) {
      super('Partial management fee');
      this.fee = fee;
    }
  }

  async function readManagementFee(
    complex: CollectedApartmentRecord
  ): Promise<ApartmentSectionResponse> {
    const remembered = partialFees.get(complex.kaptCode);
    if (remembered && remembered.expiresAt > now().getTime()) {
      return {
        payload: { section: 'managementFee', managementFee: remembered.fee },
        cacheable: false,
      };
    }

    try {
      const managementFee = await shared(
        `apartment-fee:v1:${complex.kaptCode}:${buildRecentManagementFeeMonths(now(), 1)[0]}`,
        MONTHLY_TTL,
        async () => {
          const fee = await fetchManagementFee(complex);
          if (fee.status !== 'fresh') throw new PartialFee(fee);
          return fee;
        }
      );
      return {
        payload: { section: 'managementFee', managementFee },
        cacheable: true,
      };
    } catch (error) {
      if (!(error instanceof PartialFee)) throw error;
      if (partialFees.size >= PARTIAL_FEE_MAX_ENTRIES) {
        partialFees.delete(partialFees.keys().next().value!);
      }
      partialFees.set(complex.kaptCode, {
        expiresAt: now().getTime() + PARTIAL_FEE_TTL_MS,
        fee: error.fee,
      });
      return {
        payload: { section: 'managementFee', managementFee: error.fee },
        cacheable: false,
      };
    }
  }

  async function readFacilities(
    complex: CollectedApartmentRecord
  ): Promise<ApartmentSectionResponse> {
    const { data, fetchedAt } = await shared(
      `apartment-facilities:v1:${complex.kaptCode}`,
      MONTHLY_TTL,
      async () =>
        unwrap(
          await getComplexFacilities(
            { kaptCode: complex.kaptCode },
            clientOptions()
          )
        )
    );
    const items = buildFacilityItems(data);
    const parkingInfo = formatParkingInfo(data);
    return {
      payload: {
        section: 'facilities',
        facilities: {
          status: items.length > 0 ? 'fresh' : 'missing',
          asOfDate: toKstDate(fetchedAt),
          sourceLabel: complex.facilities.sourceLabel,
          items,
        },
        ...(parkingInfo ? { parkingInfo } : {}),
      },
      cacheable: true,
    };
  }

  return {
    async readSection({ districtCode, complexId, section }) {
      const directory = requireDirectory(districtCode);
      const entry = directory.complexes.find(item => item.id === complexId);
      if (!entry) throw new LiveSectionError('not-found');
      const complex = toDeferredRecord(entry, directory.asOfDate);

      if (section === 'managementFee') return readManagementFee(complex);
      if (section === 'facilities') return readFacilities(complex);

      const { complexes } = await loadSales(directory);
      const matched = complexes.find(item => item.id === complexId)!;
      const { sales } = normalizeDetail(matched);
      return {
        payload: { section: 'sales', sales },
        cacheable: sales.coverage?.state === 'complete',
      };
    },

    async readDistrictSales(districtCode) {
      const directory = requireDirectory(districtCode);
      const { asOfDate, complexes } = await loadSales(directory);
      const salesById: Record<string, ApartmentSaleSummaryFields> = {};
      for (const complex of complexes) {
        const summary = toSummary(normalizeDetail(complex));
        salesById[complex.id] = {
          recentSaleSummary: summary.recentSaleSummary,
          saleStatus: summary.saleStatus,
          salesCoverageState: summary.salesCoverageState,
          salesHasCompleteBaseline: summary.salesHasCompleteBaseline,
          salesAsOfDate: summary.salesAsOfDate,
          areaGroupSummaries: summary.areaGroupSummaries,
          quickBandSummaries: summary.quickBandSummaries,
        };
      }
      return { districtCode, asOfDate, salesById };
    },
  };
}
