import assert from 'node:assert/strict';
import test from 'node:test';

import {
  parseInventoryDraft,
  serializeInventoryDraft,
} from './inventory-draft.ts';
import { T01_DRAFT, T13_DRAFT } from './test-fixtures.ts';

const [ROW, OTHER_ROW] = T01_DRAFT.rows;
const PART = {
  id: 'half',
  label: '반쪽',
  size: { widthMm: 500, depthMm: 1000, heightMm: 1000 },
  sizeBasis: 'body',
  paddingMm: { widthMm: 0, depthMm: 10, heightMm: 20 },
  quantity: 2,
  weightGrams: null,
  topLoad: { kind: 'max', grams: 5000 },
  orientations: ['dwh', 'wdh'],
};
const CORRUPT = { ok: false, reason: 'corrupt' };

const parse = value => parseInventoryDraft(JSON.stringify(value));
const withRow = overrides => ({
  ...T01_DRAFT,
  rows: [{ ...ROW, ...overrides }, OTHER_ROW],
});

test('저장한 입력을 다시 읽으면 원래 값과 같다', () => {
  const drafts = [
    T01_DRAFT,
    T13_DRAFT,
    { ...withRow({ parts: [PART] }), pinnedCombinationId: 'a-b' },
    { ...T01_DRAFT, rows: [], excludedByRowId: {}, boxState: 'unknown' },
  ];

  for (const draft of drafts) {
    assert.deepEqual(parseInventoryDraft(serializeInventoryDraft(draft)), {
      ok: true,
      draft,
    });
  }
});

test('데이터 버전이 달라도 입력을 보존한다', () => {
  const draft = { ...T01_DRAFT, dataVersion: 'older-data' };

  assert.deepEqual(parse(draft), { ok: true, draft });
});

test('모르는 필드와 없는 행의 제외 값은 버린다', () => {
  const stored = {
    ...withRow({ note: '메모', size: { ...ROW.size, unit: 'cm' } }),
    camera: 'top',
    excludedByRowId: { 'row-1': 1, 'deleted-row': -5 },
  };

  assert.deepEqual(parse(stored), { ok: true, draft: T01_DRAFT });
});

test('버전 1 초안은 미측정 목록이 빈 버전 2로 읽고 기존 값을 그대로 보존한다', () => {
  const v1 = { ...T01_DRAFT, version: 1, pinnedCombinationId: '1t' };
  delete v1.unmeasured;

  assert.deepEqual(parse(v1), {
    ok: true,
    draft: {
      ...T01_DRAFT,
      version: 2,
      pinnedCombinationId: '1t',
      unmeasured: [],
    },
  });
});

test('다른 숫자 버전은 손상과 구분해 알린다', () => {
  const unsupported = { ok: false, reason: 'unsupported-version' };

  assert.deepEqual(parse({ version: 3, anything: true }), unsupported);
  assert.deepEqual(parse({ ...T01_DRAFT, version: 0 }), unsupported);
  assert.deepEqual(parse({ ...T01_DRAFT, version: '2' }), CORRUPT);
});

test('미측정 목록을 저장했다 읽으면 원래 값과 같다', () => {
  const draft = {
    ...T01_DRAFT,
    unmeasured: [
      {
        id: 'um-1',
        spaceId: 'small-bedroom',
        itemId: 'monitor',
        name: '모니터',
        quantity: 2,
      },
      {
        id: 'um-2',
        spaceId: 'kids-room',
        itemId: 'stroller',
        name: '유모차',
        quantity: 1,
      },
    ],
  };

  assert.deepEqual(parseInventoryDraft(serializeInventoryDraft(draft)), {
    ok: true,
    draft,
  });
});

test('잘못된 미측정 항목은 손상된 입력으로 알린다', () => {
  const base = {
    id: 'um-1',
    spaceId: 'kids-room',
    itemId: 'stroller',
    name: '유모차',
    quantity: 1,
  };
  for (const bad of [
    { ...base, id: 'row-1' }, // rows와 중복 ID
    { ...base, name: '   ' },
    { ...base, name: '가'.repeat(41) },
    { ...base, quantity: 0 },
    { ...base, quantity: 201 },
    { ...base, spaceId: 'garage' },
  ]) {
    assert.deepEqual(parse({ ...T01_DRAFT, unmeasured: [bad] }), CORRUPT);
  }
});

