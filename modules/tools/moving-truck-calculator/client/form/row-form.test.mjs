import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from '../../domain/data.ts';
import { getSizePresets } from '../../domain/size-presets.ts';
import { FIXTURE_DATA, T01_DRAFT } from '../../domain/test-fixtures.ts';
import { createVariantRow } from './draft-editing.ts';
import {
  addPart,
  applySizePreset,
  changeFormUnit,
  createRowForm,
  getAllowedFaces,
  getMatchingPresetId,
  hasDiscardedFieldsOnDefer,
  parseRowForm,
  patchModule,
  patchPart,
  patchPiece,
  selectVariant,
  setFaceAllowed,
  setTurnAllowed,
} from './row-form.ts';

const [ROW] = T01_DRAFT.rows;
const { variants } = FIXTURE_DATA.items[0];
const parse = form => parseRowForm(form, variants);

test('고치지 않고 저장하면 원래 행과 같다', () => {
  const row = {
    ...ROW,
    sizeBasis: 'body',
    paddingMm: { widthMm: 0, depthMm: 15, heightMm: 20 },
    variantId: null,
    topLoad: { kind: 'max', grams: 12_345 },
    orientations: ['hwd'],
    parts: [
      {
        id: 'p1',
        label: '문짝',
        size: { widthMm: 501, depthMm: 40, heightMm: 2000 },
        sizeBasis: 'packed',
        paddingMm: null,
        quantity: 2,
        weightGrams: null,
        topLoad: { kind: 'unspecified' },
        orientations: ['wdh', 'dwh'],
      },
    ],
  };

  assert.deepEqual(parse(createRowForm(row)), { ok: true, row });
});

test('100cm를 mm로 바꿔 저장해도 크기와 대표 규격이 그대로다', () => {
  const form = changeFormUnit(createRowForm(ROW), 'mm');

  assert.equal(form.piece.width, '1000');
  assert.deepEqual(parse(form), { ok: true, row: ROW });
});

test('대표 규격의 크기나 치수 기준을 바꾸면 직접 입력 규격이 된다', () => {
  const form = createRowForm(ROW);
  const resized = parse(patchPiece(form, { width: '100.1' }));
  const rebased = parse(patchPiece(form, { sizeBasis: 'body' }));

  assert.deepEqual(
    [resized.row.variantId, resized.row.size.widthMm, resized.row.itemId],
    [null, 1001, 'fixture-cube']
  );
  assert.equal(rebased.row.variantId, null);
});

test('기본 규격으로 되돌리면 크기는 복원하고 무게는 다시 확인하게 비운다', () => {
  const edited = patchPiece(createRowForm(ROW), { width: '90', weight: '10' });
  const { row } = parse(selectVariant(edited, variants[0]));

  assert.deepEqual(
    [row.variantId, row.size, row.weightGrams, row.topLoad],
    ['fixture-cube-1000', variants[0].size, null, { kind: 'unspecified' }]
  );
});

test('잘못된 값은 칸마다 이유를 알리고 행을 만들지 않는다', () => {
  const form = {
    ...patchPiece(createRowForm(ROW), {
      width: '',
      depth: 'abc',
      height: '1001',
      weight: '0',
      topLoadKind: 'max',
      orientations: [],
    }),
    name: '   ',
    quantity: '201',
  };
  const result = parse(form);

  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors), [
    'name',
    'quantity',
    'width',
    'depth',
    'height',
    'weight',
    'topLoad',
    'orientations',
  ]);
});

test('이름은 앞뒤 공백을 빼고 40자까지 받는다', () => {
  const form = createRowForm(ROW);

  assert.equal(parse({ ...form, name: ' 큰 책장 ' }).row.name, '큰 책장');
  assert.equal(parse({ ...form, name: '가'.repeat(41) }).ok, false);
});

test('포장 여유는 모두 비우거나 세 방향을 모두 입력한다', () => {
  const body = patchPiece(createRowForm(ROW), { sizeBasis: 'body' });
  const partial = parse(patchPiece(body, { padWidth: '2' }));
  const full = parse(
    patchPiece(body, { padWidth: '2', padDepth: '0', padHeight: '1.5' })
  );

  assert.equal(parse(body).row.paddingMm, null);
  assert.deepEqual(Object.keys(partial.errors), ['padDepth', 'padHeight']);
  assert.deepEqual(full.row.paddingMm, {
    widthMm: 20,
    depthMm: 0,
    heightMm: 15,
  });
});

