import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { FOOTER_ITEMS, NAV_ITEMS } from '../../components/layout/nav-config.ts';
import { getAllToolConfigs } from '../../modules/tools/catalog/public.ts';
import { collectSitemapEntries } from '../../lib/seo/sitemap.ts';

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url));

function readRepoFile(relativePath) {
  return readFileSync(path.join(REPOSITORY_ROOT, relativePath), 'utf8');
}

test('A01 탐색·리포트 경로는 sitemap에 포함되고 주 메뉴에는 탐색만, footer와 tool catalog에는 둘 다 등록되지 않는다', () => {
  const newRoutes = [
    '/home-buying/apartments',
    '/home-buying/apartments/report',
  ];

  const sitemapPaths = collectSitemapEntries().map(
    entry => new URL(entry.url).pathname
  );
  const toolHrefs = getAllToolConfigs().map(tool => `/tools/${tool.id}`);
  const navHrefs = NAV_ITEMS.map(item => item.href);
  const footerHrefs = FOOTER_ITEMS.map(item => item.href);
  const footerSource = readRepoFile('components/layout/site-footer.tsx');

  for (const route of newRoutes) {
    assert.equal(sitemapPaths.includes(route), true);
    assert.equal(toolHrefs.includes(route), false);
    assert.equal(footerHrefs.includes(route), false);
    assert.equal(footerSource.includes(route), false);
  }
  assert.deepEqual(
    newRoutes.filter(route => navHrefs.includes(route)),
    ['/home-buying/apartments']
  );
});

test('탐색 레이아웃은 방문 통계만 넣고, 리포트 레이아웃은 방문 통계도 넣지 않는다', () => {
  const exploreLayout = readRepoFile('app/(apartments-explore)/layout.tsx');
  const reportLayout = readRepoFile('app/(purchase-report)/layout.tsx');

  for (const forbidden of [
    'AdSenseScript',
    'pagead2.googlesyndication.com',
    'FloatingShareButton',
    '@react-grab/mcp',
  ]) {
    assert.equal(
      exploreLayout.includes(forbidden),
      false,
      `탐색 레이아웃에 ${forbidden}가 포함되면 안 됩니다.`
    );
    assert.equal(
      reportLayout.includes(forbidden),
      false,
      `리포트 레이아웃에 ${forbidden}가 포함되면 안 됩니다.`
    );
  }

  assert.deepEqual(
    [exploreLayout, reportLayout].map(layout =>
      /google-tag|createGoogleTagScript|googletagmanager|gtag\(/.test(layout)
    ),
    [true, false]
  );

  assert.equal(
    reportLayout.includes('oapi.map.naver.com'),
    false,
    '리포트 레이아웃에는 네이버 지도 SDK가 포함되면 안 됩니다.'
  );
  assert.equal(exploreLayout.includes('index: false'), false);
  assert.equal(reportLayout.includes('index: false'), false);
  assert.match(exploreLayout, /createApartmentsExploreMetadataInput/);
  assert.match(reportLayout, /createPurchaseReportMetadataInput/);
});

test('개인 리포트 및 탐색 화면은 URL이나 GA4에 검색어·단지 ID·금융정보를 노출하지 않는다', () => {
  const exploreSource = readRepoFile(
    'modules/apartments/client/ApartmentExploreWorkspace.tsx'
  );
  const reportSource = readRepoFile(
    'modules/purchase-report/client/PurchaseReportWorkspace.tsx'
  );

  assert.equal(exploreSource.includes('useQueryState'), false);
  assert.equal(exploreSource.includes('useQueryStates'), false);
  assert.equal(exploreSource.includes('trackGaEvent'), false);
  assert.equal(reportSource.includes('useQueryState'), false);
  assert.equal(reportSource.includes('useQueryStates'), false);
  assert.equal(reportSource.includes('trackGaEvent'), false);
  assert.equal(reportSource.includes('localStorage'), false);
});
