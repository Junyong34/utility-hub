import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  collectApartmentDistrict,
  getApartmentDetail,
  listApartmentDistricts,
  searchApartments,
} from '../../../modules/apartments/server.ts';
import { listRegionOptions } from '../../../modules/housing-region/public.ts';

test('서울 모든 자치구를 선택하면 해당 구의 법정동과 단지를 검색할 수 있다', async () => {
  const seoul = listRegionOptions().find(region => region.code === '11');
  const published = listApartmentDistricts();
  for (const { code, name } of seoul.districts) {
    const district = published.find(item => item.districtCode === code);
    assert.equal(district?.regionLabel, `서울 ${name}`);
    const result = await searchApartments({ districtCode: code });
    assert.ok(result.complexes.length > 0, name);
    assert.equal(result.complexes.length, district.complexCount, name);
    const groups = Object.groupBy(result.complexes, item => item.legalDong);
    assert.deepEqual(
      district.dongs,
      Object.keys(groups)
        .sort((a, b) => a.localeCompare(b, 'ko'))
        .map(name => ({ name, count: groups[name].length }))
    );
    assert.ok(
      result.complexes.every(
        item => item.districtCode === code && item.legalDong.trim()
      ),
      name
    );
  }
});

const COMPLEXES = {
  A1: { name: '목동하나', number: 10, easting: 946000 },
  A2: { name: '목동둘', number: 20, easting: 946500 },
};

function createFakeApis({ quotaAfterProfiles = Infinity } = {}) {
  const calls = { profile: [], address: 0 };
  const body = value =>
    Response.json({ response: { header: { resultCode: '00' }, body: value } });

  const dataGoKr = {
    serviceKey: 'test-key',
    maxRetries: 0,
    fetchImpl: async input => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('getSigunguAptList4')) {
        return body({
          totalCount: 2,
          items: Object.entries(COMPLEXES).map(([kaptCode, item]) => ({
            kaptCode,
            kaptName: item.name,
            bjdCode: '1147010200',
            as1: '서울특별시',
            as2: '양천구',
            as3: '목동',
          })),
        });
      }
      const kaptCode = url.searchParams.get('kaptCode');
      if (calls.profile.length >= quotaAfterProfiles) {
        return new Response('', { status: 429 });
      }
      calls.profile.push(kaptCode);
      const item = COMPLEXES[kaptCode];
      return body({
        item: {
          kaptCode,
          kaptName: item.name,
          kaptAddr: `서울특별시 양천구 목동 ${item.number}`,
          doroJuso: `서울특별시 양천구 목동로 ${item.number}`,
          bjdCode: '1147010200',
          kaptdaCnt: 500,
          kaptUsedate: '20000101',
        },
      });
    },
  };

  const juso = {
    jusoSearchKey: 'search',
    jusoCoordKey: 'coord',
    maxRetries: 0,
    fetchImpl: async input => {
      calls.address += 1;
      const url = new URL(String(input));
      const isSearch = url.pathname.endsWith('/addrLinkApi.do');
      const number = Number(
        isSearch
          ? url.searchParams.get('keyword').split(' ').at(-1)
          : url.searchParams.get('buldMnnm')
      );
      const item = Object.values(COMPLEXES).find(c => c.number === number);
      const row = {
        bdMgtSn: `11470102001${String(number).padStart(14, '0')}`,
        roadAddrPart1: `서울특별시 양천구 목동로 ${number}`,
        emdNm: '목동',
        admCd: '1147010200',
        rnMgtSn: '114703114001',
        udrtYn: '0',
        buldMnnm: String(number),
        buldSlno: '0',
        entX: String(item.easting),
        entY: '1948000',
      };
      return Response.json({
        results: { common: { errorCode: '0', totalCount: '1' }, juso: [row] },
      });
    },
  };
  return { calls, dataGoKr, juso };
}

function collect(dataDir, apis, extra = {}) {
  return collectApartmentDistrict({
    ...extra,
    districtCode: '11470',
    dataDir,
    now: new Date('2026-12-16T03:00:00Z'),
    profileDelayMs: 0,
    coordinateDelayMs: 0,
    dataGoKr: apis.dataGoKr,
    juso: apis.juso,
  });
}

