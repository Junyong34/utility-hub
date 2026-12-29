import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import matter from 'gray-matter';

import {
  listToolNavigationItems,
  listToolsPageGroups,
} from '../../modules/tools/catalog/public.ts';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url));

test('생활 도구에서 로또 번호 추천 바로 다음에 인형뽑기 게임이 한 번 나온다', () => {
  const living = listToolsPageGroups().find(group => group.id === 'living');
  assert.deepEqual(
    living.tools.map(tool => tool.href),
    [
      '/tools/savings-calculator',
      '/tools/lotto',
      '/tools/claw-machine-game',
      '/tools/last-digit-game',
    ]
  );
});

test('인형뽑기는 정식 공개 전까지 검색 색인, 도구 전환 메뉴, 블로그에서 제외한다', () => {
  const page = String(read('app/(claw-game)/tools/claw-machine-game/page.tsx'));
  const guide = matter(
    String(read('content/posts/consumer/claw-machine-aiming-guide.md'))
  );

  assert.deepEqual(
    {
      isIndexed: !page.includes('index: false'),
      inSwitcher: listToolNavigationItems().some(
        ({ href }) => href === '/tools/claw-machine-game'
      ),
      isGuidePublished: guide.data.published !== false,
    },
    { isIndexed: false, inSwitcher: false, isGuidePublished: false }
  );
});
