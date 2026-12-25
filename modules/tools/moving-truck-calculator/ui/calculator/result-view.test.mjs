import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from '../../domain/data.ts';
import { estimateMovingTruck } from '../../domain/estimate.ts';
import { normalizeInventory } from '../../domain/inventory.ts';
import {
  FIXTURE_COMBINATION_AB,
  FIXTURE_DATA,
  T01_DRAFT,
  T01_ORIGINAL_UNITS,
  T01_REQUEST,
  T01_RESULT,
  T13_DRAFT,
  T13_UNITS,
  TWO_VEHICLE_RESULT,
  TWO_VEHICLE_UNITS,
} from '../../domain/test-fixtures.ts';
import {
  buildMoverQuestions,
  collectPlanCombinations,
  comparePlans,
  describeConservative,
  describeMobileSummary,
  describePinnedStageBanner,
  describeRecommendation,
  describeRecommendationReason,
  describeRejection,
  describeSelectedUnit,
  describeStatus,
  groupConditionRows,
  groupPlacements,
  groupUnplaced,
  listConditions,
  resolveShownCombination,
  summarizeRejections,
} from './result-view.ts';
import {
  formatDimension,
  formatExcess,
  formatPercent,
  formatVolume,
  formatVolumeDifference,
  formatWeight,
  withParticle,
} from './format.ts';

const [ORIGINAL, REDUCED] = T01_RESULT.plans;
const [TWO] = TWO_VEHICLE_RESULT.plans;
const COMBINATIONS = [...FIXTURE_DATA.combinations, FIXTURE_COMBINATION_AB];
const withRecommendation = (recommendation, rest = {}) => ({
  ...ORIGINAL,
  ...rest,
  recommendation: { ...ORIGINAL.recommendation, ...recommendation },
});
const estimated = (warnings, conservativeId) =>
  withRecommendation(
    { combinationId: 'a', confidence: 'estimated' },
    {
      warnings,
      conservative: {
        recommendation: conservativeId
          ? { ...ORIGINAL.recommendation, combinationId: conservativeId }
          : { kind: 'none', reason: 'incomplete', closestCombinationId: null },
        combinations: [],
      },
    }
  );

test('작은 양수와 반올림을 0으로 보이지 않게 쓴다', () => {
  assert.deepEqual(
    [
      formatVolume(3_000_000_000),
      formatVolume(4_212_000_000),
      formatVolume(1),
      formatVolume(0),
      formatPercent(1_458_000_000, 2_000_000_000),
      formatPercent(1, 2_000_000_000),
      formatPercent(1_999_999_999, 2_000_000_000),
    ],
    ['3㎥', '4.21㎥', '0.01㎥ 미만', '0㎥', '72.9%', '0.1% 미만', '100% 미만']
  );
  assert.equal(formatVolumeDifference(3e9, 2e9), '1㎥ 줄어요');
  assert.equal(formatVolumeDifference(2e9, 2e9), '차이 없음');
});

test('확인 중량, 추정 중량, 미확인 개수를 나눠 쓴다', () => {
  const weight = (knownGrams, estimatedGrams, unknownCount) =>
    formatWeight({ knownGrams, estimatedGrams, unknownCount });

  assert.deepEqual(
    [
      weight(420_000, 85_000, 1),
      weight(250_001, 0, 0),
      weight(0, 150_000, 0),
      weight(0, 0, 2),
    ],
    [
      '확인 420kg · 추정 85kg · 1개 무게 미확인',
      '확인 250.001kg',
      '추정 150kg',
      '2개 무게 미확인',
    ]
  );
});

test('추천의 확신 정도에 따라 다른 제목을 쓴다', () => {
  const title = recommendation =>
    describeRecommendation(withRecommendation(recommendation), COMBINATIONS)
      .title;

  assert.deepEqual(
    [
      title({}),
      title({ confidence: 'estimated' }),
      title({ confidence: 'space-only' }),
      title({ smallerCombinationsChecked: false }),
    ],
    [
      'B 1대에 배치해 봤어요',
      '추정값으로 계산한 추천이에요',
      '크기로는 모두 들어가요. 확인할 것이 남아 있어요',
      '확인된 배치 예시예요',
    ]
  );
});

