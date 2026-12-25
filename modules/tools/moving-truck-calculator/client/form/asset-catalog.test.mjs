import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from '../../domain/data.ts';
import {
  ALL,
  INITIAL_FILTER,
  countKinds,
  findAssets,
  listShelves,
  setQuery,
} from './asset-catalog.ts';
import { getAssetImage } from './asset-image.ts';

const setKind = (filter, kind) => ({ ...filter, kind });
const find = filter => findAssets(MOVING_DATA, filter);
const names = filter =>
  find(filter).assets.map(asset => asset.item?.name ?? asset.variant.label);

test('처음에는 품목 98종과 박스 15종을 모두 보여준다', () => {
  const { assets } = find(INITIAL_FILTER);
  assert.equal(assets.filter(({ kind }) => kind === 'item').length, 98);
  assert.equal(assets.filter(({ kind }) => kind === 'box').length, 15);
});

test('목록에 없는 짐과 규격이 없는 박스에는 다른 짐의 이미지를 쓰지 않는다', () => {
  assert.equal(getAssetImage({ itemId: null, variantId: null }), null);
  assert.equal(getAssetImage({ itemId: 'unknown', variantId: null }), null);
  assert.equal(getAssetImage({ itemId: null, variantId: 'box-removed' }), null);
});

test('박스는 크기마다 다른 그림을 쓴다', () => {
  const images = MOVING_DATA.boxPresets.map(
    ({ id }) => getAssetImage({ itemId: null, variantId: id }).small
  );
  assert.equal(new Set(images).size, 15);
});

test('종류를 고르면 그 종류의 짐만 남는다', () => {
  assert.deepEqual(names(setKind(INITIAL_FILTER, 'bed')).slice(0, 2), [
    '침대 프레임',
    '매트리스',
  ]);
  assert.equal(names(setKind(INITIAL_FILTER, 'box')).length, 15);
});

test('종류마다 한 줄씩 나누고 박스를 마지막에 두며 빠지거나 겹치는 짐이 없다', () => {
  const shelves = listShelves(MOVING_DATA);
  assert.equal(shelves.length, 11);
  assert.equal(shelves[0].label, '소파·의자');
  assert.equal(shelves.at(-1).label, '박스');
  const keys = shelves.flatMap(({ assets }) => assets.map(({ key }) => key));
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(
    keys.toSorted(),
    find(INITIAL_FILTER)
      .assets.map(({ key }) => key)
      .toSorted()
  );
});

test('검색을 시작하면 전체에서 찾고 이어서 고른 종류로 거른다', () => {
  const searched = setQuery(setKind(INITIAL_FILTER, 'bed'), '선반');
  assert.equal(searched.kind, ALL);
  assert.ok(names(searched).includes('벽선반'));

  const narrowed = setKind(searched, 'storage');
  assert.equal(setQuery(narrowed, '선반 ').kind, 'storage');
});

test('공간 이름으로 찾으면 그 공간에 두는 짐이 나온다', () => {
  assert.ok(names(setQuery(INITIAL_FILTER, '아이방')).includes('유모차'));
  assert.ok(names(setQuery(INITIAL_FILTER, ' 세탁실 ')).includes('세탁기'));
  assert.ok(!names(setQuery(INITIAL_FILTER, '거실장')).includes('소파'));
});

test('공간 이름과 같은 짐이 있으면 그 짐을 먼저 보여준다', () => {
  assert.equal(names(setQuery(INITIAL_FILTER, '기타'))[0], '악기 케이스');
});

test('규격 이름으로 찾으면 품목 카드는 한 장이고 맞는 규격을 먼저 고른다', () => {
  const { assets } = find(setQuery(INITIAL_FILTER, '75인치 TV'));
  assert.equal(assets.length, 1);
  assert.equal(assets[0].item.id, 'tv');
  assert.match(assets[0].variantId, /75/);
});

test('브랜드로 찾으면 그 브랜드의 규격과 그림을 먼저 보여준다', () => {
  const { assets } = find(setQuery(INITIAL_FILTER, '자코모'));
  assert.deepEqual(
    assets.map(({ item, brand }) => [item.id, brand]),
    [['sofa', '자코모']]
  );
  const [{ item, variantId }] = assets;
  assert.equal(
    item.variants.find(({ id }) => id === variantId).brand,
    '자코모'
  );
  assert.equal(
    getAssetImage({ itemId: item.id, variantId }).large,
    `/images/moving-truck/variants/${variantId}.webp`
  );
});

test('여러 브랜드가 맞는 검색어는 브랜드를 고정하지 않는다', () => {
  const [tv] = find(setQuery(INITIAL_FILTER, '75인치 TV')).assets;
  assert.equal(tv.brand, null);
});

test('이제 없는 규격이면 품목의 대표 그림을 쓴다', () => {
  assert.equal(
    getAssetImage({ itemId: 'sofa', variantId: 'sofa-removed' }).large,
    '/images/moving-truck/items/sofa.webp'
  );
});

test('박스 이름으로 찾으면 박스 카드가 나온다', () => {
  assert.ok(names(setQuery(INITIAL_FILTER, '리빙박스')).length >= 2);
});

test('맞는 품목이 없으면 비슷한 품목을 따로 알려준다', () => {
  const result = find(setQuery(INITIAL_FILTER, '게이밍 의자'));
  assert.equal(result.similar, true);
  assert.deepEqual(
    result.assets.map(({ item }) => item.id),
    ['office-chair']
  );
});

test('종류별 개수는 검색어를 따른다', () => {
  const counts = countKinds(MOVING_DATA, '세탁기');
  assert.ok(counts.get('laundry-cleaning') >= 1);
  assert.equal(counts.get('bed') ?? 0, 0);
  assert.equal(countKinds(MOVING_DATA, '').get('box'), 15);
});
