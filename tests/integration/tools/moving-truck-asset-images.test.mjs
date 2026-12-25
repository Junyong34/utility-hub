import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';

import {
  INITIAL_FILTER,
  findAssets,
  getAssetImage,
  getBoxImage,
} from '../../../modules/tools/moving-truck-calculator/client/form/asset-catalog.ts';
import { MOVING_DATA } from '../../../modules/tools/moving-truck-calculator/domain/data.ts';

const exists = path =>
  Boolean(path) &&
  existsSync(new URL(`../../../public${path}`, import.meta.url));

test('짐 고르기의 품목과 박스 카드에는 모두 이미지 파일이 있다', () => {
  const missing = findAssets(MOVING_DATA, INITIAL_FILTER)
    .assets.map(asset =>
      asset.kind === 'item'
        ? getAssetImage(asset.item.id)
        : getBoxImage(asset.variant.id)
    )
    .filter(path => !exists(path));
  assert.deepEqual(missing, []);
});

test('모든 예시 규격에는 그 제품의 이미지 파일이 있다', () => {
  const missing = MOVING_DATA.items.flatMap(({ id, variants }) =>
    variants
      .map(variant => getAssetImage(id, variant.id))
      .filter(path => !path?.includes('/variants/') || !exists(path))
  );
  assert.deepEqual(missing, []);
});
