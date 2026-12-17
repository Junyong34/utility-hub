import { setTimeout as delay } from 'node:timers/promises';
import type { PublicDataErrorReason } from '../../public-data/public.ts';
import {
  getComplexProfile,
  listComplexes,
  type DataGoKrClientOptions,
  type JusoOptions,
} from '../../public-data/server.ts';
import {
  buildRegionLabel,
  toDirectoryComplex,
  type DirectoryComplex,
  type DistrictDirectory,
} from '../domain/district-directory.ts';
import {
  normalizeCollectedComplexes,
  type CollectedApartmentRecord,
} from '../domain/normalize.ts';
import {
  complexRoadAddress,
  resolveApartmentCoordinates,
} from './coordinates.ts';
import {
  readDistrictDirectory,
  rebuildDistrictIndex,
  writeDistrictDirectory,
} from './district-store.ts';

const SOURCE_LABEL =
  '국토교통부 K-apt 공동주택 단지 목록·기본정보, 행정안전부 도로명주소';
/** 중단돼도 잃는 조회가 이 수를 넘지 않게 나눠 저장한다. */
const SAVE_EVERY = 20;
/** 한도·인증 오류는 계속 호출해도 풀리지 않으므로 바로 멈춘다. */
const STOP_REASONS = new Set<PublicDataErrorReason>([
  'quota',
  'auth',
  'missing-config',
]);
const MAX_CONSECUTIVE_FAILURES = 5;

export interface CollectDistrictInput {
  districtCode: string;
  dataDir: string;
  /** 이미 검증한 단지. 같은 단지코드는 다시 조회하지 않는다. */
  seeds?: readonly CollectedApartmentRecord[];
  now?: Date;
  profileDelayMs?: number;
  /**
   * 이번 실행에서 기본정보(D2)를 호출할 최대 횟수. 화면의 주변시설 조회와 같은 서비스 한도를 쓰므로
   * 수집이 하루 한도를 모두 쓰지 않게 막는다. 닿으면 저장하고 멈춘다.
   */
  profileCallLimit?: number;
  coordinateDelayMs?: number;
  dataGoKr?: DataGoKrClientOptions;
  juso?: JusoOptions;
}

export interface CollectDistrictResult {
  ok: boolean;
  districtCode: string;
  reason?: PublicDataErrorReason;
  complexCount: number;
  profileCount: number;
  locatedCount: number;
  /** 이번 실행에서 기본정보(D2)를 호출한 횟수(재시도 포함) */
  profileRequestCount: number;
  /** 기본정보 호출 상한에 닿아 멈췄다. 다음 실행에서 남은 단지부터 이어서 조회한다. */
  budgetExhausted?: boolean;
}

