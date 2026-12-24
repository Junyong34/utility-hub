import assert from 'node:assert/strict';
import test from 'node:test';

import { estimateMovingTruck } from './estimate.ts';
import { normalizeInventory } from './inventory.ts';
import {
  FIXTURE_DATA,
  T01_DRAFT,
  T01_ORIGINAL_UNITS,
  T01_REDUCED_UNITS,
  T01_REQUEST,
  T13_DRAFT,
  T13_UNITS,
} from './test-fixtures.ts';

const CUBE_ROW = T01_DRAFT.rows[1];
const BOX_ROW = T13_DRAFT.rows[0];
const size = (widthMm, depthMm, heightMm) => ({ widthMm, depthMm, heightMm });

const HALF_CUBE = {
  id: 'half',
  label: '반쪽',
  size: size(500, 1000, 1000),
  sizeBasis: 'packed',
  paddingMm: null,
  quantity: 2,
  weightGrams: 75_000,
  topLoad: { kind: 'forbidden' },
  orientations: ['wdh', 'dwh'],
};

function draftOf(rows, overrides = {}) {
  return { ...T01_DRAFT, rows, excludedByRowId: {}, ...overrides };
}

function normalize(
  rows,
  { data = FIXTURE_DATA, plan = 'original', ...rest } = {}
) {
  return normalizeInventory(draftOf(rows, rest), data, plan);
}

function unitsOf(rows, options) {
  const result = normalize(rows, options);
  assert.equal(result.ok, true, JSON.stringify(result));
  return result.units;
}

function issuesOf(rows, options) {
  const result = normalize(rows, options);
  assert.equal(result.ok, false);
  return result.issues;
}

/** 정육면체 규격과 추정값만 바꾼 자료. */
function dataWithCube(variant, estimate) {
  const [cube, ...otherItems] = FIXTURE_DATA.items;
  return {
    ...FIXTURE_DATA,
    items: [
      { ...cube, variants: [{ ...cube.variants[0], ...variant }] },
      ...otherItems,
    ],
    estimates: estimate
      ? [
          {
            variantId: 'fixture-cube-1000',
            weight: null,
            stacking: null,
            paddingMm: null,
            sources: [],
            ...estimate,
          },
        ]
      : [],
  };
}

function dataWithBox(variant) {
  return {
    ...FIXTURE_DATA,
    boxPresets: [{ ...FIXTURE_DATA.boxPresets[0], ...variant }],
  };
}

test('T01 원본은 행별 개체를 모두 펼치고 비교안은 뒤 순번부터 뺀다', () => {
  const empty = {
    ok: true,
    bundleWeightFloors: [],
    separateRowIds: [],
    boxesUnknown: false,
  };

  assert.deepEqual(normalizeInventory(T01_DRAFT, FIXTURE_DATA, 'original'), {
    ...empty,
    units: T01_ORIGINAL_UNITS,
  });
  assert.deepEqual(normalizeInventory(T01_DRAFT, FIXTURE_DATA, 'reduced'), {
    ...empty,
    units: T01_REDUCED_UNITS,
  });
});

test('같은 입력을 반복 변환해도 결과가 같고 입력은 바뀌지 않는다', () => {
  const draft = draftOf([{ ...CUBE_ROW, parts: [HALF_CUBE] }, BOX_ROW], {
    boxState: 'entered',
    excludedByRowId: { 'box-1': 1 },
  });
  const before = structuredClone(draft);

  const first = normalizeInventory(draft, FIXTURE_DATA, 'reduced');
  const second = normalizeInventory(draft, FIXTURE_DATA, 'reduced');

  assert.deepEqual(second, first);
  assert.deepEqual(draft, before);
});

test('없는 행의 제외 값은 무시하고 전부 제외하면 단위가 남지 않는다', () => {
  assert.deepEqual(
    unitsOf([CUBE_ROW], {
      plan: 'reduced',
      excludedByRowId: { 'row-2': 1, 'deleted-row': -3 },
    }),
    []
  );
});

// ---- 분해 ----