test('추천이 없으면 불가능하다고 단정하지 않고 남은 짐 확인용 조합을 보여준다', () => {
  const view = describeRecommendation(TWO, COMBINATIONS);

  assert.equal(view.combinationId, null);
  assert.equal(view.title, '모든 짐을 배치한 차량을 찾지 못했어요');
  assert.match(view.details.join(' '), /들어갈 수도 있어요/);
  assert.doesNotMatch([view.title, ...view.details].join(' '), /불가능/);
  assert.deepEqual(resolveShownCombination(TWO, null), {
    combinationId: 'a-b',
    source: 'closest',
  });
});

test('탐색을 끝내지 못한 결과는 차량 부족으로 쓰지 않는다', () => {
  const view = describeRecommendation(
    {
      ...ORIGINAL,
      recommendation: {
        kind: 'none',
        reason: 'incomplete',
        closestCombinationId: null,
      },
    },
    COMBINATIONS
  );

  assert.equal(view.title, '일부 차량을 확인하지 못했어요');
});

test('직접 고른 차량은 추천이 달라도 그대로 보여준다', () => {
  assert.deepEqual(resolveShownCombination(ORIGINAL, 'a'), {
    combinationId: 'a',
    source: 'pinned',
  });
  assert.deepEqual(resolveShownCombination(ORIGINAL, null), {
    combinationId: 'b',
    source: 'recommended',
  });
  assert.deepEqual(resolveShownCombination(ORIGINAL, 'gone'), {
    combinationId: 'b',
    source: 'recommended',
  });
});

test('보수적인 조건에서 차량이 달라지면 두 차량을 함께 알린다', () => {
  const view = describeConservative(
    estimated(['weight-estimated', 'stacking-estimated'], 'b'),
    COMBINATIONS
  );

  assert.equal(view.changed, true);
  assert.match(view.text, /B 1대/);
  assert.match(view.text, /무겁게/);
  assert.match(view.text, /쌓지 않/);
});

test('추정한 값의 종류만 보수적인 조건으로 설명한다', () => {
  const text = warnings =>
    describeConservative(estimated(warnings, 'a'), COMBINATIONS)?.text ?? '';

  assert.doesNotMatch(text(['weight-estimated']), /쌓/);
  assert.doesNotMatch(text(['stacking-estimated']), /무겁/);
  assert.match(text(['orientation-estimated']), /기본 자세로만/);
  assert.equal(
    describeConservative(estimated(['padding-estimated'], 'a'), COMBINATIONS),
    null
  );
});

test('보수적인 조건을 끝까지 확인하지 못했으면 같은 차량이라고 하지 않는다', () => {
  const view = describeConservative(
    estimated(['weight-estimated'], null),
    COMBINATIONS
  );

  assert.equal(view.changed, true);
  assert.match(view.text, /확인하지 못했어요/);
});

test('문 높이를 1mm 넘은 짐은 해당 변과 한계를 알린다', () => {
  assert.deepEqual(
    describeRejection(
      {
        kind: 'door',
        unitId: 'row-1:0:0',
        side: 'height',
        actualMm: 1000,
        limitMm: 999,
      },
      T01_ORIGINAL_UNITS,
      FIXTURE_DATA.vehicles
    ),
    {
      title: '가상 정육면체가 이 차량의 문을 통과하지 못해요',
      detail: '문 높이 99.9cm (999mm) · 짐 100cm · 1mm 초과',
    }
  );
  assert.deepEqual(
    [
      formatDimension(1860),
      formatDimension(1540),
      formatDimension(999),
      formatDimension(5),
      formatExcess(320),
      formatExcess(220),
      formatExcess(1),
    ],
    ['186cm', '154cm', '99.9cm (999mm)', '5mm', '32cm', '22cm', '1mm']
  );
});

test('추정 중량 때문에 넘은 한도는 확정 초과로 쓰지 않는다', () => {
  const title = causedByEstimate =>
    describeRejection(
      {
        kind: 'weight',
        actualGrams: 500_001,
        limitGrams: 500_000,
        causedByEstimate,
      },
      [],
      []
    ).title;

  assert.equal(title(false), '확인된 중량만으로 이 차량 한도를 넘어요');
  assert.match(title(true), /추정/);
});

