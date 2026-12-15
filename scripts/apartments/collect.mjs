/**
 * R1(마곡나루역 주변 · 서울 강서구 마곡동·방화동·가양동·공항동) 단지 목록(D1)·기본정보(D2)·실거래가(D3)·관리비(D4~D6)를
 * 수집해 data/apartments/magok-complexes.json에 저장한다.
 *
 * 실행:
 * - pnpm collect-apartments (.env가 있으면 읽는다)
 * - pnpm collect-apartments -- --backfill (미수집 D2 보완 + 최근 12개월 D3)
 * - pnpm collect-apartments -- --sales-only (기존 단지 유지 + 최근 12개월 D3만 갱신)
 * - pnpm collect-apartments -- --fees-only (기존 단지 유지 + D4~D6 관리비 참고 수집)
 * - pnpm collect-apartments -- --with-fees (D1~D3 + D4~D6 전체 수집)
 * - pnpm collect-apartments -- --skip-sales (D1/D2만 수집)
 * 필요 환경변수: DATA_GO_KR_SERVICE_KEY (Decoding 키, 로그·파일에 기록 금지)
 */
import { fileURLToPath } from 'node:url';

import { refreshApartmentData } from '../../modules/apartments/server.ts';

const outputPath = fileURLToPath(
  new URL('../../data/apartments/magok-complexes.json', import.meta.url)
);

const args = new Set(process.argv.slice(2));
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
