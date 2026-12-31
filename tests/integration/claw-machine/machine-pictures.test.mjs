import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';

import { MACHINE_IDS } from '../../../modules/tools/claw-machine-game/public.ts';

test('다음 기계로 안내할 그림이 가게의 기계마다 하나씩 있다', () => {
  const pictures = readdirSync(
    new URL(
      '../../../public/images/claw-machine-game/machines/',
      import.meta.url
    )
  );
  assert.deepEqual(
    pictures.toSorted(),
    MACHINE_IDS.map(id => `${id}.webp`).toSorted()
  );
});