test('조합 상태는 탈락, 미배치, 탐색 미완료를 구분한다', () => {
  const [rejected, , notFit] = TWO.combinations;

  assert.deepEqual(
    [
      ORIGINAL.combinations[1],
      rejected,
      notFit,
      { ...notFit, status: 'search-limit' },
      {
        ...rejected,
        rejections: [{ kind: 'missing-vehicle', vehicleId: 'x' }],
      },
    ].map(result => describeStatus(result).label),
    [
      '모두 배치',
      '짐 부피가 더 커요',
      '1개 남음',
      '탐색 미완료',
      '차량 규격 미확인',
    ]
  );
});

test('같은 짐을 같은 방향으로 놓으면 한 줄로 묶고 단위 ID를 모두 남긴다', () => {
  const [first, second] = TWO.combinations[2].loads;

  assert.deepEqual(
    [
      groupPlacements(first, TWO_VEHICLE_UNITS),
      groupPlacements(second, TWO_VEHICLE_UNITS),
    ].map(groups =>
      groups.map(group => [group.label, group.pose, group.unitIds])
    ),
    [
      [['가상 상자', '기본 자세로', ['crate:1:0', 'crate:2:0']]],
      [
        ['가상 수납장', '뒷면을 바닥에 대고', ['cabinet:0:0']],
        ['가상 상자', '기본 자세로', ['crate:0:0']],
      ],
    ]
  );
});

test('남은 짐은 품목별 개수와 이유로 묶는다', () => {
  const groups = groupUnplaced(TWO.combinations[0].unplaced, TWO_VEHICLE_UNITS);

  assert.deepEqual(
    groups.map(group => [group.label, group.unitIds.length, group.reason]),
    [
      ['가상 수납장', 1, 'rejected'],
      ['가상 상자', 4, 'rejected'],
    ]
  );
});

test('추천을 바꿀 수 있는 미확인 조건을 추정한 값보다 먼저 보여준다', () => {
  const conditions = listConditions(
    {
      ...ORIGINAL,
      warnings: ['weight-estimated', 'stacking-estimated', 'boxes-unknown'],
    },
    T13_UNITS,
    T13_DRAFT.rows
  );

  assert.deepEqual(
    conditions.map(({ text, important, rowIds }) => [text, important, rowIds]),
    [
      ['큰 짐만 계산했어요. 박스를 넣으면 차량이 달라질 수 있어요.', true, []],
      ['박스 무게와 쌓는 단수는 추정했어요.', false, ['box-1']],
    ]
  );
});

test('규격을 직접 넣은 박스를 한 층으로 계산했으면 먼저 알린다', () => {
  const units = T13_UNITS.map(unit => ({
    ...unit,
    stacking: { kind: 'unknown' },
  }));
  const [condition] = listConditions(
    { ...ORIGINAL, warnings: ['stacking-unknown'] },
    units,
    T13_DRAFT.rows
  );

  assert.equal(
    condition.text,
    '박스를 한 층으로만 계산해 차량이 크게 나올 수 있어요.'
  );
  assert.deepEqual([condition.important, condition.rowIds], [true, ['box-1']]);
});

const LARGE_BOX = MOVING_DATA.boxPresets.find(({ id }) => id === 'box-large');
const HEAVY_BOX_ROW = {
  ...T13_DRAFT.rows[0],
  id: 'heavy-box',
  variantId: LARGE_BOX.id,
  size: LARGE_BOX.size,
  sizeBasis: LARGE_BOX.sizeBasis,
  orientations: LARGE_BOX.orientations,
  quantity: 60,
  // 추정 단수를 적용하는 상한 20kg을 넘는다.
  weightGrams: 25_000,
};
const LIGHT_BOX_ROW = {
  ...HEAVY_BOX_ROW,
  id: 'light-box',
  quantity: 5,
  weightGrams: null,
};

function makeBigRow(size) {
  return {
    ...T01_DRAFT.rows[0],
    id: 'big',
    itemId: null,
    variantId: null,
    name: '옷장',
    quantity: 1,
    size,
    sizeBasis: 'packed',
    paddingMm: null,
    weightGrams: null,
    topLoad: { kind: 'forbidden' },
    orientations: ['wdh', 'dwh'],
  };
}