test('T06 분해한 짐은 원본 없이 부품으로만 나가고 부피와 부품별 중량을 유지한다', () => {
  const result = normalize([{ ...CUBE_ROW, parts: [HALF_CUBE] }]);
  const part = index => ({
    id: `row-2:0:${index}`,
    rowId: 'row-2',
    partId: 'half',
    itemId: 'fixture-cube',
    label: '가상 정육면체 · 반쪽',
    packedSize: size(500, 1000, 1000),
    padding: 'included',
    weight: { kind: 'known', grams: 75_000 },
    stacking: { kind: 'forbidden' },
    orientations: ['wdh', 'dwh'],
    requiresSpecialist: false,
  });

  assert.deepEqual(result, {
    ok: true,
    units: [part(0), part(1)],
    bundleWeightFloors: [],
    separateRowIds: [],
    boxesUnknown: false,
  });
});

test('부품 중량을 하나라도 모르면 확인된 총중량을 개체마다 한 번 하한으로 남긴다', () => {
  const lid = { ...HALF_CUBE, id: 'lid', quantity: 1, weightGrams: null };
  const result = normalize([
    { ...CUBE_ROW, quantity: 2, parts: [HALF_CUBE, lid] },
  ]);

  assert.deepEqual(
    result.units.map(unit => [unit.id, unit.partId, unit.weight.kind]),
    [
      ['row-2:0:0', 'half', 'known'],
      ['row-2:0:1', 'half', 'known'],
      ['row-2:0:2', 'lid', 'unknown'],
      ['row-2:1:0', 'half', 'known'],
      ['row-2:1:1', 'half', 'known'],
      ['row-2:1:2', 'lid', 'unknown'],
    ]
  );
  assert.deepEqual(result.bundleWeightFloors, [
    { unitIds: ['row-2:0:0', 'row-2:0:1', 'row-2:0:2'], grams: 150_000 },
    { unitIds: ['row-2:1:0', 'row-2:1:1', 'row-2:1:2'], grams: 150_000 },
  ]);
});

test('사용자 총중량이 없으면 확인된 규격 중량을 묶음 하한으로 쓴다', () => {
  const result = normalize(
    [
      {
        ...CUBE_ROW,
        weightGrams: null,
        parts: [{ ...HALF_CUBE, weightGrams: null }],
      },
    ],
    { data: dataWithCube({ weightGrams: 140_000 }) }
  );

  assert.deepEqual(result.bundleWeightFloors, [
    { unitIds: ['row-2:0:0', 'row-2:0:1'], grams: 140_000 },
  ]);
});

test('원본 규격의 추정값은 부품과 묶음 하한에 적용하지 않는다', () => {
  const result = normalize(
    [
      {
        ...BOX_ROW,
        quantity: 1,
        parts: [
          {
            ...HALF_CUBE,
            quantity: 1,
            sizeBasis: 'body',
            weightGrams: null,
            topLoad: { kind: 'unspecified' },
          },
        ],
      },
    ],
    {
      data: {
        ...FIXTURE_DATA,
        estimates: [
          { ...FIXTURE_DATA.estimates[0], paddingMm: size(20, 20, 20) },
        ],
      },
    }
  );
  const [unit] = result.units;

  assert.deepEqual(
    [unit.packedSize, unit.padding, unit.weight, unit.stacking],
    [size(500, 1000, 1000), 'missing', { kind: 'unknown' }, { kind: 'unknown' }]
  );
  assert.deepEqual(result.bundleWeightFloors, []);
});

test('본체 기준 부품에는 부품의 포장 증가분을 한 번 더한다', () => {
  const [unit] = unitsOf([
    {
      ...CUBE_ROW,
      parts: [{ ...HALF_CUBE, sizeBasis: 'body', paddingMm: size(10, 20, 30) }],
    },
  ]);

  assert.deepEqual(unit.packedSize, size(510, 1020, 1030));
  assert.equal(unit.padding, 'included');
});

// ---- 포장 ----

test('T10 본체에 축별 20mm를 더한 결과는 포장 후 1,020mm 입력과 같다', () => {
  const body = unitsOf([
    { ...CUBE_ROW, sizeBasis: 'body', paddingMm: size(20, 20, 20) },
  ]);
  const packed = unitsOf([{ ...CUBE_ROW, size: size(1020, 1020, 1020) }]);

  assert.deepEqual(body[0].packedSize, size(1020, 1020, 1020));
  assert.deepEqual(body, packed);
});

