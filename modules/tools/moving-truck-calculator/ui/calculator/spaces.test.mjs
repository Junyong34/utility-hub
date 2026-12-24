import assert from 'node:assert/strict';
import test from 'node:test';
import { getRowLabel } from './spaces.ts';

const createBox = (widthMm, depthMm, heightMm) => ({
  kind: 'box',
  name: '기타 박스',
  spaceId: 'etc',
  size: { widthMm, depthMm, heightMm },
});

test('내용물이 같은 박스도 크기가 다르면 이름으로 구분한다', () => {
  assert.deepEqual(
    [createBox(420, 300, 300), createBox(480, 370, 360)].map(getRowLabel),
    ['기타 박스 42 × 30 × 30cm', '기타 박스 48 × 37 × 36cm']
  );
});