function estimateRows(rows) {
  const { ok, units, bundleWeightFloors, boxesUnknown } = normalizeInventory(
    { ...T13_DRAFT, dataVersion: MOVING_DATA.version, rows },
    MOVING_DATA,
    'original'
  );
  assert.equal(ok, true);
  const [plan] = estimateMovingTruck({
    ...T01_REQUEST,
    plans: [{ id: 'original', units, bundleWeightFloors, boxesUnknown }],
    vehicles: MOVING_DATA.vehicles,
    combinations: MOVING_DATA.combinations,
  }).plans;
  return { plan, units, rows };
}

const listTexts = ({ plan, units, rows }) =>
  listConditions(plan, units, rows).map(({ text, rowIds }) => [text, rowIds]);

test('추정 단수의 무게 상한을 넘은 박스는 한 층으로 계산했다고 알린다', () => {
  assert.deepEqual(listTexts(estimateRows([HEAVY_BOX_ROW])), [
    ['박스를 한 층으로만 계산해 차량이 크게 나올 수 있어요.', ['heavy-box']],
  ]);
});

test('상한을 넘은 박스와 추정 단수로 쌓은 박스를 다른 조건으로 나눈다', () => {
  assert.deepEqual(listTexts(estimateRows([HEAVY_BOX_ROW, LIGHT_BOX_ROW])), [
    ['박스를 한 층으로만 계산해 차량이 크게 나올 수 있어요.', ['heavy-box']],
    ['박스 무게와 쌓는 단수는 추정했어요.', ['light-box']],
  ]);
});

test('짐 때문에 생긴 경고는 모두 고칠 행이 있는 조건으로 이어진다', () => {
  const mattress = MOVING_DATA.items.find(({ id }) => id === 'mattress');
  // 단수를 모르는 짐은 상한을 넘은 박스뿐이게 둔다.
  const base = {
    ...T01_DRAFT.rows[0],
    quantity: 1,
    weightGrams: null,
    topLoad: { kind: 'forbidden' },
  };
  const { plan, units, rows } = estimateRows([
    HEAVY_BOX_ROW,
    LIGHT_BOX_ROW,
    {
      ...base,
      id: 'mattress',
      itemId: mattress.id,
      variantId: mattress.variants[0].id,
      size: mattress.variants[0].size,
      sizeBasis: mattress.variants[0].sizeBasis,
      orientations: mattress.variants[0].orientations,
      estimatedOrientations: mattress.variants[0].estimatedOrientations,
    },
    {
      ...base,
      id: 'piano',
      itemId: 'piano',
      variantId: null,
      sizeBasis: 'body',
    },
  ]);

  // 'padding-estimated'는 운영 자료에 포장 추정값이 없어 나오지 않는다.
  assert.deepEqual(plan.warnings, [
    'weight-unknown',
    'weight-estimated',
    'stacking-estimated',
    'stacking-unknown',
    'padding-missing',
    'orientation-estimated',
    'specialist-required',
  ]);
  const withoutRows = plan.warnings.filter(
    warning =>
      !listConditions({ ...plan, warnings: [warning] }, units, rows).some(
        ({ rowIds }) => rowIds.length > 0
      )
  );
  assert.deepEqual(withoutRows, []);
});

test('원래 목록과 줄인 목록의 차량, 부피, 중량, 남은 짐을 나란히 비교한다', () => {
  const comparison = comparePlans(ORIGINAL, REDUCED, COMBINATIONS, 'a');

  assert.deepEqual(comparison.rows, [
    { label: '자동 추천', original: 'B 1대', reduced: 'A 1대' },
    {
      label: '직접 고른 A 1대',
      original: '짐 부피가 더 커요',
      reduced: '모두 배치',
    },
    { label: '포장 부피', original: '3㎥', reduced: '2㎥' },
    { label: '무게', original: '확인 450kg', reduced: '확인 300kg' },
    { label: '확인할 조건', original: '없음', reduced: '없음' },
  ]);
  assert.equal(comparison.summary, 'B 1대 → A 1대 · 부피 1㎥ 줄어요');
});

