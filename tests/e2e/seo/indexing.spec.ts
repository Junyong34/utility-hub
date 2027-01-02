import { expect, test } from '@playwright/test';
import { BRAND_ASSET_VERSION } from '../../../config/brand';

const PAGE_URL_TAG =
  /<(?:link\b[^>]*\srel=["']canonical["']|meta\b[^>]*\sproperty=["']og:url["'])/i;

function decodeHtmlEntities(value: string) {
  return value.replaceAll('&amp;', '&');
}

function extractMetaContent(
  html: string,
  attrName: 'property' | 'name',
  attrValue: string
) {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const keyPattern = new RegExp(`\\s${attrName}=(["'])${attrValue}\\1`, 'i');

  for (const tag of metaTags) {
    if (!keyPattern.test(tag)) {
      continue;
    }

    const content = tag.match(/\scontent=(["'])(.*?)\1/i)?.[2];
    if (content !== undefined) {
      return decodeHtmlEntities(content);
    }
  }

  return null;
}

function readImageDimensions(buffer: Buffer, contentType: string) {
  if (contentType.includes('png')) {
    const pngSignature = '89504e470d0a1a0a';
    expect(buffer.subarray(0, 8).toString('hex')).toBe(pngSignature);
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }

  if (contentType.includes('webp')) {
    expect(buffer.toString('ascii', 0, 4)).toBe('RIFF');
    expect(buffer.toString('ascii', 8, 12)).toBe('WEBP');
    const chunk = buffer.toString('ascii', 12, 16);

    if (chunk === 'VP8X') {
      return {
        width: 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16)),
        height: 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16)),
      };
    }

    if (chunk === 'VP8 ') {
      return {
        width: buffer.readUInt16LE(26) & 0x3fff,
        height: buffer.readUInt16LE(28) & 0x3fff,
      };
    }

    if (chunk === 'VP8L') {
      const bits = buffer.readUInt32LE(21);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
      };
    }
  }

  throw new Error(`Unsupported OG image format: ${contentType}`);
}