const corruptDrafts = {
  '배열인 초안': [],
  'null인 초안': null,
  '버전이 없는 초안': { ...T01_DRAFT, version: undefined },
  '데이터 버전이 없는 초안': { ...T01_DRAFT, dataVersion: undefined },
  '행 목록이 배열이 아닌 초안': { ...T01_DRAFT, rows: {} },
  '행이 객체가 아닌 초안': { ...T01_DRAFT, rows: [null] },
  '모르는 잔짐 상태': { ...T01_DRAFT, boxState: 'maybe' },
  '제외 수량이 배열인 초안': { ...T01_DRAFT, excludedByRowId: [] },
  '제외 수량이 문자열인 초안': {
    ...T01_DRAFT,
    excludedByRowId: { 'row-1': '1' },
  },
  '원래 수량을 넘은 제외 수량': {
    ...T01_DRAFT,
    excludedByRowId: { 'row-1': 3 },
  },
  '선택 차량이 숫자인 초안': { ...T01_DRAFT, pinnedCombinationId: 1 },
  '중복된 행 ID': withRow({ id: OTHER_ROW.id }),
  '빈 행 ID': withRow({ id: '' }),
  '모르는 행 종류': withRow({ kind: 'pet' }),
  '모르는 공간': withRow({ spaceId: 'garage' }),
  '필드가 빠진 행': withRow({ weightGrams: undefined }),
  '문자열 치수': withRow({ size: { ...ROW.size, widthMm: '1000' } }),
  '범위를 넘은 치수': withRow({ size: { ...ROW.size, widthMm: 10_001 } }),
  '소수 수량': withRow({ quantity: 1.5 }),
  '0인 중량': withRow({ weightGrams: 0 }),
  '하중이 빠진 상부 적재': withRow({ topLoad: { kind: 'max' } }),
  '모르는 자세': withRow({ orientations: ['wdh', 'xyz'] }),
  '문자열 별도 운송 여부': withRow({ separateTransport: 'false' }),
  '문자열 폐기 예정 여부': withRow({ disposalPlanned: 'true' }),
  '별도 운송과 폐기 예정 동시 설정': withRow({
    separateTransport: true,
    disposalPlanned: true,
  }),
  '중복된 부품 ID': withRow({ parts: [PART, PART] }),
};

for (const [name, value] of Object.entries(corruptDrafts)) {
  test(`${name}은(는) 손상된 입력으로 알린다`, () => {
    assert.deepEqual(parse(value), CORRUPT);
  });
}

test('JSON이 아닌 문자열은 손상된 입력으로 알린다', () => {
  assert.deepEqual(parseInventoryDraft(''), CORRUPT);
  assert.deepEqual(parseInventoryDraft('{"version":1'), CORRUPT);
});

test('규격을 채우지 않은 별도 운송 행이 있어도 입력을 읽는다', () => {
  const draft = {
    ...withRow({
      name: '',
      size: { widthMm: 0, depthMm: 0, heightMm: 0 },
      quantity: 0,
      orientations: [],
      separateTransport: true,
    }),
    excludedByRowId: { 'row-1': 1 },
  };

  assert.deepEqual(parse(draft), { ok: true, draft });
});

test('폐기 예정 플래그는 true일 때만 보존하고 복원한다', () => {
  const draft = withRow({ disposalPlanned: true });
  assert.deepEqual(parseInventoryDraft(serializeInventoryDraft(draft)), {
    ok: true,
    draft,
  });

  const falseDraft = withRow({ disposalPlanned: false });
  assert.deepEqual(parse(falseDraft), { ok: true, draft: T01_DRAFT });
});

test('전체 수량이 500개를 넘은 입력도 고칠 수 있게 읽는다', () => {
  const draft = {
    ...T01_DRAFT,
    rows: ['a', 'b', 'c'].map(id => ({ ...ROW, id, quantity: 200 })),
    excludedByRowId: {},
  };

  assert.deepEqual(parse(draft), { ok: true, draft });
});