test('포장 후 치수에는 증가분이 있어도 더하지 않는다', () => {
  const [unit] = unitsOf([{ ...CUBE_ROW, paddingMm: size(20, 20, 20) }]);

  assert.deepEqual(unit.packedSize, size(1000, 1000, 1000));
  assert.equal(unit.padding, 'included');
});

test('포장 증가분은 입력, 확인된 본체 자료, 추정값, 미반영 순으로 정한다', () => {
  const estimate = { paddingMm: size(30, 30, 30) };
  const body = { sizeBasis: 'body', paddingMm: size(20, 20, 20) };
  const packing = (paddingMm, data) => {
    const [unit] = unitsOf([{ ...CUBE_ROW, sizeBasis: 'body', paddingMm }], {
      data,
    });
    return [unit.packedSize.widthMm, unit.padding];
  };

  assert.deepEqual(
    [
      packing(size(0, 0, 0), dataWithCube(body, estimate)),
      packing(null, dataWithCube(body, estimate)),
      packing(null, dataWithCube({ ...body, sizeBasis: 'packed' }, estimate)),
      packing(null, dataWithCube({})),
    ],
    [
      [1000, 'included'],
      [1020, 'included'],
      [1030, 'estimated'],
      [1000, 'missing'],
    ]
  );
});

// ---- 중량과 적층 ----

test('중량은 입력, 확인된 자료, 추정값, 미상 순으로 정한다', () => {
  const estimate = {
    weight: { defaultGrams: 50_000, conservativeGrams: 60_000 },
  };
  const weigh = (weightGrams, data) =>
    unitsOf([{ ...CUBE_ROW, weightGrams }], { data })[0].weight;

  assert.deepEqual(
    [
      weigh(1, dataWithCube({ weightGrams: 140_000 }, estimate)),
      weigh(null, dataWithCube({ weightGrams: 140_000 }, estimate)),
      weigh(null, dataWithCube({}, estimate)),
      weigh(null, dataWithCube({})),
    ],
    [
      { kind: 'known', grams: 1 },
      { kind: 'known', grams: 140_000 },
      { kind: 'estimated', grams: 50_000, conservativeGrams: 60_000 },
      { kind: 'unknown' },
    ]
  );
});

test('T13 대표 박스는 중량과 적층 단수를 추정값으로 채운다', () => {
  assert.deepEqual(unitsOf(T13_DRAFT.rows, { boxState: 'entered' }), T13_UNITS);
});

test('T14 박스 중량과 적재 금지를 입력하면 추정값을 쓰지 않는다', () => {
  const units = unitsOf([
    { ...BOX_ROW, weightGrams: 50_000, topLoad: { kind: 'forbidden' } },
  ]);

  assert.deepEqual(
    units,
    T13_UNITS.map(unit => ({
      ...unit,
      weight: { kind: 'known', grams: 50_000 },
      stacking: { kind: 'forbidden' },
    }))
  );
});

test('적층은 입력, 확인된 자료, 추정 단수 순으로 정한다', () => {
  const confirmed = dataWithBox({ topLoad: { kind: 'max', grams: 40_000 } });
  const stack = (topLoad, data) =>
    unitsOf([{ ...BOX_ROW, topLoad }], { data })[0].stacking;

  assert.deepEqual(
    [
      stack({ kind: 'max', grams: 70_000 }, confirmed),
      stack({ kind: 'unspecified' }, confirmed),
    ],
    [
      { kind: 'max-load', grams: 70_000 },
      { kind: 'max-load', grams: 40_000 },
    ]
  );
});

test('대표 박스가 아닌 짐에는 추정 단수를 적용하지 않는다', () => {
  const stacking = { maxLayers: 2, maxUnitWeightGrams: 60_000 };
  const topLoad = { kind: 'unspecified' };

  assert.deepEqual(
    [
      ...unitsOf([{ ...CUBE_ROW, topLoad }], {
        data: dataWithCube({}, { stacking }),
      }),
      ...unitsOf([{ ...BOX_ROW, quantity: 1, variantId: null }]),
    ].map(unit => unit.stacking),
    [{ kind: 'unknown' }, { kind: 'unknown' }]
  );
});

