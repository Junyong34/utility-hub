import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRegionTree, searchRegions } from './region-picker.ts';

function entry(districtCode, name, count) {
  return {
    districtCode,
    regionLabel: '공급처 표기',
    complexCount: count,
    locatedCount: count,
    asOfDate: '2026-12-16',
    dongs: [{ name, count }],
  };
}

const districts = [
  entry('11680', '신사동', 5),
  entry('11380', '신사동', 19),
  entry('41135', '정자동', 7),
  entry('41570', '장기동', 1),
  entry('41830', '양평읍', 9),
];
test('공개한 일반구만 도시 아래 묶고 시와 군에는 바로 읍면동을 연결한다', () => {
  const tree = buildRegionTree(districts);
  const gg = tree.find(x => x.name === '경기');
  assert.equal(gg.total, 31);
  assert.deepEqual(
    gg.children.map(x => [x.name, x.children.map(y => y.name)]),
    [
      ['김포시', ['장기동']],
      ['성남시', ['분당구']],
      ['양평군', ['양평읍']],
    ]
  );
  assert.equal(gg.children[1].total, 3);
  assert.equal(gg.children[1].selection, undefined);
  assert.deepEqual(
    buildRegionTree(districts.slice(0, 2)).map(x => x.name),
    ['서울']
  );
});

test('동 이름이 같을 때 전체 경로와 서로 다른 조회 코드와 단지 수를 보여준다', () => {
  const tree = buildRegionTree(districts);
  assert.deepEqual(
    searchRegions(tree, 'ㅅㅅㄷ').map(x => [x.label, x.selection, x.count]),
    [
      ['서울 강남구 신사동', { districtCode: '11680', dong: '신사동' }, 5],
      ['서울 은평구 신사동', { districtCode: '11380', dong: '신사동' }, 19],
    ]
  );
  for (const query of ['분당', '성남 분당', 'ㅂㄷㄱ', '경기도 성남시 분당구']) {
    assert.deepEqual(searchRegions(tree, query)[0].selection, {
      districtCode: '41135',
      dong: 'all',
    });
  }
  assert.equal(searchRegions(tree, '중원구').length, 0);
  assert.equal(
    searchRegions(tree, '서울 강남 신사')[0].label,
    '서울 강남구 신사동'
  );
});

test('단지 수가 맞지 않거나 같은 코드를 두 번 받은 자료를 거부한다', () => {
  for (const invalid of [
    [districts[0], districts[0]],
    [{ ...districts[0], complexCount: 6 }],
    [entry('11680', ' ', 2)],
    [entry('99999', '마곡동', 2)],
  ]) {
    assert.throws(() => buildRegionTree(invalid));
  }
});

test('region label follows the administrative path instead of the supplier district name', async () => {
  const { buildRegionLabel } = await import('./district-directory.ts');
  assert.deepEqual(
    [
      buildRegionLabel('11500', '서울특별시', '강서구'),
      buildRegionLabel('41135', '경기도', '성남분당구'),
      buildRegionLabel('41570', '경기도', '김포시'),
      buildRegionLabel('99999', '경기도', '없는시'),
    ],
    ['서울 강서구', '경기 성남시 분당구', '경기 김포시', '경기 없는시']
  );
});
