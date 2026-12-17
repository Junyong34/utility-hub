/**
 * R1(마곡나루역 주변 · 서울 강서구 마곡동·방화동·가양동·공항동) 단지 목록(D1)·기본정보(D2)·실거래가(D3)·관리비(D4~D6)를
 * 수집해 data/apartments/magok-complexes.json에 저장한다.
 *
 * 실행:
 * - pnpm collect-apartments -- --coordinates-only (JUSO_SEARCH_KEY·JUSO_COORD_KEY)
 * - pnpm collect-apartments (.env가 있으면 읽는다)
 * - pnpm collect-apartments -- --backfill (미수집 D2 보완 + 최근 12개월 D3)
 * - pnpm collect-apartments -- --sales-only (기존 단지 유지 + 최근 12개월 D3만 갱신)
 * - pnpm collect-apartments -- --fees-only (기존 단지 유지 + D4~D6 관리비 참고 수집)
 * - pnpm collect-apartments -- --with-fees (D1~D3 + D4~D6 전체 수집)
 * - pnpm collect-apartments -- --skip-sales (D1/D2만 수집)
 *
 * 탐색 화면용 시군구별 단지·좌표 수집(data/apartments/districts/<코드>.json):
 * - pnpm collect-apartments -- --districts=11500,11470
 * - pnpm collect-apartments -- --all-districts (아직 끝나지 않은 전국 시군구만)
 *   한도 오류가 나면 저장하고 멈춘다. 같은 명령을 다시 실행하면 이어서 수집한다.
 * - --data-dir=<경로>: 공개 폴더 대신 다른 곳에 수집한다. 공개 전 매칭 점검에 쓴다.
 * - --profile-call-limit=<횟수>: 한 번 실행에서 기본정보(D2) 호출 상한(기본 3,000).
 *   화면의 주변시설 조회와 같은 하루 한도를 쓰므로 남겨 둔다. 다음 날 같은 명령으로 이어서 수집한다.
 * 필요 환경변수: DATA_GO_KR_SERVICE_KEY (Decoding 키, 로그·파일에 기록 금지)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  collectApartmentDistrict,
  listApartmentDistricts,
  refreshApartmentCoordinates,
  refreshApartmentData,
} from '../../modules/apartments/server.ts';
import { listRegionOptions } from '../../modules/housing-region/public.ts';

const outputPath = fileURLToPath(
  new URL('../../data/apartments/magok-complexes.json', import.meta.url)
);

/** 다른 지역을 불러도 풀리지 않는 오류 */
const STOP_REASONS = new Set(['quota', 'auth', 'missing-config']);

const args = new Set(process.argv.slice(2));
if (args.has('--coordinates-only')) {
  const coordinates = await refreshApartmentCoordinates(outputPath, {
    onlyMissing: args.has('--backfill'),
  });
  console.log('주소·좌표 수집', coordinates);
  process.exit(coordinates.ok ? 0 : 1);
}

const districtArg = [...args].find(arg => arg.startsWith('--districts='));
if (districtArg || args.has('--all-districts')) {
  const dataDirArg = [...args].find(arg => arg.startsWith('--data-dir='));
  const dataDir = dataDirArg
    ? path.resolve(dataDirArg.slice('--data-dir='.length))
    : fileURLToPath(
        new URL('../../data/apartments/districts', import.meta.url)
      );
  const published = new Set(
    listApartmentDistricts(dataDir).map(item => item.districtCode)
  );
  const districtCodes = districtArg
    ? districtArg.slice('--districts='.length).split(',').filter(Boolean)
    : listRegionOptions()
        .flatMap(sido => sido.districts.map(district => district.code))
        .filter(code => !published.has(code));
  const seeds = JSON.parse(readFileSync(outputPath, 'utf8')).complexes;
  const limitArg = [...args].find(arg =>
    arg.startsWith('--profile-call-limit=')
  );
  let remainingProfileCalls = limitArg
    ? Number(limitArg.slice('--profile-call-limit='.length))
    : 3_000;
  if (!Number.isInteger(remainingProfileCalls) || remainingProfileCalls < 0) {
    console.error('--profile-call-limit 는 0 이상의 정수여야 합니다.');
    process.exit(1);
  }

  for (const districtCode of districtCodes) {
    const collected = await collectApartmentDistrict({
      districtCode,
      dataDir,
      seeds,
      profileCallLimit: remainingProfileCalls,
      // 공급처의 일시 오류(5xx)가 수십 초 이어지는 일이 잦아 간격을 늘려 다시 시도한다.
      dataGoKr: { maxRetries: 5, retryDelayMs: 3_000 },
      juso: { maxRetries: 4, retryDelayMs: 3_000 },
    });
    console.log('시군구 단지 수집', collected);
    remainingProfileCalls -= collected.profileRequestCount;
    if (collected.budgetExhausted) {
      console.log(
        '기본정보 호출 상한에 닿아 멈췄습니다. 내일 같은 명령으로 이어서 수집하세요.'
      );
    }
    if (!collected.ok) {
      process.exitCode = 1;
      if (STOP_REASONS.has(collected.reason)) break;
    }
  }
  process.exit();
}

const onlyMissingD2 = args.has('--backfill');
const feesOnly = args.has('--fees-only');
const skipComplexRefresh = feesOnly || args.has('--sales-only');
const includeSales = !feesOnly && !args.has('--skip-sales');
const includeManagementFees = feesOnly || args.has('--with-fees');
const onlyMissingManagementFees = args.has('--fees-backfill');

const result = await refreshApartmentData({
  districtCode: '11500',
  regionLabel: '서울 강서구 마곡나루역 주변',
  legalDongs: ['마곡동', '방화동', '가양동', '공항동'],
  outputPath,
  onlyMissingD2,
  skipComplexRefresh,
  includeSales,
  includeManagementFees,
  onlyMissingManagementFees,
  salesMonthCount: 12,
  concurrency: 1,
  requestDelayMs: feesOnly ? 250 : 350,
  retryDelayMs: feesOnly ? 600 : 900,
  maxRetries: feesOnly ? 2 : 4,
});

if (!result.ok) {
  console.error('아파트 단지 수집 실패:', {
    reason: result.reason,
    requestCount: result.requestCount,
  });
  process.exitCode = 1;
} else {
  console.log('아파트 단지 수집 완료:', {
    complexCount: result.complexCount,
    profileFailures: result.profileFailures,
    facilityFailures: result.facilityFailures,
    salesMonthsFetched: result.salesMonthsFetched,
    salesMonthsFailed: result.salesMonthsFailed,
    salesTotalRows: result.salesTotalRows,
    salesMatchedRows: result.salesMatchedRows,
    salesUnmatchedRows: result.salesUnmatchedRows,
    salesCancelledRows: result.salesCancelledRows,
    complexesWithSales: result.complexesWithSales,
    complexesWithManagementFees: result.complexesWithManagementFees,
    managementFeePartialCount: result.managementFeePartialCount,
    managementFeeFailures: result.managementFeeFailures,
    requestCount: result.requestCount,
    asOfDate: result.asOfDate,
  });
}
