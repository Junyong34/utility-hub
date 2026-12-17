/**
 * 수집한 시군구 단지에 최근 12개월 실거래(D3)를 연결해 보고 연결률과 미연결 거래를 출력한다.
 * 새 지역을 공개하기 전과 매칭 규칙을 바꾼 뒤에 실행한다. 파일은 바꾸지 않는다.
 *
 * 실행:
 * - pnpm report-apartment-sales -- --published (공개한 시군구 전체)
 * - pnpm report-apartment-sales -- --districts=41135,41570 --data-dir=<시군구 파일 경로>
 * - --out=<경로> 를 붙이면 지역별 결과를 JSON으로 저장한다.
 * 필요 환경변수: DATA_GO_KR_SERVICE_KEY. 지역마다 실거래 API를 12회 이상 호출한다.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  DEFAULT_DISTRICT_DATA_DIR,
  listApartmentDistricts,
  reportSalesMatch,
} from '../../modules/apartments/server.ts';

const args = process.argv.slice(2);
const option = name =>
  args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

const dataDir = option('data-dir')
  ? path.resolve(option('data-dir'))
  : DEFAULT_DISTRICT_DATA_DIR;
const districtCodes = args.includes('--published')
  ? listApartmentDistricts(dataDir).map(item => item.districtCode)
  : (option('districts') ?? '').split(',').filter(Boolean);
if (districtCodes.length === 0) {
  console.error('--districts=<코드,...> 또는 --published 를 지정하세요.');
  process.exit(1);
}

const percent = value => `${(value * 100).toFixed(1)}%`;
const reports = [];
for (const districtCode of districtCodes) {
  const report = await reportSalesMatch({
    districtCode,
    dataDir,
    // 공급처의 일시 오류가 수십 초 이어지는 일이 있어 수집기와 같은 간격으로 다시 시도한다.
    dataGoKr: { maxRetries: 5, retryDelayMs: 3_000 },
  });
  if (!report) {
    console.error(`${districtCode}: 시군구 파일 없음`);
    process.exitCode = 1;
    continue;
  }
  reports.push(report);
  console.log(
    [
      report.districtCode,
      report.regionLabel,
      `단지 ${report.complexCount}`,
      `거래 ${report.totalRows}`,
      `연결 ${percent(report.matchRate)}`,
      `거래 없는 단지 ${report.complexesWithoutSales.length}`,
      report.failedMonths.length
        ? `실패 월 ${report.failedMonths.join(',')}`
        : '',
    ]
      .filter(Boolean)
      .join(' · ')
  );
  for (const sample of report.unmatchedSamples.slice(0, 5)) {
    console.log(
      `  미연결 ${sample.count}건 · ${sample.legalDongName} ${sample.aptName} · ${sample.roadAddress ?? sample.jibun ?? '주소 없음'}`
    );
  }
}

if (reports.length > 1) {
  const rates = reports.map(report => report.matchRate).sort((a, b) => a - b);
  const total = reports.reduce(
    (sum, report) => ({
      matched: sum.matched + report.matchedRows,
      rows: sum.rows + report.matchedRows + report.unmatchedRows,
    }),
    { matched: 0, rows: 0 }
  );
  console.log(
    `요약 · ${reports.length}곳 · 전체 연결 ${percent(total.matched / total.rows)} · 지역 중앙값 ${percent(rates[Math.floor(rates.length / 2)])} · 최저 ${percent(rates[0])}`
  );
}

const out = option('out');
if (out) {
  writeFileSync(path.resolve(out), `${JSON.stringify(reports, null, 2)}\n`);
}
