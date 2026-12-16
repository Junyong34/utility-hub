import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveApartmentCoordinates,
  refreshApartmentCoordinates,
  searchApartments,
} from '../../../modules/apartments/server.ts';

const complex = {
  name: '같은아파트',
  roadAddress: '서울특별시 강서구 허준로 47',
  legalDong: '가양동',
  districtCode: '11500',
};
const address = {
  roadAddrPart1: complex.roadAddress,
  emdNm: '가양동',
  admCd: '1150010400',
  rnMgtSn: '115003115001',
  udrtYn: '0',
  buldMnnm: '47',
  buldSlno: '0',
  bdMgtSn: '1150010400114610000000001',
  bdNm: complex.name,
};
const point = { ...address, entX: '953593.3961', entY: '1948522.92' };
function options(addresses, points) {
  return {
    jusoSearchKey: 'search',
    jusoCoordKey: 'coord',
    fetchImpl: async url => {
      const search = url.pathname.endsWith('/addrLinkApi.do');
      const rows = search ? addresses : points;
      if (
        url.searchParams.get('confmKey') !== (search ? 'search' : 'coord') ||
        (!search && url.searchParams.get('admCd') !== address.admCd)
      )
        return new Response('', { status: 403 });
      return Response.json({
        results: {
          common: { errorCode: '0', totalCount: String(rows.length) },
          juso: rows,
        },
      });
    },
  };
}
function resolve(a, p) {
  return resolveApartmentCoordinates(complex, options(a, p));
}
test('서울 도로명 앞에 단지의 법정동이 들어 있어도 같은 출입구를 표시한다', async () => {
  const result = await resolveApartmentCoordinates(
    { ...complex, roadAddress: '서울특별시 강서구 가양동 허준로 47' },
    options([address], [point])
  );
  assert.deepEqual(result, await resolve([address], [point]));
});

test('서울 도로명 앞에 다른 법정동이 적혀 있으면 핀을 표시하지 않는다', async () => {
  const result = await resolveApartmentCoordinates(
    { ...complex, roadAddress: '서울특별시 강서구 등촌동 허준로 47' },
    options([address], [point])
  );
  assert.deepEqual(result, { coordinateStatus: 'missing', coordinates: null });
});

test('법정동 표기만 다른 같은 도로명주소에 두 단지가 있으면 모두 핀을 보류한다', async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'zento-shared-road-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const datasetPath = path.join(dir, 'apartments.json');
  writeFileSync(
    datasetPath,
    JSON.stringify({
      schemaVersion: 1,
      complexes: [
        complex,
        {
          ...complex,
          name: '다른아파트',
          roadAddress: '서울특별시 강서구 가양동 허준로 47',
        },
      ],
    })
  );
  assert.deepEqual(
    await refreshApartmentCoordinates(datasetPath, options([address], [point])),
    { ok: true, verified: 0, missing: 2 }
  );
});

test('동명 타 지역을 제외하고 동일 출입구의 UTM-K 동·북 좌표를 WGS84로 한 번 연결한다', async () => {
  const result = await resolve(
    [{ ...address, admCd: '1100010100' }, address],
    [point, point]
  );
  assert.equal(result.coordinateStatus, 'verified');
  assert.ok(Math.abs(result.coordinates.lat - 37.53497) < 0.001);
  assert.ok(Math.abs(result.coordinates.lng - 126.9748) < 0.001);
});
for (const [reason, addresses, points] of [
  ['주소 없음', [], [point]],
  ['동 변경', [{ ...address, emdNm: '방화동' }], [point]],
  [
    '건물번호 불일치',
    [address],
    [{ ...point, bdMgtSn: '1150010400114610000000002' }],
  ],
  ['축 반전', [address], [{ ...point, entX: point.entY, entY: point.entX }]],
  ['다른 출입구', [address], [point, { ...point, entX: '953500' }]],
  [
    '복수 건물',
    [address, { ...address, bdMgtSn: '1150010400114610000000002' }],
    [point],
  ],
])
  test(reason + '이면 핀을 표시하지 않는다', async () => {
    const { coordinates, coordinateStatus } = await resolve(addresses, points);
    assert.deepEqual(
      { coordinates, coordinateStatus },
      { coordinateStatus: 'missing', coordinates: null }
    );
  });
