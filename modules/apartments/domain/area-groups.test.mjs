import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildApartmentAreaGroups,
  formatAreaGroupLabel,
  getExclusiveAreaBand,
  matchesAreaFilter,
} from './area-groups.ts';

function makeSale(overrides) {
  return {
    id: 'sale-1',
    contractDate: '2026-11-10',
    exclusiveAreaM2: 84.95,
    floor: 10,
    priceWon: 1_000_000_000,
    status: 'active',
    ...overrides,
  };
}

test('getExclusiveAreaBand separates 60 and 85 tax boundaries strictly', () => {
  assert.equal(getExclusiveAreaBand(59.99), 'le60');
  assert.equal(getExclusiveAreaBand(60), 'le60');
  assert.equal(getExclusiveAreaBand(60.01), 'gt60-le85');
  assert.equal(getExclusiveAreaBand(84.99), 'gt60-le85');
  assert.equal(getExclusiveAreaBand(85), 'gt60-le85');
  assert.equal(getExclusiveAreaBand(85.01), 'gt85');
});

test('matchesAreaFilter handles quick 59/84 bands and general tax bands distinctly', () => {
  assert.equal(matchesAreaFilter(59.0, 'band-59'), true);
  assert.equal(matchesAreaFilter(59.99, 'band-59'), true);
  assert.equal(matchesAreaFilter(60.0, 'band-59'), false);
  assert.equal(matchesAreaFilter(60.0, 'le60'), true);

  assert.equal(matchesAreaFilter(84.0, 'band-84'), true);
  assert.equal(matchesAreaFilter(84.99, 'band-84'), true);
  assert.equal(matchesAreaFilter(85.0, 'band-84'), false);
  assert.equal(matchesAreaFilter(85.0, 'gt60-le85'), true);
  assert.equal(matchesAreaFilter(85.01, 'gt60-le85'), false);
  assert.equal(matchesAreaFilter(85.01, 'gt85'), true);
});

test('buildApartmentAreaGroups splits chained areas at 1m2 from group min and never crosses 60/85 boundaries', () => {
  const groups = buildApartmentAreaGroups([
    makeSale({ id: 'a1', exclusiveAreaM2: 59.94 }),
    makeSale({ id: 'a2', exclusiveAreaM2: 60.0 }),
    makeSale({ id: 'a3', exclusiveAreaM2: 60.01 }),
    makeSale({ id: 'b1', exclusiveAreaM2: 83.5 }),
    makeSale({ id: 'b2', exclusiveAreaM2: 84.2 }),
    makeSale({ id: 'b3', exclusiveAreaM2: 84.9 }),
    makeSale({ id: 'c1', exclusiveAreaM2: 84.99 }),
    makeSale({ id: 'c2', exclusiveAreaM2: 85.0 }),
    makeSale({ id: 'd1', exclusiveAreaM2: 85.01 }),
    makeSale({
      id: 'cancelled',
      exclusiveAreaM2: 99.0,
      status: 'cancelled',
    }),
  ]);

  assert.deepEqual(
    groups.map(g => ({
      band: g.band,
      areas: g.areasM2,
      label: g.label,
    })),
    [
      { band: 'le60', areas: [59.94, 60.0], label: '59.94~60㎡' },
      { band: 'gt60-le85', areas: [60.01], label: '60㎡대' },
      { band: 'gt60-le85', areas: [83.5, 84.2], label: '83.5~84.2㎡' },
      { band: 'gt60-le85', areas: [84.9, 84.99, 85.0], label: '84.9~85㎡' },
      { band: 'gt85', areas: [85.01], label: '85㎡대' },
    ]
  );
  assert.equal(formatAreaGroupLabel(84.99, 85.0), '84.99~85㎡');
  assert.equal(formatAreaGroupLabel(59.94, 59.98), '59㎡대');
});

test('buildApartmentAreaGroups keeps all same-day latest trades sorted deterministically and is invariant to input order', () => {
  const baseRecords = [
    makeSale({
      id: 's-old',
      contractDate: '2026-09-10',
      exclusiveAreaM2: 84.99,
      priceWon: 1_500_000_000,
    }),
    makeSale({
      id: 's-b',
      contractDate: '2026-10-23',
      exclusiveAreaM2: 84.99,
      priceWon: 1_650_000_000,
    }),
    makeSale({
      id: 's-a',
      contractDate: '2026-10-23',
      exclusiveAreaM2: 84.99,
      priceWon: 1_670_000_000,
    }),
    makeSale({
      id: 's-tie-2',
      contractDate: '2026-10-23',
      exclusiveAreaM2: 85.0,
      priceWon: 1_650_000_000,
    }),
    makeSale({
      id: 's-59',
      contractDate: '2026-11-01',
      exclusiveAreaM2: 59.94,
      priceWon: 1_450_000_000,
    }),
  ];

  const expected = buildApartmentAreaGroups(baseRecords);
  assert.equal(expected.length, 2);
  assert.deepEqual(
    expected[1].latestDaySales.map(r => r.id),
    ['s-a', 's-b', 's-tie-2']
  );

  // 결정적 셔플 10회 반복 검증 + 불변성 속성 확인
  for (let seed = 1; seed <= 10; seed += 1) {
    const shuffled = [...baseRecords].sort(
      (a, b) =>
        ((a.id.charCodeAt(2) * seed) % 13) - ((b.id.charCodeAt(2) * seed) % 13)
    );
    const result = buildApartmentAreaGroups(shuffled);
    assert.deepEqual(result, expected);

    const seenIds = new Set();
    for (const group of result) {
      assert.ok(group.maxAreaM2 - group.minAreaM2 <= 1 + 1e-9);
      const bands = new Set(group.areasM2.map(getExclusiveAreaBand));
      assert.equal(bands.size, 1);
      for (const rec of group.records) {
        assert.equal(seenIds.has(rec.id), false);
        seenIds.add(rec.id);
      }
    }
    assert.equal(seenIds.size, baseRecords.length);
  }
});
