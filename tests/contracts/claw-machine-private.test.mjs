import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import matter from 'gray-matter';

import { TOOL_MANIFESTS } from '../../modules/tools/catalog/domain/catalog.ts';
import { CLAW_MACHINE_GAME_MANIFEST } from '../../modules/tools/claw-machine-game/public.ts';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url));

// 공개 단계에서 세 가지를 함께 바꾸고 이 파일을 지운다.
test('인형뽑기는 공개 전까지 검색, 도구 목록, 블로그에 나오지 않는다', () => {
  const page = String(read('app/(claw-game)/tools/claw-machine-game/page.tsx'));
  const guide = matter(
    String(read('content/posts/consumer/claw-machine-aiming-guide.md'))
  );

  assert.deepEqual(
    {
      isIndexed: !page.includes('index: false'),
      isListed: TOOL_MANIFESTS.some(
        ({ id }) => id === CLAW_MACHINE_GAME_MANIFEST.id
      ),
      isGuidePublished: guide.data.published !== false,
    },
    { isIndexed: false, isListed: false, isGuidePublished: false }
  );
});
