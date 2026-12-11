import { expect, test } from '@playwright/test';

const PAGE_URL_TAG =
  /<(?:link\b[^>]*\srel=["']canonical["']|meta\b[^>]*\sproperty=["']og:url["'])/i;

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

test('a missing blog post returns a 404 with an unambiguous noindex directive', async ({
  request,
}) => {
  const response = await request.get('/blog/parking/seo-test-missing-post');
  expect(response.status()).toBe(404);
  const html = await response.text();

  expect(robotsDirectives(html)).toEqual(['noindex']);
  expect(html).not.toMatch(PAGE_URL_TAG);
});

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

test('public OG endpoints serve images', async ({ request }) => {
  const paths = [
    '/api/og/blog/parking/national-children-museum-parking',
    '/api/og/tools/pyeong-calculator',
    '/api/og/custom?title=Zento',
  ];

  for (const path of paths) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toMatch(/^image\//);
  }
});
