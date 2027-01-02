import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

import matter from 'gray-matter';

import { collectToolEntries } from '../../lib/seo/sitemap.ts';
import { buildToolMetadata } from '../../modules/tools/catalog/domain/metadata.ts';
import { buildToolStructuredData } from '../../modules/tools/catalog/domain/structured-data.ts';
import {
  getToolConfig,
  listToolNavigationItems,
  listToolsByGroup,
} from '../../modules/tools/catalog/public.ts';

const HREF = '/tools/claw-machine-game';

test('생활 도구에서 로또 번호 추천 바로 다음에 인형뽑기 게임이 한 번 나온다', () => {
  const living = listToolsByGroup().find(group => group.id === 'living');
  assert.deepEqual(
    living.tools.map(tool => tool.href),
    [
      '/tools/savings-calculator',
      '/tools/lotto',
      HREF,
      '/tools/last-digit-game',
    ]
  );
});

test('인형뽑기 게임은 도구 전환 메뉴와 사이트맵에 한 번씩 나온다', () => {
  assert.deepEqual(
    {
      inSwitcher: listToolNavigationItems().filter(({ href }) => href === HREF)
        .length,
      inSitemap: collectToolEntries().filter(
        ({ url }) => new URL(url).pathname === HREF
      ).length,
    },
    { inSwitcher: 1, inSitemap: 1 }
  );
});

test('인형뽑기 게임은 공유 카드와 구조화 데이터에 같은 게임 화면을 대표 그림으로 알린다', () => {
  const site = {
    name: 'Zento',
    url: 'https://www.zento.kr',
    ogImage: '/default.webp',
    locale: 'ko_KR',
    author: 'Zento',
    assetVersion: '1',
  };
  const tool = getToolConfig('claw-machine-game');
  const picture = `${site.url}/images/claw-machine-game/shop-inside.webp`;
  const metadata = buildToolMetadata(site, tool);
  const { webPage, application } = buildToolStructuredData(site, tool);

  assert.deepEqual(
    {
      openGraph: metadata.openGraph.images.map(image => image.url),
      twitter: metadata.twitter.images,
      page: webPage.primaryImageOfPage.url,
      application: application.image,
      fileExists: existsSync(
        new URL(`../../public${new URL(picture).pathname}`, import.meta.url)
      ),
    },
    {
      openGraph: [picture],
      twitter: [picture],
      page: picture,
      application: picture,
      fileExists: true,
    }
  );
});

test('인형뽑기 공략 글은 표를 새 기계로 다시 쓰기 전까지 공개하지 않는다', () => {
  const guide = matter(
    readFileSync(
      new URL(
        '../../content/posts/consumer/claw-machine-aiming-guide.md',
        import.meta.url
      ),
      'utf8'
    )
  );
  assert.equal(guide.data.published, false);
});

test('인형뽑기 전용 레이아웃은 방문 통계를 보내고 광고는 넣지 않는다', () => {
  const layout = readFileSync(
    new URL('../../app/(claw-game)/layout.tsx', import.meta.url),
    'utf8'
  );
  assert.deepEqual(
    {
      hasAnalytics: layout.includes(
        '{createGoogleTagScript(WEB_ANALYTICS_CONFIG)}'
      ),
      hasAds: /AdSenseScript|googlesyndication/.test(layout),
    },
    { hasAnalytics: true, hasAds: false }
  );
});