test('무게와 잔짐을 모두 모르면 트럭 후보에 박스가 빠졌다고 함께 알린다', () => {
  const plan = withRecommendation(
    { confidence: 'space-only' },
    {
      warnings: ['weight-unknown', 'boxes-unknown'],
      weight: { ...ORIGINAL.weight, unknownCount: 1 },
    }
  );
  const { headline, boxLine } = describeMobileSummary(plan, COMBINATIONS);
  assert.deepEqual(
    { headline, boxLine },
    {
      headline: 'B 1대 후보 · 무게 미확인 1개',
      boxLine: '박스 수를 몰라 큰 짐만 계산했어요.',
    }
  );
});

test('모바일 요약은 원룸 사례에서 후보 차량과 보수 조건, 미확인 개수를 함께 보여준다', () => {
  const item = id => MOVING_DATA.items.find(entry => entry.id === id);
  const makeRow = (id, itemId, variantId, custom = {}) => {
    const def = item(itemId);
    const v = def.variants.find(entry => entry.id === variantId);
    return {
      id,
      kind: 'item',
      spaceId: def.spaceId,
      itemId: def.id,
      variantId: v?.id ?? null,
      name: def.name,
      size: v?.size ?? custom.size,
      sizeBasis: v?.sizeBasis ?? custom.sizeBasis ?? 'body',
      paddingMm: null,
      quantity: custom.quantity ?? 1,
      weightGrams: null,
      topLoad: { kind: 'unspecified' },
      orientations: v?.orientations ?? ['wdh', 'dwh'],
      ...(v?.estimatedOrientations
        ? { estimatedOrientations: v.estimatedOrientations }
        : {}),
      separateTransport: false,
      parts: null,
    };
  };
  const mediumBox = MOVING_DATA.boxPresets.find(b => b.id === 'box-medium');
  const { plan } = estimateRows([
    makeRow('mw', 'microwave', 'microwave-samsung-23'),
    makeRow('dk', 'desk', 'desk-105'),
    makeRow('mn', 'monitor', null, {
      size: { widthMm: 610, depthMm: 200, heightMm: 460 },
      sizeBasis: 'body',
    }),
    makeRow('mt', 'mattress', 'mattress-super-single'),
    {
      id: 'bx',
      kind: 'box',
      spaceId: 'etc',
      itemId: null,
      variantId: mediumBox.id,
      name: '기타 박스',
      size: mediumBox.size,
      sizeBasis: mediumBox.sizeBasis,
      paddingMm: null,
      quantity: 8,
      weightGrams: null,
      topLoad: { kind: 'unspecified' },
      orientations: mediumBox.orientations,
      separateTransport: false,
      parts: null,
    },
  ]);

  const summary = describeMobileSummary(plan, MOVING_DATA.combinations, 2);
  assert.equal(summary.boxLine, null);
  assert.equal(summary.headline, '1톤 후보 · 무게 미확인 4개');
  assert.equal(summary.conservativeLine, '보수적으로 계산하면 1톤 2대');
  assert.equal(summary.unmeasuredLine, '미측정 2개는 계산에서 빠졌어요');
});

