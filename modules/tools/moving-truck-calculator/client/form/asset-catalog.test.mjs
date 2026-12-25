import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from '../../domain/data.ts';
import {
  ALL,
  INITIAL_FILTER,
  countKinds,
  findAssets,
  getAssetImage,
  getBoxImage,
  setKind,
  setQuery,
  setSpace as setSpaceIn,
} from './asset-catalog.ts';

const setSpace = (filter, spaceId) => setSpaceIn(MOVING_DATA, filter, spaceId);
const find = filter => findAssets(MOVING_DATA, filter);
const names = filter =>
  find(filter).assets.map(asset => asset.item?.name ?? asset.variant.label);

test('처음에는 품목 76종과 박스 15종을 모두 보여준다', () => {
  const { assets } = find(INITIAL_FILTER);
  assert.equal(assets.filter(({ kind }) => kind === 'item').length, 76);
  assert.equal(assets.filter(({ kind }) => kind === 'box').length, 15);
});

test('목록에 없는 짐과 규격이 없는 박스에는 다른 짐의 이미지를 쓰지 않는다', () => {
  assert.equal(getAssetImage(null), null);
  assert.equal(getAssetImage('unknown'), null);
  assert.equal(getBoxImage(null), null);
});

test('공간과 종류를 함께 고르면 둘 다 맞는 짐만 남는다', () => {
  const filter = setKind(setSpace(INITIAL_FILTER, 'main-bedroom'), 'climate');
  assert.deepEqual(names(filter), ['벽걸이 에어컨']);
});

test('박스는 공간이 없어 박스를 고르면 공간이, 공간을 고르면 박스가 풀린다', () => {
  const boxes = setKind(setSpace(INITIAL_FILTER, 'kitchen'), 'box');
  assert.equal(boxes.spaceId, ALL);
  assert.equal(names(boxes).length, 15);
  assert.equal(setSpace(boxes, 'kitchen').kind, ALL);
});

test('공간을 바꿔 고른 종류가 비면 종류를 푼다', () => {
  const beds = setKind(setSpace(INITIAL_FILTER, 'main-bedroom'), 'bed');
  const laundry = setSpace(beds, 'laundry');
  assert.equal(laundry.kind, ALL);
  assert.ok(names(laundry).includes('세탁기'));
  assert.equal(setSpace(beds, 'kids-room').kind, 'bed');
});

test('검색을 시작하면 전체에서 찾고 이어서 고른 종류로 거른다', () => {
  const kitchen = setSpace(INITIAL_FILTER, 'kitchen');
  const searched = setQuery(kitchen, '의자');
  assert.equal(searched.spaceId, ALL);
  assert.ok(names(searched).includes('사무용 의자'));
  assert.ok(names(searched).includes('식탁의자'));

  const narrowed = setSpace(searched, 'kitchen');
  assert.ok(names(narrowed).includes('식탁의자'));
  assert.ok(!names(narrowed).includes('사무용 의자'));
  assert.equal(setQuery(narrowed, '의자 ').spaceId, 'kitchen');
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
    getAssetImage(item.id, variantId),
    `/images/moving-truck/variants/${variantId}.webp`
  );
});

test('여러 브랜드가 맞는 검색어는 브랜드를 고정하지 않는다', () => {
  const [tv] = find(setQuery(INITIAL_FILTER, '75인치 TV')).assets;
  assert.equal(tv.brand, null);
});

test('이제 없는 규격이면 품목의 대표 그림을 쓴다', () => {
  assert.equal(
    getAssetImage('sofa', 'sofa-removed'),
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

test('종류별 개수는 고른 공간과 검색어를 따른다', () => {
  const counts = countKinds(MOVING_DATA, setSpace(INITIAL_FILTER, 'laundry'));
  assert.equal(counts.get('box') ?? 0, 0);
  assert.equal(counts.get('laundry-cleaning'), 4);
  assert.equal(counts.get('kitchen-appliance') ?? 0, 0);
  assert.equal(countKinds(MOVING_DATA, INITIAL_FILTER).get('box'), 15);
});