test('허용 자세는 중복 없이 정해진 순서로 나간다', () => {
  const [unit] = unitsOf([
    { ...CUBE_ROW, orientations: ['hdw', 'dwh', 'wdh', 'dwh'] },
  ]);

  assert.deepEqual(unit.orientations, ['wdh', 'dwh', 'hdw']);
});

test('특수 운반 품목은 분해한 부품에도 전문 운송 표시를 남긴다', () => {
  const [cube] = FIXTURE_DATA.items;
  const data = {
    ...FIXTURE_DATA,
    items: [{ ...cube, requiresSpecialist: true }],
  };
  const units = unitsOf([{ ...CUBE_ROW, parts: [HALF_CUBE] }], { data });

  assert.deepEqual(
    units.map(unit => unit.requiresSpecialist),
    [true, true]
  );
});

// ---- 잔짐과 별도 운송 ----

test('T11 잔짐 상태를 확정하면 미확인이 풀리고 별도 운송이면 단위가 남지 않는다', () => {
  const separateBox = { ...BOX_ROW, separateTransport: true };
  const summarize = (rows, boxState) => {
    const result = normalize(rows, { boxState });
    return [result.units.length, result.separateRowIds, result.boxesUnknown];
  };

  assert.deepEqual(
    [
      summarize([], 'unknown'),
      summarize([], 'none'),
      summarize([], 'entered'),
      summarize([BOX_ROW], 'entered'),
      summarize([separateBox], 'entered'),
    ],
    [
      [0, [], true],
      [0, [], false],
      [0, [], true],
      [3, [], false],
      [0, ['box-1'], false],
    ]
  );
});

test('별도 운송 행은 규격이 비어 있어도 나머지 짐을 계산하게 둔다', () => {
  const result = normalize(
    [
      {
        ...CUBE_ROW,
        id: 'built-in',
        name: '',
        size: size(0, 0, 0),
        quantity: 0,
        orientations: [],
        separateTransport: true,
      },
      CUBE_ROW,
    ],
    { plan: 'reduced', excludedByRowId: { 'built-in': 9 } }
  );

  assert.deepEqual(result.separateRowIds, ['built-in']);
  assert.deepEqual(
    result.units.map(unit => unit.id),
    ['row-2:0:0']
  );
});

// ---- 오류 ----

test('잘못된 행이 있으면 모든 오류의 위치와 이유를 함께 돌려준다', () => {
  const issues = issuesOf([
    {
      ...CUBE_ROW,
      id: 'bad',
      name: '  ',
      size: size(0, 10_001, 1.5),
      sizeBasis: 'body',
      paddingMm: size(-1, 0, 0),
      quantity: 201,
      weightGrams: 0,
      topLoad: { kind: 'max', grams: -1 },
      orientations: [],
    },
    CUBE_ROW,
    {
      ...CUBE_ROW,
      parts: [
        { ...HALF_CUBE, size: size(NaN, 1000, 1000) },
        { ...HALF_CUBE, label: '', quantity: 0 },
      ],
    },
    { ...CUBE_ROW, id: '', separateTransport: true },
    { ...CUBE_ROW, id: 'no-parts', parts: [] },
  ]);
  const issue = (rowId, field, reason) => ({ rowId, field, reason });

  assert.deepEqual(issues, [
    issue('bad', 'name', 'required'),
    issue('bad', 'size.widthMm', 'out-of-range'),
    issue('bad', 'size.depthMm', 'out-of-range'),
    issue('bad', 'size.heightMm', 'invalid-number'),
    issue('bad', 'paddingMm.widthMm', 'out-of-range'),
    issue('bad', 'quantity', 'out-of-range'),
    issue('bad', 'weightGrams', 'out-of-range'),
    issue('bad', 'topLoad.grams', 'out-of-range'),
    issue('bad', 'orientations', 'required'),
    issue('row-2', 'id', 'duplicate-id'),
    issue('row-2', 'parts.0.size.widthMm', 'invalid-number'),
    issue('row-2', 'parts.1.id', 'duplicate-id'),
    issue('row-2', 'parts.1.label', 'required'),
    issue('row-2', 'parts.1.quantity', 'out-of-range'),
    issue('', 'id', 'required'),
    issue('no-parts', 'parts', 'required'),
  ]);
});

