import test from 'node:test';
import assert from 'node:assert/strict';

test('sitemap includes rainy day places category and hub post', async () => {
  const { collectBlogCategoryEntries, collectBlogPostEntries } =
    await import('./sitemap.ts');

  const categoryUrls = collectBlogCategoryEntries().map(entry => entry.url);
  const postUrls = collectBlogPostEntries().map(entry => entry.url);

  assert.equal(
    categoryUrls.some(url => url.endsWith('/blog/places')),
    true
  );
  assert.equal(
    postUrls.some(url =>
      url.endsWith('/blog/places/capital-area-rainy-day-indoor-places')
    ),
    true
  );
});

test('sitemap uses the latest verified update date for refreshed posts', async () => {
  const { collectBlogPostEntries } = await import('./sitemap.ts');
  const { getPostBySlug } = await import('../blog/posts.ts');

  const slug = 'national-children-museum-parking';
  const post = getPostBySlug(slug, 'parking');
  const entry = collectBlogPostEntries().find(item =>
    item.url.endsWith(`/blog/parking/${slug}`)
  );

  assert.ok(post?.updatedAt);
  assert.equal(entry?.lastModified, post.updatedAt);
});

test('parking category sitemap reflects refreshed post dates', async () => {
  const { collectBlogCategoryEntries } = await import('./sitemap.ts');
  const { getPostsByCategory } = await import('../blog/posts.ts');

  const entry = collectBlogCategoryEntries().find(item =>
    item.url.endsWith('/blog/parking')
  );
  const postDates = getPostsByCategory('parking')
    .map(post => Date.parse(post.updatedAt ?? post.date))
    .filter(Number.isFinite);

  assert.ok(postDates.length > 0);
  assert.equal(Date.parse(entry?.lastModified), Math.max(...postDates));
});

test('sitemap omits lastmod when a route has no tracked content change', async () => {
  const {
    collectStaticPageEntries,
    collectBlogPaginationEntries,
    collectToolEntries,
  } = await import('./sitemap.ts');

  const datedStaticPaths = collectStaticPageEntries()
    .filter(entry => entry.lastModified)
    .map(entry => new URL(entry.url).pathname);
  const datedPagination = collectBlogPaginationEntries().filter(
    entry => entry.lastModified
  );
  const lottoStats = collectToolEntries().find(entry =>
    entry.url.endsWith('/tools/lotto/stats')
  );

  assert.deepEqual(datedStaticPaths, ['/blog', '/tools']);
  assert.deepEqual(datedPagination, []);
  assert.ok(lottoStats);
  assert.equal(lottoStats.lastModified, undefined);
});

test('sitemap XML includes a supplied date and omits unknown dates', async () => {
  const { generateSitemapXml } = await import('./sitemap.ts');

  const xml = generateSitemapXml([
    { url: 'https://example.test/dated', lastModified: '2026-01-02' },
    { url: 'https://example.test/undated' },
  ]);

  assert.deepEqual(
    [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(([, date]) => date),
    ['2026-01-02T00:00:00.000Z']
  );
});

test('sitemap excludes every closed place search URL', async () => {
  const { collectSitemapEntries } = await import('./sitemap.ts');

  const placeUrls = collectSitemapEntries()
    .map(entry => new URL(entry.url).pathname)
    .filter(
      pathname => pathname === '/places' || pathname.startsWith('/places/')
    );

  assert.deepEqual(placeUrls, []);
});

test('sitemap lists housing hubs and leaves noindex tools out', async () => {
  const { collectSitemapEntries } = await import('./sitemap.ts');

  const pathnames = collectSitemapEntries().map(
    entry => new URL(entry.url).pathname
  );

  assert.deepEqual(
    {
      homeBuying: pathnames.includes('/home-buying'),
      apartments: pathnames.includes('/home-buying/apartments'),
      apartmentsReport: pathnames.includes('/home-buying/apartments/report'),
      moving: pathnames.includes('/moving'),
      pyeongCalculator: pathnames.includes('/tools/pyeong-calculator'),
      mortgageRates: pathnames.includes('/mortgage-rates'),
      homeCheck: pathnames.includes('/tools/home-check'),
      ogStudio: pathnames.includes('/tools/og-image-studio'),
      planner: pathnames.some(pathname =>
        pathname.startsWith('/tools/move-in-planner')
      ),
    },
    {
      homeBuying: true,
      apartments: true,
      apartmentsReport: true,
      moving: true,
      pyeongCalculator: true,
      mortgageRates: false,
      homeCheck: false,
      ogStudio: false,
      planner: false,
    }
  );
});

test('sitemap includes unfiltered blog pagination URLs', async () => {
  const { collectBlogPaginationEntries } = await import('./sitemap.ts');
  const { getAllPosts } = await import('../blog/posts.ts');
  const { queryBlogPostsPage } = await import('../blog/pagination.ts');

  const urls = collectBlogPaginationEntries().map(entry => entry.url);
  const totalPages = queryBlogPostsPage(getAllPosts()).totalPages;

  assert.equal(urls.includes('https://www.zento.kr/blog?page=1'), false);

  for (let page = 2; page <= totalPages; page += 1) {
    assert.equal(
      urls.includes(`https://www.zento.kr/blog?page=${page}`),
      true,
      `blog page ${page} missing from sitemap`
    );
  }
});

test('tool sitemap entries use updatedAt over publishedAt when present', async () => {
  const { collectToolEntries } = await import('./sitemap.ts');
  const { getAllToolConfigs } =
    await import('../../modules/tools/catalog/public.ts');

  const tools = getAllToolConfigs();
  const entries = collectToolEntries();

  const toolWithUpdatedAt = tools.find(tool => tool.updatedAt);
  const toolWithoutUpdatedAt = tools.find(tool => !tool.updatedAt);

  assert.ok(toolWithUpdatedAt, 'expected at least one tool with updatedAt set');
  assert.ok(
    toolWithoutUpdatedAt,
    'expected at least one tool without updatedAt set'
  );

  const updatedEntry = entries.find(entry =>
    entry.url.endsWith(`/tools/${toolWithUpdatedAt.id}`)
  );
  const publishedOnlyEntry = entries.find(entry =>
    entry.url.endsWith(`/tools/${toolWithoutUpdatedAt.id}`)
  );

  assert.ok(updatedEntry);
  assert.equal(updatedEntry.lastModified, toolWithUpdatedAt.updatedAt);

  assert.ok(publishedOnlyEntry);
  assert.equal(
    publishedOnlyEntry.lastModified,
    toolWithoutUpdatedAt.publishedAt
  );
});

test('sitemap includes blog category pagination URLs only when needed', async () => {
  const { collectBlogPaginationEntries } = await import('./sitemap.ts');
  const { getAllCategories, getPostsByCategory } =
    await import('../blog/posts.ts');
  const { queryBlogPostsPage } = await import('../blog/pagination.ts');

  const urls = collectBlogPaginationEntries().map(entry => entry.url);

  for (const category of getAllCategories()) {
    const totalPages = queryBlogPostsPage(
      getPostsByCategory(category.slug)
    ).totalPages;

    assert.equal(
      urls.includes(`https://www.zento.kr/blog/${category.slug}?page=1`),
      false
    );

    for (let page = 2; page <= totalPages; page += 1) {
      assert.equal(
        urls.includes(
          `https://www.zento.kr/blog/${category.slug}?page=${page}`
        ),
        true,
        `${category.slug} blog page ${page} missing from sitemap`
      );
    }
  }
});