test('수집한 좌표는 검색에 반영되고 인증 실패 시 기존 파일을 보존한다', async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'zento-juso-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const datasetPath = path.join(dir, 'apartments.json');
  const data = JSON.parse(
    readFileSync(
      new URL('../../../data/apartments/magok-complexes.json', import.meta.url),
      'utf8'
    )
  );
  data.complexes = [
    {
      ...data.complexes[0],
      ...complex,
      coordinates: null,
      coordinateStatus: 'missing',
    },
  ];
  writeFileSync(datasetPath, JSON.stringify(data));
  await refreshApartmentCoordinates(datasetPath, options([address], [point]));
  const result = await searchApartments({ datasetPath });
  assert.equal(result.complexes[0].coordinateStatus, 'verified');
  const saved = readFileSync(datasetPath, 'utf8');
  await refreshApartmentCoordinates(datasetPath, {
    ...options([], []),
    fetchImpl: async () => new Response('', { status: 403 }),
  });
  assert.equal(readFileSync(datasetPath, 'utf8'), saved);
});

test('패딩만 생략된 좌표 승인키를 같은 바이트의 표준 Base64로 보낸다', async () => {
  const result = await resolveApartmentCoordinates(complex, {
    ...options([address], [point]),
    jusoCoordKey: 'Y29vcmQ',
    fetchImpl: async url => {
      const isSearch = url.pathname.endsWith('/addrLinkApi.do');
      if (!isSearch && url.searchParams.get('confmKey') !== 'Y29vcmQ=')
        return new Response('', { status: 403 });
      return Response.json({
        results: {
          common: { errorCode: '0', totalCount: '1' },
          juso: [isSearch ? address : point],
        },
      });
    },
  });
  assert.equal(result.coordinateStatus, 'verified');
});
test('도로명주소가 같은 건물 전체가 일치하고 출입구 차이가 0.5m 이내면 하나의 핀을 연결한다', async () => {
  const bdMgtSn = '1150010400114610000000002';
  const result = await resolve(
    [address, { ...address, bdMgtSn }],
    [point, { ...point, bdMgtSn, entX: '953593.5' }]
  );
  assert.equal(result.coordinateStatus, 'verified');
});
test('단기 호출 제한을 일반 장애와 구분한다', async () => {
  const result = await resolveApartmentCoordinates(complex, {
    ...options([], []),
    fetchImpl: async () =>
      Response.json({ results: { common: { errorCode: 'E0007' } } }),
  });
  assert.equal(result.error, 'quota');
});
test('검토한 방화동 단지는 현행 마곡동 지번·건물명과 도로명이 모두 맞을 때만 연결한다', async () => {
  const target = {
    ...complex,
    id: 'kapt-A15722001',
    name: '마곡삼성',
    legalDong: '방화동',
    roadAddress: '서울특별시 강서구 방화대로34길 113',
    jibunAddress: '서울특별시 강서구 방화동 857 마곡삼성',
  };
  const current = {
    ...address,
    roadAddrPart1: target.roadAddress,
    emdNm: '마곡동',
    bdNm: '마곡삼성아파트',
    jibunAddr: '서울특별시 강서구 마곡동 1478 마곡삼성아파트',
  };
  const result = await resolveApartmentCoordinates(
    target,
    options([current], [point])
  );
  assert.equal(result.coordinateStatus, 'verified');
  const mismatch = await resolveApartmentCoordinates(
    target,
    options([{ ...current, bdNm: '다른아파트' }], [point])
  );
  assert.equal(mismatch.coordinateStatus, 'missing');
});