test('별도 운송은 크기를 몰라도 담을 수 있다', () => {
  const form = patchPiece(
    { ...createRowForm(ROW), separateTransport: true },
    { width: '', depth: '', height: '' }
  );
  const { row } = parse(form);

  assert.deepEqual(row.size, { widthMm: 0, depthMm: 0, heightMm: 0 });
  assert.equal(createRowForm(row).piece.width, '');
});

test('눕히는 면과 바닥 회전을 따로 허용하고 정해진 순서로 저장한다', () => {
  let poses = setTurnAllowed(
    { orientations: ['wdh', 'dwh'], estimatedOrientations: [] },
    false
  );
  assert.deepEqual(poses.orientations, ['wdh']);

  poses = setFaceAllowed(poses, 'side', true);
  assert.deepEqual(poses.orientations, ['wdh', 'dhw']);
  assert.deepEqual(getAllowedFaces(poses.orientations), {
    upright: true,
    back: false,
    side: true,
    turn: false,
  });

  assert.deepEqual(setTurnAllowed(poses, true).orientations, [
    'wdh',
    'dwh',
    'dhw',
    'hdw',
  ]);
});

const ESTIMATED_POSES = {
  orientations: ['wdh', 'dwh', 'dhw', 'hdw'],
  estimatedOrientations: ['dhw', 'hdw'],
};

test('추정한 자세를 껐다가 다시 켜면 사용자가 확인한 자세가 된다', () => {
  const off = setFaceAllowed(ESTIMATED_POSES, 'side', false);

  assert.deepEqual(off, {
    orientations: ['wdh', 'dwh'],
    estimatedOrientations: [],
  });
  assert.deepEqual(setFaceAllowed(off, 'side', true), {
    ...ESTIMATED_POSES,
    estimatedOrientations: [],
  });
});

test('다른 자세나 바닥 회전만 바꾸면 추정한 자세는 추정으로 남는다', () => {
  const lying = setFaceAllowed(ESTIMATED_POSES, 'back', true);
  const fixed = setTurnAllowed(ESTIMATED_POSES, false);

  assert.deepEqual(lying.estimatedOrientations, ['dhw', 'hdw']);
  assert.deepEqual(fixed.estimatedOrientations, ['dhw']);
  assert.deepEqual(setTurnAllowed(fixed, true), ESTIMATED_POSES);
});

test('크기를 고쳐 직접 입력 규격이 되어도 추정한 자세를 기억한다', () => {
  const wardrobe = MOVING_DATA.items.find(({ id }) => id === 'wardrobe');
  const variant = wardrobe.variants.find(({ id }) => id === 'wardrobe-10-ja');
  const row = createVariantRow('row-1', 'item', variant, {
    itemId: wardrobe.id,
    name: wardrobe.name,
    spaceId: wardrobe.spaceId,
  });
  const form = patchPart(patchPiece(createRowForm(row), { width: '270' }), 0, {
    width: '90',
  });
  const { row: resized } = parseRowForm(form, wardrobe.variants);

  assert.deepEqual(
    [
      resized.variantId,
      resized.estimatedOrientations,
      resized.parts[0].estimatedOrientations,
    ],
    [null, ['whd', 'hwd'], ['whd', 'hwd']]
  );
});

test('나중에 측정 시 버려질 입력값이 있는지 감지한다', () => {
  const empty = createRowForm({
    ...ROW,
    variantId: null,
    size: { widthMm: 0, depthMm: 0, heightMm: 0 },
    sizeBasis: 'body',
    weightGrams: null,
    topLoad: { kind: 'unspecified' },
    separateTransport: false,
    parts: null,
  });
  assert.equal(hasDiscardedFieldsOnDefer(empty), false);
  assert.equal(
    hasDiscardedFieldsOnDefer(patchPiece(empty, { width: '60' })),
    true
  );
  assert.equal(
    hasDiscardedFieldsOnDefer(patchPiece(empty, { weight: '5' })),
    true
  );
  assert.equal(
    hasDiscardedFieldsOnDefer(patchPiece(empty, { sizeBasis: 'packed' })),
    true
  );
});

