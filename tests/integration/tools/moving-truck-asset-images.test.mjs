import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';

import { getAssetImage } from '../../../modules/tools/moving-truck-calculator/client/form/asset-image.ts';
import { MOVING_DATA } from '../../../modules/tools/moving-truck-calculator/domain/data.ts';

/** 카드에 쓰는 작은 그림과 크게 볼 때 쓰는 그림이 모두 있어야 한다. */
const findMissing = keys =>
  keys
    .flatMap(key => Object.values(getAssetImage(key) ?? { none: key }))
    .filter(
      path =>
        typeof path !== 'string' ||
        !existsSync(new URL(`../../../public${path}`, import.meta.url))
    );

test('짐 고르기의 품목과 박스 카드에는 모두 이미지 파일이 있다', () => {
  assert.deepEqual(
    findMissing([
      ...MOVING_DATA.items.map(({ id }) => ({ itemId: id, variantId: null })),
      ...MOVING_DATA.boxPresets.map(({ id }) => ({
        itemId: null,
        variantId: id,
      })),
    ]),
    []
  );
});

test('모든 예시 규격에는 그 제품의 이미지 파일이 있다', () => {
  const keys = MOVING_DATA.items.flatMap(({ id, variants }) =>
    variants.map(variant => ({ itemId: id, variantId: variant.id }))
  );
  assert.deepEqual(
    keys.filter(key => !getAssetImage(key).large.includes('/variants/')),
    []
  );
  assert.deepEqual(findMissing(keys), []);
});