test('직접 선택한 차량 배너는 가족 사례에서 냉장고 문 초과와 자동 추천 2.5톤을 구분한다', () => {
  const item = id => MOVING_DATA.items.find(entry => entry.id === id);
  const makeRow = (id, itemId, variantId, custom = {}) => {
    const def = item(itemId);
    const v = def.variants.find(entry => entry.id === variantId);
    return {
      id,
      kind: 'item',
      spaceId: def.spaceId,
      itemId: def.id,
      variantId: v?.id ?? null,
      name: def.name,
      size: v?.size ?? custom.size,
      sizeBasis: v?.sizeBasis ?? custom.sizeBasis ?? 'body',
      paddingMm: null,
      quantity: 1,
      weightGrams: null,
      topLoad: { kind: 'unspecified' },
      orientations: v?.orientations ?? ['wdh', 'dwh'],
      ...(v?.estimatedOrientations
        ? { estimatedOrientations: v.estimatedOrientations }
        : {}),
      separateTransport: false,
      parts: null,
    };
  };
  const { plan, units } = estimateRows([
    makeRow('sofa', 'sofa', 'sofa-3-seat'),
    makeRow('tvs', 'tv-stand', 'tv-stand-180'),
    makeRow('mt', 'mattress', 'mattress-double'),
    makeRow('dr', 'drawer-chest', 'drawer-chest-6'),
    makeRow('rf', 'refrigerator', 'refrigerator-lg-871'),
    makeRow('wm', 'washing-machine', 'washing-machine-drum'),
    makeRow('st', 'stroller', null, {
      size: { widthMm: 600, depthMm: 350, heightMm: 850 },
      sizeBasis: 'body',
    }),
  ]);
  const oneTon = plan.combinations.find(c => c.combinationId === '1t');
  const banner = describePinnedStageBanner(
    plan,
    { combinationId: '1t', source: 'pinned', result: oneTon },
    units,
    MOVING_DATA.vehicles,
    MOVING_DATA.combinations
  );

  assert.equal(banner.recommendedText, '자동 추천 2.5톤');
  assert.equal(banner.summary, '선택한 1톤은 냉장고가 뒷문보다 32cm 높아요');
  assert.equal(banner.showReasonLink, true);
  assert.deepEqual(
    describeRejection(oneTon.rejections[0], units, MOVING_DATA.vehicles),
    {
      title: '냉장고가 이 차량의 문을 통과하지 못해요',
      detail: '문 높이 154cm · 짐 186cm · 32cm 초과',
    }
  );
  assert.deepEqual(
    describeRejection(oneTon.rejections[1], units, MOVING_DATA.vehicles),
    {
      title: '냉장고가 적재함 안쪽보다 커요',
      detail: '안쪽 높이 164cm · 짐 186cm · 22cm 초과',
    }
  );

  // 추천 차량을 보고 있을 때는 배너를 띄우지 않는다.
  assert.equal(
    describePinnedStageBanner(
      plan,
      { combinationId: '2-5t', source: 'recommended', result: oneTon },
      units,
      MOVING_DATA.vehicles,
      MOVING_DATA.combinations
    ),
    null
  );

  // 부적합 근거가 비어 있으면 원인을 지어내지 않는다.
  const emptyReject = describePinnedStageBanner(
    plan,
    {
      combinationId: '1t',
      source: 'pinned',
      result: { ...oneTon, status: 'rejected', rejections: [] },
    },
    units,
    MOVING_DATA.vehicles,
    MOVING_DATA.combinations
  );
  assert.match(emptyReject.summary, /상세 사유를 확인하지 못했어요/);
});

test('차량이 같으면 자연스러운 조사로 두 경우 모두 같다고 쓴다', () => {
  const same = {
    ...REDUCED,
    recommendation: ORIGINAL.recommendation,
  };
  const twoHalf = {
    ...ORIGINAL,
    recommendation: {
      ...ORIGINAL.recommendation,
      combinationId: '2-5t',
    },
  };
  const twoHalfReduced = {
    ...REDUCED,
    recommendation: twoHalf.recommendation,
  };
  const incomplete = {
    ...REDUCED,
    recommendation: {
      kind: 'none',
      reason: 'incomplete',
      closestCombinationId: null,
    },
  };

  assert.equal(
    comparePlans(ORIGINAL, same, COMBINATIONS, null).summary,
    '두 경우 모두 B 1대예요 · 부피 1㎥ 줄어요'
  );
  assert.equal(
    comparePlans(twoHalf, twoHalfReduced, MOVING_DATA.combinations, null)
      .summary,
    '두 경우 모두 2.5톤이에요 · 부피 1㎥ 줄어요'
  );
  assert.equal(
    comparePlans(twoHalf, twoHalfReduced, MOVING_DATA.combinations, null)
      .volumeRange,
    '3㎥ → 2㎥'
  );
  assert.equal(
    comparePlans(ORIGINAL, incomplete, COMBINATIONS, null).summary,
    'B 1대 → 확인 미완료 · 부피 1㎥ 줄어요'
  );
});

