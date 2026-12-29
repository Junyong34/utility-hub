import assert from 'node:assert/strict';
import test from 'node:test';

import { formatPlayLog } from './play-log.ts';

test('기록을 복사하면 판마다 난이도, 조준 시간, 결과가 한 줄씩 나온다', () => {
  const text = formatPlayLog([
    {
      difficulty: 'easy',
      names: ['티라노'],
      missReason: null,
      aimedSeconds: 8,
    },
    {
      difficulty: 'hard',
      names: [],
      missReason: 'missed',
      aimedSeconds: 20,
    },
  ]);

  assert.equal(
    text,
    [
      '인형뽑기 시험: 2판 중 1판 성공',
      '1판 쉬움 8초 성공(티라노)',
      '2판 어려움 20초 인형에 닿지 않았어요',
    ].join('\n')
  );
});