test('부품을 직접 추가하면 부품 칸의 오류를 부품 번호와 함께 알린다', () => {
  const form = addPart(createRowForm(ROW), 'part-a');
  const result = parse(form);

  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors), [
    'parts.0.label',
    'parts.0.width',
    'parts.0.depth',
    'parts.0.height',
  ]);

  const filled = patchPart(form, 0, {
    label: '프레임',
    width: '50',
    depth: '100',
    height: '100',
    quantity: '2',
  });
  const [part] = parse(filled).row.parts;
  assert.deepEqual(
    [part.id, part.label, part.size.widthMm, part.quantity],
    ['part-a', '프레임', 500, 2]
  );
});

test('참고 크기 프리셋을 cm·mm 단위에 맞춰 적용하고 수정 시 선택이 해제된다', () => {
  const presets = getSizePresets('coffee-table');
  const large = presets.find(preset => preset.id === 'coffee-table-180');
  assert.ok(large);

  const cmApplied = applySizePreset(
    patchPiece(createRowForm(ROW, 'cm'), {
      weight: '18',
      padWidth: '2',
      padDepth: '2',
      padHeight: '2',
    }),
    large
  );
  assert.equal(cmApplied.variantId, null);
  assert.deepEqual(
    [
      cmApplied.piece.width,
      cmApplied.piece.depth,
      cmApplied.piece.height,
      cmApplied.piece.sizeBasis,
      cmApplied.piece.padWidth,
      cmApplied.piece.weight,
    ],
    ['180', '75', '40', 'body', '', '18']
  );
  assert.equal(getMatchingPresetId(cmApplied, presets), 'coffee-table-180');

  const tweaked = patchPiece(cmApplied, { depth: '80' });
  assert.equal(getMatchingPresetId(tweaked, presets), null);
  const parsed = parseRowForm(tweaked, []);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.row.variantId, null);
  assert.deepEqual(parsed.row.size, {
    widthMm: 1800,
    depthMm: 800,
    heightMm: 400,
  });

  const mmApplied = applySizePreset(createRowForm(ROW, 'mm'), large);
  assert.deepEqual(
    [mmApplied.piece.width, mmApplied.piece.depth, mmApplied.piece.height],
    ['1800', '750', '400']
  );
  assert.equal(getMatchingPresetId(mmApplied, presets), 'coffee-table-180');
});

test('폐기 예정 플래그는 저장·복원되고 별도 운송과 동시에 저장되지 않으며 지연 보관 시 경고를 만든다', () => {
  const form = { ...createRowForm(ROW), disposalPlanned: true };
  assert.equal(hasDiscardedFieldsOnDefer(form), true);

  const parsed = parse(form);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.row.disposalPlanned, true);
  assert.equal(parsed.row.separateTransport, false);

  const both = parse({ ...form, separateTransport: true });
  assert.equal(both.ok, true);
  assert.equal(both.row.separateTransport, true);
  assert.equal('disposalPlanned' in both.row, false);
});

test('통으로 나누는 장롱은 한 통의 크기와 통 수를 고치면 전체 폭도 맞춘다', () => {
  const wardrobe = MOVING_DATA.items.find(({ id }) => id === 'wardrobe');
  const variant = wardrobe.variants.find(({ movesInParts }) => movesInParts);
  const form = selectVariant(createRowForm(ROW), variant);
  const changed = patchModule(form, { width: '80.5', quantity: '3' });
  const { ok, row } = parseRowForm(changed, wardrobe.variants);

  assert.equal(ok, true);
  assert.equal(row.parts[0].size.widthMm, 805);
  assert.equal(row.parts[0].quantity, 3);
  assert.deepEqual(row.size, { ...variant.size, widthMm: 2415 });
  assert.equal(row.variantId, null);
});

test('한 통의 크기를 잘못 적으면 담지 않고 그 칸의 오류를 알린다', () => {
  const wardrobe = MOVING_DATA.items.find(({ id }) => id === 'wardrobe');
  const variant = wardrobe.variants.find(({ movesInParts }) => movesInParts);
  const form = selectVariant(createRowForm(ROW), variant);
  const { ok, errors } = parseRowForm(
    patchModule(form, { height: '0' }),
    wardrobe.variants
  );
  assert.equal(ok, false);
  assert.ok(errors['parts.0.height']);
});