test('모두 빼면 추천 대신 옮길 짐 없음을 보여준다', () => {
  const empty = {
    ...REDUCED,
    totalVolumeMm3: 0,
    weight: { knownGrams: 0, estimatedGrams: 0, unknownCount: 0 },
    recommendation: {
      kind: 'none',
      reason: 'empty',
      closestCombinationId: null,
    },
    warnings: ['boxes-unknown'],
  };
  const { rows } = comparePlans(ORIGINAL, empty, COMBINATIONS, null);

  assert.equal(rows[0].reduced, '옮길 짐 없음');
  assert.equal(rows.at(-1).reduced, '잔짐 미확인');
});

test('업체에 물을 질문은 실제 상태에 맞게 고른다', () => {
  const plain = buildMoverQuestions(
    ORIGINAL,
    T01_ORIGINAL_UNITS,
    T01_DRAFT.rows
  );
  const uncertain = buildMoverQuestions(
    { ...ORIGINAL, warnings: ['boxes-unknown', 'specialist-required'] },
    T01_ORIGINAL_UNITS.map(unit => ({ ...unit, requiresSpecialist: true })),
    T01_DRAFT.rows
  );

  assert.equal(
    plain.some(question => question.includes('전문')),
    false
  );
  assert.equal(
    uncertain.some(question => question.includes('가상 정육면체')),
    true
  );
  assert.equal(
    uncertain.some(question => question.includes('박스')),
    true
  );
});

test('조사는 받침에 맞추고 한글로 끝나지 않으면 둘 다 쓴다', () => {
  assert.deepEqual(
    ['책장', '소파', 'TV'].map(name => withParticle(name, '을', '를')),
    ['책장을', '소파를', 'TV을(를)']
  );
});

test('모든 차량이 탈락하면 공통 이유를 한도가 가장 넉넉한 차량 기준으로 보여준다', () => {
  const door = (combinationId, limitMm) => ({
    combinationId,
    status: 'rejected',
    loads: [],
    unplaced: [],
    checksUsed: 0,
    rejections: [
      {
        kind: 'door',
        unitId: 'row-1:0:0',
        side: 'height',
        actualMm: 1000,
        limitMm,
      },
    ],
  });
  const summary = combinations =>
    summarizeRejections(
      { ...ORIGINAL, combinations },
      T01_ORIGINAL_UNITS,
      FIXTURE_DATA.vehicles,
      COMBINATIONS
    );

  assert.deepEqual(summary([door('a', 900), door('b', 999)]), {
    common: true,
    reasons: [
      {
        title: '가상 정육면체가 이 차량의 문을 통과하지 못해요',
        detail: '문 높이 99.9cm (999mm) · 짐 100cm · 1mm 초과',
      },
    ],
  });

  const mixed = summary([ORIGINAL.combinations[0], door('b', 999)]);
  assert.equal(mixed.common, false);
  assert.deepEqual(
    mixed.reasons.map(({ title }) => title),
    [
      'A 1대: 짐 부피가 적재함 부피보다 커요',
      'B 1대: 가상 정육면체가 이 차량의 문을 통과하지 못해요',
    ]
  );
});

test('선택한 짐 요약은 현재 차량·다른 차량·미배치·바닥 장면을 구분한다', () => {
  const unit = TWO_VEHICLE_UNITS.find(item => item.id === 'crate:0:0');
  const cabinet = TWO_VEHICLE_UNITS.find(item => item.id === 'cabinet:0:0');
  const unplacedUnit = TWO_VEHICLE_UNITS.find(item => item.id === 'crate:3:0');

  assert.equal(
    describeSelectedUnit(cabinet, TWO, 'a-b', 1).locationText,
    '자세를 바꿔 실음'
  );
  assert.equal(
    describeSelectedUnit(unit, TWO, 'a-b', 1).locationText,
    '기본 자세로 실음'
  );
  assert.equal(
    describeSelectedUnit(unit, TWO, 'a-b', 0).locationText,
    '2번째 차량에 기본 자세로 실음'
  );
  assert.equal(
    describeSelectedUnit(unit, TWO, 'a-b', 'all').locationText,
    '2번째 차량에 기본 자세로 실음'
  );
  assert.equal(
    describeSelectedUnit(unplacedUnit, TWO, 'a-b', 0).locationText,
    '차량 밖에 남음'
  );

  const rejectedPlan = {
    ...TWO,
    combinations: TWO.combinations.map(combination =>
      combination.combinationId === 'a-b'
        ? {
            ...combination,
            unplaced: [{ unitId: 'crate:3:0', reason: 'rejected' }],
          }
        : combination
    ),
  };
  assert.equal(
    describeSelectedUnit(unplacedUnit, rejectedPlan, 'a-b', 0).locationText,
    '아직 배치하지 않음'
  );

  assert.deepEqual(describeSelectedUnit(unit, null, null, null), {
    unitId: unit.id,
    rowId: unit.rowId,
    label: unit.label,
    sizeText: '가로 × 깊이 × 높이 900 × 900 × 900mm',
    locationText: null,
  });
});

