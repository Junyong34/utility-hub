import assert from 'node:assert/strict';
import test from 'node:test';

import { MOVING_DATA } from '../../domain/data.ts';
import { describeItemHint } from './item-hint.ts';

const hintOf = id =>
  describeItemHint(MOVING_DATA.items.find(item => item.id === id));

test('흔한 크기가 하나뿐인 품목은 그 크기를 보여준다', () => {
  assert.match(
    hintOf('bedding-bundle'),
    /^흔한 크기 [\d.]+ × [\d.]+ × [\d.]+cm$/
  );
});

test('품목마다 안내에 크기나 고를 수 있는 개수가 들어 있다', () => {
  const vague = MOVING_DATA.items
    .map(item => [item.name, describeItemHint(item)])
    .filter(([, hint]) => !/\d/.test(hint) && hint !== '크기 직접 입력');
  assert.deepEqual(vague, []);
});
