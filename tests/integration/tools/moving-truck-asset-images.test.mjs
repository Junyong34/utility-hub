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

test('짐 고르기의 품목과 박스 카드에는 모두 이미지 파일이 있다', () => {
  const missing = findAssets(MOVING_DATA, INITIAL_FILTER)
    .assets.map(asset =>
      asset.kind === 'item'
        ? getAssetImage(asset.item.id)
        : getBoxImage(asset.variant.id)
    )
    .filter(
      path =>
        !path || !existsSync(new URL(`../../../public${path}`, import.meta.url))
    );
  assert.deepEqual(missing, []);
});
