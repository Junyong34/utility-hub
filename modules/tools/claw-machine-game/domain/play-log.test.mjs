import assert from 'node:assert/strict';
import test from 'node:test';

import { formatPlayLog } from './play-log.ts';

test('기록을 복사하면 판마다 기계, 난이도, 인형 수, 조준 시간, 결과가 한 줄씩 나온다', () => {
  const text = formatPlayLog([
    {
      machine: 'medium',
      dollCount: 7,
      difficulty: 'easy',
      names: ['티라노'],
      missReason: null,
      aimedSeconds: 8,
    },
    {
      machine: 'small',
      dollCount: 18,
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
      '1판 인형뽑기 쉬움 인형 7개 8초 성공(티라노)',
      '2판 꼬마뽑기 어려움 인형 18개 20초 인형에 닿지 않았어요',
    ].join('\n')
  );
});