function tempDir(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zento-districts-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('수집을 마친 시군구는 거래·관리비를 조회하지 않은 상태로 목록과 좌표를 제공한다', async t => {
  const dataDir = tempDir(t);
  const result = await collect(dataDir, createFakeApis());
  assert.equal(result.ok, true);

  assert.deepEqual(listApartmentDistricts(dataDir), [
    {
      districtCode: '11470',
      regionLabel: '서울 양천구',
      asOfDate: '2026-12-16',
      complexCount: 2,
      locatedCount: 2,
      dongs: [{ name: '목동', count: 2 }],
    },
  ]);

  const options = { allowSampleData: false, districtDataDir: dataDir };
  const search = await searchApartments({
    ...options,
    districtCode: '11470',
    query: '목동둘',
  });
  assert.equal(search.mode, 'collected');
  assert.equal(search.regionLabel, '서울 양천구');
  assert.equal(search.complexes.length, 1);
  assert.equal(search.complexes[0].coordinateStatus, 'verified');
  assert.equal(search.complexes[0].saleStatus, 'deferred');
  assert.equal(search.complexes[0].salesHasCompleteBaseline, false);

  const detail = await getApartmentDetail('kapt-A2', {
    ...options,
    districtCode: '11470',
  });
  assert.deepEqual(
    [
      detail.complex.sales.status,
      detail.complex.managementFee.status,
      detail.complex.facilities.status,
    ],
    ['deferred', 'deferred', 'deferred']
  );
});

test('한도 오류로 멈춘 시군구는 공개하지 않고, 다시 실행하면 남은 단지만 조회한다', async t => {
  const dataDir = tempDir(t);
  const stopped = await collect(
    dataDir,
    createFakeApis({ quotaAfterProfiles: 1 })
  );
  assert.equal(stopped.ok, false);
  assert.equal(stopped.reason, 'quota');
  assert.equal(stopped.profileCount, 1);
  assert.deepEqual(listApartmentDistricts(dataDir), []);

  const unavailable = await searchApartments({
    allowSampleData: false,
    districtDataDir: dataDir,
    districtCode: '11470',
  });
  assert.equal(unavailable.mode, 'unavailable');

  const saved = JSON.parse(
    readFileSync(path.join(dataDir, '11470.json'), 'utf8')
  );
  const done = saved.complexes.find(item => item.profileCheckedAt).kaptCode;

  const resumed = createFakeApis();
  const result = await collect(dataDir, resumed);
  assert.equal(result.ok, true);
  assert.equal(result.locatedCount, 2);
  assert.deepEqual(
    resumed.calls.profile,
    ['A1', 'A2'].filter(code => code !== done)
  );
});

test('기본정보 호출 상한에 닿으면 공개하지 않고 멈추며, 다음 실행은 남은 단지만 조회한다', async t => {
  const dataDir = tempDir(t);
  const first = createFakeApis();
  const stopped = await collect(dataDir, first, { profileCallLimit: 1 });
  assert.deepEqual(
    {
      ok: stopped.ok,
      budgetExhausted: stopped.budgetExhausted,
      profileCount: stopped.profileCount,
      profileRequestCount: stopped.profileRequestCount,
      profileCalls: first.calls.profile.length,
      published: listApartmentDistricts(dataDir).length,
    },
    {
      ok: false,
      budgetExhausted: true,
      profileCount: 1,
      profileRequestCount: 1,
      profileCalls: 1,
      published: 0,
    }
  );

  const resumed = createFakeApis();
  const result = await collect(dataDir, resumed, { profileCallLimit: 1 });
  assert.equal(result.ok, true);
  assert.equal(result.profileRequestCount, 1);
  assert.deepEqual(resumed.calls.profile, [
    ['A1', 'A2'].find(code => code !== first.calls.profile[0]),
  ]);
});

test('구로구 목록에서 확인된 시험 단지만 제외하고 기본정보가 없는 일반 단지는 유지한다', async t => {
  const dataDir = tempDir(t);
  const districtCode = '11530';
  const items = [
    ['A10019934', '테슽002'],
    ['A10020277', '테스트'],
    ['A3', '오류동아파트'],
  ].map(([kaptCode, kaptName]) => ({
    kaptCode,
    kaptName,
    bjdCode: '1153010800',
    as1: '서울특별시',
    as2: '구로구',
    as3: '오류동',
  }));
  await collectApartmentDistrict({
    districtCode,
    dataDir,
    profileDelayMs: 0,
    dataGoKr: {
      serviceKey: 'test-key',
      maxRetries: 0,
      fetchImpl: async url =>
        Response.json({
          response: {
            header: { resultCode: '00' },
            body: url.pathname.endsWith('getSigunguAptList4')
              ? { totalCount: items.length, items }
              : {},
          },
        }),
    },
  });
  const result = await searchApartments({
    districtDataDir: dataDir,
    districtCode,
  });
  assert.deepEqual(
    result.complexes.map(item => item.name),
    ['오류동아파트']
  );
});

test('시군구 코드가 아닌 값으로는 파일을 읽지 않는다', async t => {
  const response = await searchApartments({
    allowSampleData: false,
    districtDataDir: tempDir(t),
    districtCode: '../index',
  });
  assert.equal(response.mode, 'unavailable');
});