function robotsDirectives(html: string) {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  return metaTags
    .filter(tag => /\sname=["']robots["']/i.test(tag))
    .flatMap(tag => {
      const content = tag.match(/\scontent=(["'])(.*?)\1/i)?.[2] ?? '';
      return content.split(',').map(value => value.trim().toLowerCase());
    })
    .filter(Boolean)
    .sort();
}

function rulesForAgent(robotsTxt: string, userAgent: string) {
  const groups = robotsTxt
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map(group => group.split(/\r?\n/));
  const groupsFor = (agent: string) =>
    groups.filter(group =>
      group.some(line => line.toLowerCase() === `user-agent: ${agent}`)
    );
  const specificGroups = groupsFor(userAgent.toLowerCase());
  const selectedGroups = specificGroups.length
    ? specificGroups
    : groupsFor('*');

  return selectedGroups.flat().flatMap(line => {
    const rule = /^(allow|disallow):[ \t]+(\S+)$/i.exec(line);
    return rule
      ? [{ allow: rule[1].toLowerCase() === 'allow', prefix: rule[2] }]
      : [];
  });
}

test('robots permits public page rendering and blocks unrelated APIs for crawlers', async ({
  request,
}) => {
  const response = await request.get('/robots.txt');
  expect(response.ok()).toBe(true);
  const robotsTxt = await response.text();
  expect(robotsTxt).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m);

  const expectedAccess = {
    '/blog?utm_source=test': true,
    '/tools/og-image-studio': true,
    '/_next/static/chunks/main.js': true,
    '/_next/image?url=%2Fog-images%2Fhome.webp&w=640&q=75': true,
    '/api/og/blog/parking/national-children-museum-parking': true,
    '/api/og/tools/pyeong-calculator': true,
    '/api/og/custom?title=Zento': true,
    '/api/posts': false,
    '/api/analytics/visitors': false,
    '/_next/webpack-hmr': false,
    '/admin/example': false,
    '/private/example': false,
  };

  for (const userAgent of ['Googlebot', 'Googlebot-Image', 'UnlistedCrawler']) {
    const rules = rulesForAgent(robotsTxt, userAgent);
    for (const [pathname, expected] of Object.entries(expectedAccess)) {
      const matching = rules.filter(rule => pathname.startsWith(rule.prefix));
      const longest = (allow: boolean) =>
        Math.max(
          0,
          ...matching
            .filter(rule => rule.allow === allow)
            .map(rule => rule.prefix.length)
        );
      expect(longest(true) >= longest(false), `${userAgent} ${pathname}`).toBe(
        expected
      );
    }
  }
});

test('OG studio serves a noindex directive in its initial HTML', async ({
  request,
}) => {
  const response = await request.get('/tools/og-image-studio');
  expect(response.ok()).toBe(true);
  expect(robotsDirectives(await response.text())).toEqual([
    'nofollow',
    'noindex',
  ]);
});

test('an unlisted tool does not inherit the homepage canonical or OG URL', async ({
  request,
}) => {
  const response = await request.get('/tools/home-check');
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(robotsDirectives(html)).toContain('noindex');
  expect(html).not.toMatch(PAGE_URL_TAG);
});

test('인형뽑기 게임은 검색에 나올 수 있고 사이트맵에 주소가 있다', async ({
  request,
}) => {
  const response = await request.get('/tools/claw-machine-game');
  expect(response.ok()).toBe(true);
  const html = await response.text();
  const directives = robotsDirectives(html);
  expect(directives).toContain('index');
  expect(directives).not.toContain('noindex');
  expect(html).toMatch(
    /<link\b[^>]*\srel="canonical"[^>]*\/tools\/claw-machine-game"/
  );

  const picture = '/images/claw-machine-game/shop-inside.webp';
  expect(extractMetaContent(html, 'property', 'og:image')).toContain(picture);
  expect(html).toMatch(new RegExp(`<img\\b[^>]*\\ssrc="${picture}"`));
  expect(html).toContain('max-image-preview:large');

  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap.match(/\/tools\/claw-machine-game<\/loc>/g)).toHaveLength(1);
});

test('a missing blog post returns a 404 with an unambiguous noindex directive', async ({
  request,
}) => {
  const response = await request.get('/blog/parking/seo-test-missing-post');
  expect(response.status()).toBe(404);
  const html = await response.text();

  expect(robotsDirectives(html)).toEqual(['noindex']);
  expect(html).not.toMatch(PAGE_URL_TAG);
});

for (const path of [
  '/seo-test-unknown-page',
  '/blog/parking/seo-test-missing-post',
]) {
  test(`${path} shows the site's Korean 404 page instead of the framework default`, async ({
    page,
  }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole('heading', { name: '페이지를 찾을 수 없습니다' })
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: '홈으로 돌아가기' })
    ).toHaveAttribute('href', '/');
  });
}

test('sitemap publishes a date for an updated article and omits an untracked hub date', async ({
  request,
}) => {
  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  const entries = [
    ...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g),
  ];
  const entryFor = (pathname: string) =>
    entries.find(([, loc]) => new URL(loc).pathname === pathname)?.[2];

  const hub = entryFor('/home-buying');
  expect(hub).toBeDefined();
  expect(hub).not.toContain('<lastmod>');
  expect(entryFor('/blog/parking/national-children-museum-parking')).toMatch(
    /<lastmod>\d{4}-\d{2}-\d{2}/
  );
});