test('collectPlanCombinations는 기본 조합과 동적 추가 조합을 중복 없이 병합한다', () => {
  const extra1 = { id: '5t-x3', label: '5톤 3대', vehicleIds: ['a', 'a', 'a'] };
  const extra2 = {
    id: '5t-x4',
    label: '5톤 4대',
    vehicleIds: ['a', 'a', 'a', 'a'],
  };
  const merged = collectPlanCombinations(
    COMBINATIONS,
    { extraCombinations: [extra1, COMBINATIONS[0]] },
    { extraCombinations: [extra1, extra2] }
  );
  assert.equal(merged.length, COMBINATIONS.length + 2);
  assert.deepEqual(
    merged.slice(-2).map(combo => combo.id),
    ['5t-x3', '5t-x4']
  );
});

test('추천 이유는 걸린 짐의 치수와 작은 차량의 문을 한 문장으로 쓴다', () => {
  const { plan, units } = estimateRows([
    makeBigRow({ widthMm: 1000, depthMm: 600, heightMm: 2000 }),
    LIGHT_BOX_ROW,
  ]);
  const reason = describeRecommendationReason(
    plan,
    units,
    MOVING_DATA.vehicles,
    MOVING_DATA.combinations
  );

  assert.deepEqual(reason, {
    title: '왜 5톤인가요?',
    text: '옷장(높이 200cm)이 2.5톤 뒷문보다 10cm 높아요',
    note: '2.5톤 뒷문 높이를 190cm로 가정했어요. 실제 차량은 업체에 확인해 주세요.',
    rowIds: ['big'],
    canCompare: true,
  });
});

test('걸린 짐을 빼면 남는 짐이 없을 때는 빼고 비교하기를 권하지 않는다', () => {
  const { plan, units } = estimateRows([
    makeBigRow({ widthMm: 1000, depthMm: 600, heightMm: 2000 }),
  ]);

  assert.equal(
    describeRecommendationReason(
      plan,
      units,
      MOVING_DATA.vehicles,
      MOVING_DATA.combinations
    ).canCompare,
    false
  );
});

test('부피가 이유이면 짐 하나를 원인으로 지목하지 않는다', () => {
  const reason = describeRecommendationReason(
    ORIGINAL,
    T01_ORIGINAL_UNITS,
    FIXTURE_DATA.vehicles,
    COMBINATIONS
  );

  assert.equal(reason.text, '짐 부피가 A 1대 적재함보다 1㎥ 커요');
  assert.deepEqual(reason.rowIds, []);
});

test('탐색을 끝내지 못한 작은 차량은 안 되는 이유로 쓰지 않는다', () => {
  const plan = {
    ...ORIGINAL,
    combinations: ORIGINAL.combinations.map(result =>
      result.combinationId === 'a'
        ? { ...result, status: 'search-limit', rejections: [] }
        : result
    ),
  };

  assert.equal(
    describeRecommendationReason(
      plan,
      T01_ORIGINAL_UNITS,
      FIXTURE_DATA.vehicles,
      COMBINATIONS
    ),
    null
  );
});

test('여러 조건에 걸린 짐은 한 줄에 확인할 값을 모은다', () => {
  assert.deepEqual(
    groupConditionRows([
      { label: '무게', rowIds: ['sofa', 'tv'] },
      { label: '포장 여유', rowIds: ['tv'] },
    ]),
    [
      { rowId: 'sofa', labels: ['무게'] },
      { rowId: 'tv', labels: ['무게', '포장 여유'] },
    ]
  );
});