export async function collectApartmentDistrict({
  districtCode,
  dataDir,
  seeds = [],
  now = new Date(),
  profileDelayMs = 300,
  profileCallLimit = Infinity,
  coordinateDelayMs = 1200,
  dataGoKr = {},
  juso = {},
}: CollectDistrictInput): Promise<CollectDistrictResult> {
  const today = new Date(now.getTime() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const list = await listComplexes({ sigunguCode: districtCode }, dataGoKr);
  if (!list.ok) {
    return {
      ok: false,
      districtCode,
      reason: list.reason,
      complexCount: 0,
      profileCount: 0,
      locatedCount: 0,
      profileRequestCount: 0,
    };
  }

  const known = new Map<string, DirectoryComplex>();
  for (const seed of seeds) {
    if (seed.districtCode !== districtCode) continue;
    known.set(
      seed.kaptCode,
      toDirectoryComplex(seed, {
        profileCheckedAt: seed.households === undefined ? null : today,
        coordinatesCheckedAt: today,
      })
    );
  }
  const previous = readDistrictDirectory(districtCode, dataDir);
  for (const complex of previous?.complexes ?? []) {
    known.set(complex.kaptCode, complex);
  }

  // 2026-12-16 구로구 오류동 목록에만 있고 기본정보가 없는 시험 항목 두 건.
  const listItems = list.data.filter(
    item =>
      item.bjdCode !== '1153010800' ||
      !(
        (item.kaptCode === 'A10019934' && item.kaptName === '테슽002') ||
        (item.kaptCode === 'A10020277' && item.kaptName === '테스트')
      )
  );
  const baseRecords = normalizeCollectedComplexes({
    listItems,
    profilesByCode: new Map(),
    facilitiesByCode: new Map(),
    asOfDate: today,
  });
  const complexes = baseRecords.map(
    record =>
      known.get(record.kaptCode) ??
      toDirectoryComplex(record, {
        profileCheckedAt: null,
        coordinatesCheckedAt: null,
      })
  );
  const listByCode = new Map(list.data.map(item => [item.kaptCode, item]));
  const first = list.data[0];
  const regionLabel = first
    ? buildRegionLabel(districtCode, first.sidoName, first.sigunguName)
    : districtCode;

  const save = (complete: boolean) => {
    const directory: DistrictDirectory = {
      schemaVersion: 1,
      districtCode,
      regionLabel,
      asOfDate: today,
      sourceLabel: SOURCE_LABEL,
      // 이미 공개한 지역은 재수집이 중단돼도 계속 보여준다.
      complete: complete || previous?.complete === true,
      complexes,
    };
    writeDistrictDirectory(directory, dataDir);
    rebuildDistrictIndex(dataDir);
  };
  let profileRequestCount = 0;
  const finish = (
    reason?: PublicDataErrorReason,
    budgetExhausted = false
  ): CollectDistrictResult => {
    save(reason === undefined);
    return {
      ok: reason === undefined,
      districtCode,
      ...(reason ? { reason } : {}),
      profileRequestCount,
      ...(budgetExhausted ? { budgetExhausted } : {}),
      complexCount: complexes.length,
      profileCount: complexes.filter(item => item.profileCheckedAt).length,
      locatedCount: complexes.filter(item => item.coordinates).length,
    };
  };

  let failures = 0;
  for (const [index, complex] of complexes.entries()) {
    if (complex.profileCheckedAt) continue;
    if (profileRequestCount >= profileCallLimit) return finish('quota', true);
    const profile = await getComplexProfile(
      { kaptCode: complex.kaptCode },
      dataGoKr
    );
    profileRequestCount += profile.requestCount;
    if (profile.ok) {
      failures = 0;
      const [record] = normalizeCollectedComplexes({
        listItems: [listByCode.get(complex.kaptCode)!],
        profilesByCode: new Map([[complex.kaptCode, profile.data]]),
        facilitiesByCode: new Map(),
        asOfDate: today,
      });
      complexes[index] = {
        ...toDirectoryComplex(record, {
          profileCheckedAt: today,
          coordinatesCheckedAt: null,
        }),
        ...(complex.disambiguationNote
          ? {
              disambiguationNote: `${record.legalDong} · ${record.roadAddress}${record.approvalYear ? ` (${record.approvalYear}년)` : ''}`,
            }
          : {}),
      };
    } else {
      failures += 1;
      if (
        STOP_REASONS.has(profile.reason) ||
        failures >= MAX_CONSECUTIVE_FAILURES
      ) {
        return finish(profile.reason);
      }
    }
    if (index % SAVE_EVERY === SAVE_EVERY - 1) save(false);
    if (profileDelayMs > 0) await delay(profileDelayMs);
  }

  const roadCounts = new Map<string, number>();
  for (const complex of complexes) {
    const road = complexRoadAddress(complex);
    roadCounts.set(road, (roadCounts.get(road) ?? 0) + 1);
  }

  failures = 0;
  for (const [index, complex] of complexes.entries()) {
    if (!complex.profileCheckedAt) continue;
    const isSharedRoad = (roadCounts.get(complexRoadAddress(complex)) ?? 0) > 1;
    if (isSharedRoad) {
      // 같은 도로명주소를 쓰는 단지는 어느 쪽 출입구인지 확정할 수 없다.
      complexes[index] = {
        ...complex,
        coordinates: null,
        coordinateStatus: 'missing',
        coordinatesCheckedAt: today,
      };
      continue;
    }
    if (complex.coordinatesCheckedAt) continue;

    const located = await resolveApartmentCoordinates(complex, juso);
    if ('error' in located && located.error) {
      failures += 1;
      if (
        STOP_REASONS.has(located.error) ||
        failures >= MAX_CONSECUTIVE_FAILURES
      ) {
        return finish(located.error);
      }
    } else {
      failures = 0;
      complexes[index] = {
        ...complex,
        coordinates: located.coordinates,
        coordinateStatus: located.coordinateStatus,
        coordinatesCheckedAt: today,
      };
    }
    if (index % SAVE_EVERY === SAVE_EVERY - 1) save(false);
    if (coordinateDelayMs > 0) await delay(coordinateDelayMs);
  }

  return finish();
}