test('public OG endpoints serve 1200x630 images', async ({ request }) => {
  const paths = [
    '/api/og/tools/loan-calculator',
    '/api/og/tools/dsr-calculator',
    '/api/og/tools/pyeong-calculator',
    '/api/og/blog/investment/hbf-ai-memory-investment',
    '/api/og/blog/parking/national-children-museum-parking',
    '/api/og/custom?title=Test',
  ];

  for (const ogPath of paths) {
    const response = await request.get(ogPath, { maxRedirects: 0 });
    expect(response.status(), ogPath).toBe(200);
    const contentType = response.headers()['content-type'] ?? '';
    expect(contentType, ogPath).toMatch(/^image\//);

    const body = await response.body();
    expect(body.length, `${ogPath} non-empty buffer`).toBeGreaterThan(0);
    expect(readImageDimensions(body, contentType), ogPath).toEqual({
      width: 1200,
      height: 630,
    });
  }
});

test('public routes and move-in-planner emit non-legacy OG and Twitter image metadata', async ({
  request,
}) => {
  const routeExpectations = [
    { path: '/', expectedSubstring: '/og-images/home-og-image.webp' },
    {
      path: '/home-buying',
      expectedSubstring: '/og-images/home-buying-og-image.webp',
    },
    {
      path: '/home-buying/apartments',
      expectedSubstring: '/og-images/apartments-og-image.webp',
    },
    {
      path: '/home-buying/apartments/report',
      expectedSubstring: '/og-images/apartments-report-og-image.webp',
    },
    { path: '/moving', expectedSubstring: '/og-images/moving-og-image.webp' },
    {
      path: '/mortgage-rates',
      expectedSubstring: '/og-images/mortgage-rates-og-image.webp',
    },
    { path: '/tools', expectedSubstring: '/og-images/tools-og-image.webp' },
    { path: '/blog', expectedSubstring: '/og-images/blog-og-image.webp' },
    {
      path: '/blog/parking',
      expectedSubstring: '/api/og/custom?',
      extraSubstrings: ['mascotEnabled=0', 'themePreset=cream'],
    },
    {
      path: '/benefits',
      expectedSubstring: '/og-images/benefits-og-image.webp',
    },
    { path: '/about', expectedSubstring: '/og-images/about-og-image.webp' },
    { path: '/faq', expectedSubstring: '/og-images/faq-og-image.webp' },
    {
      path: '/tools/move-in-planner',
      expectedSubstring: '/og-images/moving-og-image.webp',
    },
    {
      path: '/tools/loan-calculator',
      expectedSubstring: '/api/og/tools/loan-calculator',
    },
    {
      path: '/tools/lotto/stats',
      expectedSubstring: '/api/og/custom?',
      extraSubstrings: ['mascotEnabled=0', 'themePreset=cream'],
    },
    {
      path: '/blog/investment/hbf-ai-memory-investment',
      expectedSubstring: '/api/og/blog/investment/hbf-ai-memory-investment',
    },
  ];

  for (const route of routeExpectations) {
    const response = await request.get(route.path);
    expect(response.ok(), route.path).toBe(true);
    const html = await response.text();

    const ogImage = extractMetaContent(html, 'property', 'og:image');
    const twitterImage = extractMetaContent(html, 'name', 'twitter:image');

    expect(ogImage, `${route.path} og:image`).toBeTruthy();
    expect(twitterImage, `${route.path} twitter:image`).toBeTruthy();
    expect(ogImage, `${route.path} og:image`).toContain(
      route.expectedSubstring
    );
    expect(twitterImage, `${route.path} twitter:image`).toContain(
      route.expectedSubstring
    );

    if (route.expectedSubstring.startsWith('/og-images/')) {
      const versionedPath = `${route.expectedSubstring}?v=${BRAND_ASSET_VERSION}`;
      expect(ogImage, `${route.path} og:image version`).toContain(
        versionedPath
      );
      expect(twitterImage, `${route.path} twitter:image version`).toContain(
        versionedPath
      );
    }

    for (const extra of route.extraSubstrings ?? []) {
      expect(ogImage, `${route.path} og:image extra`).toContain(extra);
      expect(twitterImage, `${route.path} twitter:image extra`).toContain(
        extra
      );
    }

    for (const legacyFragment of [
      'main-og-image',
      'places-og-image',
      'mascot_dinosaur',
      '/og-images/post/',
    ]) {
      expect(ogImage, `${route.path} og:image legacy`).not.toContain(
        legacyFragment
      );
      expect(twitterImage, `${route.path} twitter:image legacy`).not.toContain(
        legacyFragment
      );
    }

    if (route.path === '/tools/move-in-planner') {
      expect(robotsDirectives(html)).toEqual(['nofollow', 'noindex']);
      expect(extractMetaContent(html, 'property', 'og:title')).toBeTruthy();
      expect(
        extractMetaContent(html, 'property', 'og:description')
      ).toBeTruthy();
      expect(extractMetaContent(html, 'name', 'twitter:card')).toBe(
        'summary_large_image'
      );
      expect(html).not.toMatch(PAGE_URL_TAG);
    }
  }
});

test('lotto round pages emit noindex/follow without duplicate FAQ/HowTo schemas or sample labels', async ({
  request,
}) => {
  const response = await request.get('/tools/lotto/round/1252');
  expect(response.ok()).toBe(true);
  const html = await response.text();

  expect(robotsDirectives(html)).toEqual(['follow', 'noindex']);
  expect(html).not.toContain('데이터: 샘플');
  expect(html).toContain('동행복권');

  const schemaTypes = [
    ...html.matchAll(
      /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => JSON.parse(json)['@type']);

  expect(schemaTypes).toContain('WebPage');
  expect(schemaTypes).toContain('WebApplication');
  expect(schemaTypes).not.toContain('FAQPage');
  expect(schemaTypes).not.toContain('HowTo');
});

test('manifest.json declares valid Zento metadata and every icon returns 200 PNG', async ({
  request,
}) => {
  const response = await request.get('/asset/manifest.json');
  expect(response.ok()).toBe(true);
  const manifest = (await response.json()) as {
    name: string;
    icons: Array<{ src: string; type: string }>;
  };

  expect(manifest.name).toContain('Zento');
  expect(manifest.icons.length).toBeGreaterThanOrEqual(4);

  for (const icon of manifest.icons) {
    const iconRes = await request.get(icon.src);
    expect(iconRes.status(), icon.src).toBe(200);
    expect(iconRes.headers()['content-type'], icon.src).toContain('image/png');
  }
});

test('/moving emits HowTo JSON-LD and /blog/parking emits ItemList JSON-LD', async ({
  request,
}) => {
  const movingHtml = await (await request.get('/moving')).text();
  const movingSchemas = [
    ...movingHtml.matchAll(
      /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => JSON.parse(json)['@type']);
  expect(movingSchemas).toContain('HowTo');

  const parkingHtml = await (await request.get('/blog/parking')).text();
  const parkingSchemas = [
    ...parkingHtml.matchAll(
      /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => JSON.parse(json)['@type']);
  expect(parkingSchemas).toContain('ItemList');
});

test('apartments explore and purchase report emit indexable SEO, canonical, JSON-LD, sitemap entries, and no pilot copy', async ({
  request,
}) => {
  const sitemapXml = await (await request.get('/sitemap.xml')).text();

  for (const routePath of [
    '/home-buying/apartments',
    '/home-buying/apartments/report',
  ]) {
    expect(sitemapXml).toContain(routePath);

    const response = await request.get(routePath);
    expect(response.ok(), routePath).toBe(true);
    const html = await response.text();

    const directives = robotsDirectives(html);
    expect(directives, `${routePath} robots`).toContain('index');
    expect(directives, `${routePath} robots`).toContain('follow');
    expect(directives, `${routePath} robots`).not.toContain('noindex');

    expect(html, `${routePath} canonical`).toMatch(
      new RegExp(
        `<link\\b[^>]*\\brel=["']canonical["'][^>]*\\bhref=["'][^"']*${routePath}["']`,
        'i'
      )
    );
    expect(extractMetaContent(html, 'property', 'og:url')).toContain(routePath);
    expect(extractMetaContent(html, 'name', 'keywords')).toBeTruthy();

    const schemaTypes = [
      ...html.matchAll(
        /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
      ),
    ].map(([, json]) => JSON.parse(json)['@type']);
    expect(schemaTypes, `${routePath} schemas`).toContain('WebSite');
    expect(schemaTypes, `${routePath} schemas`).toContain('Organization');
    expect(schemaTypes, `${routePath} schemas`).toContain('WebPage');
    expect(schemaTypes, `${routePath} schemas`).toContain('BreadcrumbList');
    expect(schemaTypes, `${routePath} schemas`).toContain('WebApplication');

    expect(html, `${routePath} pilot copy`).not.toContain('시범');
  }
});

test('loan, DSR, and savings pages render FAQ and guide links in initial HTML before JS', async ({
  request,
}) => {
  const pages = [
    {
      path: '/tools/loan-calculator',
      guideHref: '/blog/investment/loan-calculator-total-interest-guide',
      sampleQuestion: '원리금균등상환이 뭔가요?',
    },
    {
      path: '/tools/dsr-calculator',
      guideHref: '/blog/investment/loan-calculator-total-interest-guide',
      sampleQuestion: '스트레스 DSR',
    },
    {
      path: '/tools/savings-calculator',
      guideHref: '/blog/investment/savings-calculator-guide',
      sampleQuestion: '예금과 적금의 차이는 무엇인가요?',
    },
  ];

  for (const item of pages) {
    const response = await request.get(item.path);
    expect(response.status(), item.path).toBe(200);
    const html = await response.text();
    expect(html, `${item.path} guide link in initial HTML`).toContain(
      `href="${item.guideHref}"`
    );
    expect(html, `${item.path} FAQ heading in initial HTML`).toContain(
      '자주 묻는 질문'
    );
    expect(html, `${item.path} FAQ question in initial HTML`).toContain(
      item.sampleQuestion
    );
  }
});

test('last-digit-game omits unrendered FAQPage schema, lotto exposes H1, and blog posts emit Organization author + RSS discovery', async ({
  request,
}) => {
  const gameHtml = await (await request.get('/tools/last-digit-game')).text();
  const gameSchemas = [
    ...gameHtml.matchAll(
      /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => JSON.parse(json));
  expect(gameSchemas.map(s => s['@type'])).not.toContain('FAQPage');
  expect(JSON.stringify(gameSchemas)).toContain('1~15명');

  const lottoHtml = await (await request.get('/tools/lotto')).text();
  expect(lottoHtml).toMatch(/<h1\b[^>]*>[\s\S]*AI 로또 번호 추천[\s\S]*<\/h1>/);

  const blogListHtml = await (await request.get('/blog')).text();
  expect(blogListHtml).toContain('type="application/rss+xml"');
  expect(blogListHtml).not.toContain('모든 블로그 포스트');

  const postHtml = await (
    await request.get(
      '/blog/investment/apartment-purchase-extra-costs-checklist'
    )
  ).text();
  const postSchemas = [
    ...postHtml.matchAll(
      /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => JSON.parse(json));
  const article = postSchemas.find(s => s['@type'] === 'BlogPosting');
  expect(article?.author).toEqual(
    expect.objectContaining({
      '@type': 'Organization',
      name: 'Zento 편집실',
      url: expect.stringMatching(/\/about$/),
    })
  );
  expect(extractMetaContent(postHtml, 'property', 'og:image')).toContain(
    '/images/blog/apartment-purchase-extra-costs-checklist/extra-costs-breakdown-chart.webp'
  );

  const faqHtml = await (await request.get('/faq')).text();
  const faqSchemas = [
    ...faqHtml.matchAll(
      /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => JSON.parse(json));
  const faqPage = faqSchemas.find(s => s['@type'] === 'FAQPage');
  const questions = (faqPage?.mainEntity ?? []).map((q: { name: string }) =>
    q.name.replace(/\s+/g, ' ').trim()
  );
  expect(new Set(questions).size).toBe(questions.length);

  const rssResponse = await request.get('/rss.xml');
  expect(rssResponse.status()).toBe(200);
  expect(rssResponse.headers()['cache-control']).toContain(
    'stale-while-revalidate=86400'
  );
});
