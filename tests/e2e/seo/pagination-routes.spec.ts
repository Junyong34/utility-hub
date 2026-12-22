import { expect, test } from '@playwright/test';

const BLOG_LISTS = ['/blog', '/blog/parking'];

test('blog list canonicals match WebPage JSON-LD for the requested page', async ({
  request,
}) => {
  for (const list of BLOG_LISTS) {
    for (const pageQuery of ['', '?page=2']) {
      const canonicalPath = `${list}${pageQuery}`;
      const separator = pageQuery ? '&' : '?';
      const url = `${canonicalPath}${separator}utm_source=seo-test`;
      const response = await request.get(url, { maxRedirects: 0 });
      expect(response.status(), url).toBe(200);

      const html = await response.text();
      const canonicalTags =
        html.match(/<link\b[^>]*\srel=["']canonical["'][^>]*>/gi) ?? [];
      expect(canonicalTags, url).toHaveLength(1);
      const canonical = canonicalTags[0]?.match(
        /\shref=["']([^"']+)["']/i
      )?.[1];
      expect(canonical, url).toMatch(/^https?:\/\//);
      expect(canonical, url).toBe(new URL(canonicalPath, canonical).href);

      const schemas: unknown[] = [
        ...html.matchAll(
          /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
        ),
      ].map(([, json]) => JSON.parse(json));
      expect(schemas, url).toContainEqual(
        expect.objectContaining({ '@type': 'WebPage', url: canonical })
      );

      const pagination = html.match(
        /<nav\b[^>]*\sdata-testid=["']blog-pagination-nav["'][^>]*>[\s\S]*?<\/nav>/i
      )?.[0];
      const adjacentPath = pageQuery ? list : `${list}?page=2`;
      expect(pagination, url).toContain(`href="${adjacentPath}"`);
    }
  }
});

test('explicit first blog pages redirect permanently and keep other query values', async ({
  request,
}) => {
  for (const list of BLOG_LISTS) {
    const samples = [
      { url: `${list}?page=1`, destination: list },
      {
        url: `${list}?utm_source=seo-test&page=1&tag=one&tag=two`,
        destination: `${list}?utm_source=seo-test&tag=one&tag=two`,
      },
    ];

    for (const { url, destination } of samples) {
      const response = await request.get(url, { maxRedirects: 0 });
      expect(response.status(), url).toBe(308);

      const rawLocation = response.headers().location;
      expect(rawLocation, url).toBeTruthy();

      const resolvedLocation = new URL(rawLocation, response.url());
      expect(resolvedLocation.href, url).not.toBe(response.url());
      expect(
        `${resolvedLocation.pathname}${resolvedLocation.search}`,
        url
      ).toBe(destination);

      const finalResponse = await request.get(destination, {
        maxRedirects: 0,
      });
      expect(finalResponse.status(), destination).toBe(200);
      const finalHtml = await finalResponse.text();
      const canonical = finalHtml.match(
        /<link\b[^>]*\srel=["']canonical["'][^>]*\shref=["']([^"']+)["']/i
      )?.[1];
      expect(canonical, destination).toBeTruthy();
      expect(new URL(canonical!).pathname, destination).toBe(list);
    }
  }
});

test('malformed, repeated, and out-of-range blog page numbers return 404', async ({
  request,
}) => {
  const invalidQueries = [
    'page=',
    'page=0',
    'page=-1',
    'page=999999',
    'page=9007199254740992',
    'page=1&page=2',
    'page=2&page=2',
    ...['1', '2'].flatMap(number =>
      [`0${number}`, `${number}x`, `${number}.0`, `${number}%0A`].map(
        value => `page=${value}`
      )
    ),
  ];

  for (const list of BLOG_LISTS) {
    for (const query of invalidQueries) {
      const url = `${list}?${query}`;
      const response = await request.get(url, { maxRedirects: 0 });
      expect(response.status(), url).toBe(404);
    }
  }
  const missingCategory = await request.get(
    '/blog/unknown-list-for-seo-test?page=1',
    {
      maxRedirects: 0,
    }
  );
  expect(missingCategory.status()).toBe(404);
});

test('lotto routes return 404 for noncanonical or unavailable rounds', async ({
  request,
}) => {
  const valid = await request.get('/tools/lotto/round/1252', {
    maxRedirects: 0,
  });
  expect(valid.status()).toBe(200);

  const invalidRounds = [
    '1252x',
    '01252',
    '1252.0',
    '1252%0A',
    '0',
    '-1',
    '9007199254740991',
  ];
  for (const round of invalidRounds) {
    const url = `/tools/lotto/round/${round}`;
    const response = await request.get(url, { maxRedirects: 0 });
    expect(response.status(), url).toBe(404);
  }
});
