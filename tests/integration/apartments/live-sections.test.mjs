import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  createLiveSectionReader,
  LiveSectionError,
} from '../../../modules/apartments/server.ts';

const NOW = new Date('2026-12-16T03:00:00Z');

function createDataDir(t) {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'zento-live-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  writeFileSync(
    path.join(dataDir, '11470.json'),
    JSON.stringify({
      schemaVersion: 1,
      districtCode: '11470',
      regionLabel: '서울 양천구',
      asOfDate: '2026-12-16',
      sourceLabel: '테스트',
      complete: true,
      complexes: [
        {
          id: 'kapt-A1',
          kaptCode: 'A1',
          name: '목동하나',
          districtCode: '11470',
          sidoName: '서울특별시',
          districtName: '양천구',
          legalDong: '목동',
          roadAddress: '서울특별시 양천구 목동로 10',
          jibunAddress: '서울특별시 양천구 목동 10',
          households: 100,
          coordinates: null,
          coordinateStatus: 'missing',
          previousAddresses: [],
          profileCheckedAt: '2026-12-16',
          coordinatesCheckedAt: '2026-12-16',
        },
      ],
    })
  );
  return dataDir;
}

/** Next.js 데이터 캐시처럼 성공한 값만 보관한다. */
function createMemoryCache() {
  const values = new Map();
  return async (key, _ttl, load) => {
    if (!values.has(key)) values.set(key, await load());
    return values.get(key);
  };
}

function createPublicApi({ failingMonths = [], status } = {}) {
  const requests = [];
  const fetchImpl = async input => {
    const url = new URL(String(input));
    requests.push(url.pathname);
    if (status) return new Response('', { status });
    const month = url.searchParams.get('DEAL_YMD');
    if (failingMonths.includes(month)) {
      return new Response('', { status: 500 });
    }
    const items =
      month === '202612'
        ? {
            item: [
              {
                sggCd: '11470',
                umdNm: '목동',
                aptNm: '목동하나',
                jibun: '10',
                roadNm: '목동로',
                roadNmBonbun: '00010',
                roadNmBubun: '00000',
                dealYear: 2026,
                dealMonth: 12,
                dealDay: 3,
                excluUseAr: 84.9,
                floor: 5,
                dealAmount: '120,000',
              },
            ],
          }
        : '';
    return Response.json({
      response: {
        header: { resultCode: '000' },
        body: { totalCount: month === '202612' ? 1 : 0, items },
      },
    });
  };
  return { requests, fetchImpl };
}

function createReader(t, api, now = () => NOW) {
  return createLiveSectionReader({
    cache: createMemoryCache(),
    dataDir: createDataDir(t),
    serviceKey: 'test-key',
    fetchImpl: api.fetchImpl,
    now,
  });
}

const SALES = { districtCode: '11470', complexId: 'kapt-A1', section: 'sales' };

test('지역 실거래가를 조회한 뒤 단지 실거래가를 펼치면 공공 API를 다시 부르지 않는다', async t => {
  const api = createPublicApi();
  const reader = createReader(t, api);

  const district = await reader.readDistrictSales('11470');
  assert.equal(
    district.salesById['kapt-A1'].recentSaleSummary.latestPriceWon,
    1_200_000_000
  );
  assert.equal(api.requests.length, 12);

  const section = await reader.readSection(SALES);
  assert.equal(section.cacheable, true);
  assert.equal(section.payload.sales.records.length, 1);
  assert.equal(section.payload.sales.records[0].priceWon, 1_200_000_000);
  assert.equal(api.requests.length, 12);
});

test('같은 자료를 동시에 요청해도 공공 API는 한 번씩만 부른다', async t => {
  const api = createPublicApi();
  const reader = createReader(t, api);
  await Promise.all([
    reader.readSection(SALES),
    reader.readSection(SALES),
    reader.readDistrictSales('11470'),
  ]);
  assert.equal(api.requests.length, 12);
});

test('일부 계약월을 받지 못하면 확인한 거래는 보여주되 브라우저에 보관하지 않는다', async t => {
  const reader = createReader(
    t,
    createPublicApi({ failingMonths: ['202606'] })
  );
  const { cacheable, payload } = await reader.readSection(SALES);
  assert.equal(cacheable, false);
  assert.equal(payload.sales.records.length, 1);
  assert.deepEqual(payload.sales.coverage.failedMonths, ['202606']);
});

test('한도 오류를 받으면 쉬는 동안 공공 API를 부르지 않고 시간이 지나면 다시 조회한다', async t => {
  let now = NOW;
  const limited = createPublicApi({ status: 429 });
  const healthy = createPublicApi();
  let active = limited;
  const reader = createReader(
    t,
    { fetchImpl: input => active.fetchImpl(input) },
    () => now
  );

  const isQuota = error =>
    error instanceof LiveSectionError && error.reason === 'quota';
  await assert.rejects(reader.readSection(SALES), isQuota);

  active = healthy;
  await assert.rejects(reader.readSection(SALES), isQuota);
  assert.equal(healthy.requests.length, 0);

  now = new Date(NOW.getTime() + 11 * 60 * 1000);
  const { payload } = await reader.readSection(SALES);
  assert.equal(payload.sales.records.length, 1);
});

test('공개하지 않은 지역이나 없는 단지는 공공 API를 부르지 않고 거절한다', async t => {
  const api = createPublicApi();
  const reader = createReader(t, api);
  const isNotFound = error =>
    error instanceof LiveSectionError && error.reason === 'not-found';

  await assert.rejects(reader.readDistrictSales('41135'), isNotFound);
  await assert.rejects(
    reader.readSection({ ...SALES, complexId: 'kapt-ZZ' }),
    isNotFound
  );
  assert.equal(api.requests.length, 0);
});