test('숫자와 이름은 허용 범위의 양 끝까지 받는다', () => {
  const edges = [
    { name: '가', size: size(1, 1, 1), weightGrams: 1, quantity: 1 },
    {
      name: ` ${'가'.repeat(40)} `,
      size: size(10_000, 10_000, 10_000),
      weightGrams: 10_000_000,
      quantity: 200,
    },
  ];

  assert.equal(
    unitsOf(edges.map((edge, id) => ({ ...CUBE_ROW, ...edge, id: `${id}` })))
      .length,
    201
  );
  assert.deepEqual(
    issuesOf([
      { ...CUBE_ROW, name: '가'.repeat(41), weightGrams: 10_000_001 },
    ]).map(({ field, reason }) => [field, reason]),
    [
      ['name', 'out-of-range'],
      ['weightGrams', 'out-of-range'],
    ]
  );
});

test('잘못된 제외 수량은 비교안에서만 오류가 된다', () => {
  const excludedIssue = value => {
    const options = { excludedByRowId: { 'row-2': value } };
    assert.equal(unitsOf([CUBE_ROW], options).length, 1);
    return issuesOf([CUBE_ROW], { ...options, plan: 'reduced' });
  };
  const issue = reason => [{ rowId: 'row-2', field: 'excluded', reason }];

  assert.deepEqual(
    [excludedIssue(-1), excludedIssue(0.5), excludedIssue(2)],
    [issue('out-of-range'), issue('invalid-number'), issue('out-of-range')]
  );
});

test('분해 후 500개까지 받고 처음 한도를 넘긴 행에만 수량 한도를 알린다', () => {
  const parted = { ...CUBE_ROW, id: 'a', quantity: 200, parts: [HALF_CUBE] };
  const plain = { ...CUBE_ROW, id: 'b', quantity: 100 };
  const last = { ...CUBE_ROW, id: 'c' };

  assert.equal(unitsOf([parted, plain]).length, 500);
  assert.deepEqual(issuesOf([parted, plain, last, { ...last, id: 'd' }]), [
    { rowId: 'c', field: 'quantity', reason: 'quantity-limit' },
  ]);
});

test('500개 한도는 별도 운송과 비교안에서 뺀 짐을 세지 않는다', () => {
  const rows = ['a', 'b', 'c'].map(id => ({ ...CUBE_ROW, id, quantity: 200 }));
  const separate = { ...rows[0], id: 'd', separateTransport: true };

  assert.equal(unitsOf([rows[0], rows[1], separate]).length, 400);
  assert.equal(issuesOf(rows)[0].rowId, 'c');
  assert.equal(
    unitsOf(rows, { plan: 'reduced', excludedByRowId: { a: 100 } }).length,
    500
  );
});

test('규격에서 담은 짐과 박스는 표시용 규격 ID를 넘기고 직접 입력은 넘기지 않는다', () => {
  const [picked] = unitsOf([CUBE_ROW]);
  const [typed] = unitsOf([{ ...CUBE_ROW, variantId: null }]);
  const [box] = unitsOf([BOX_ROW], { boxState: 'entered' });

  assert.equal(picked.variantId, CUBE_ROW.variantId);
  assert.ok(!('variantId' in typed));
  assert.equal(box.variantId, BOX_ROW.variantId);
  assert.ok(BOX_ROW.variantId);
});

test('표시용 규격 ID가 있어도 차량 추천과 배치는 같다', () => {
  const [plan] = T01_REQUEST.plans;
  const withVariant = plan.units.map(unit => ({
    ...unit,
    variantId: 'refrigerator-4-door',
  }));

  assert.deepEqual(
    estimateMovingTruck({
      ...T01_REQUEST,
      plans: [{ ...plan, units: withVariant }],
    }),
    estimateMovingTruck({ ...T01_REQUEST, plans: [plan] })
  );
});
