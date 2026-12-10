import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import matter from 'gray-matter';

import { ALL_BENEFITS } from '../../content/benefits/index.ts';
import { ALL_PLACES } from '../../content/places/index.ts';
import { PLACE_PARKING_REDIRECTS } from '../../content/places/parking-redirects.ts';
import { getAllPosts, getPostBySlug } from '../../lib/blog/posts.ts';
import { collectSitemapEntries } from '../../lib/seo/sitemap.ts';
import nextConfig from '../../next.config.ts';

// 기준: docs/plans/2026-12-10-zento-housing-cost-transition-plan.md
// 「장소 검색 종료와 기존 주소」, 「장소 상세 → 주차 글 리디렉션」

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const POSTS_ROOT = path.join(REPOSITORY_ROOT, 'content/posts');
const CLOSED_KIDS_CAFE_POST = {
  categorySlug: 'benefits',
  slug: 'seoul-public-kids-cafe-guide',
};

// 마크다운 링크 `](/places...)`, HTML `href="/places..."` 형태의 장소 검색 링크.
// `/blog/places/...` 블로그 카테고리 링크는 포함하지 않는다.
const PLACE_SEARCH_LINK_PATTERN =
  /(?:\]\(|href=["'])(?:https:\/\/www\.zento\.kr)?\/places(?:[/?#)"']|$)/m;

function listMarkdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return listMarkdownFiles(entryPath);
    }

    return entry.name.endsWith('.md') ? [entryPath] : [];
  });
}

function readParkingPost(destination) {
  const slug = destination.replace('/blog/parking/', '');
  const filePath = path.join(POSTS_ROOT, 'parking', `${slug}.md`);

  return { slug, filePath, ...matter(readFileSync(filePath, 'utf8')) };
}

async function getConfiguredRedirects() {
  return (await nextConfig.redirects?.()) ?? [];
}

test('mapped place details redirect permanently to an existing parking post in one hop', async () => {
  const redirects = await getConfiguredRedirects();
  const placeRedirects = redirects.filter(({ source }) =>
    source.startsWith('/places')
  );
  const redirectSources = new Set(redirects.map(({ source }) => source));

  assert.deepEqual(
    placeRedirects.map(({ source, destination, permanent }) => ({
      source,
      destination,
      permanent,
    })),
    PLACE_PARKING_REDIRECTS.map(({ source, destination }) => ({
      source,
      destination,
      permanent: true,
    }))
  );

  for (const { source, destination } of placeRedirects) {
    const slug = destination.replace('/blog/parking/', '');

    assert.match(destination, /^\/blog\/parking\/[a-z0-9-]+$/, source);
    assert.ok(
      getPostBySlug(slug, 'parking'),
      `${source} → ${destination} 대상 주차 글이 공개 상태로 존재해야 합니다.`
    );
    assert.equal(
      redirectSources.has(destination),
      false,
      `${destination}가 다시 리디렉션되면 체인이 됩니다.`
    );
  }
});

test('place redirect mapping pairs one place detail with that same place parking post', () => {
  const placeById = new Map(ALL_PLACES.map(place => [place.id, place]));
  const sources = PLACE_PARKING_REDIRECTS.map(({ source }) => source);
  const destinations = PLACE_PARKING_REDIRECTS.map(
    ({ destination }) => destination
  );

  assert.equal(new Set(sources).size, sources.length, '상세 주소 중복');
  assert.equal(
    new Set(destinations).size,
    destinations.length,
    '같은 주차 글로 두 상세가 연결됨'
  );

  for (const { source, destination } of PLACE_PARKING_REDIRECTS) {
    const [, , region, placeId, ...rest] = source.split('/');
    const place = placeById.get(placeId);
    const { data } = readParkingPost(destination);

    assert.deepEqual(rest, [], `${source}는 /places/<region>/<placeId> 형식`);
    assert.ok(place, `${source}의 장소 데이터가 없습니다.`);
    assert.equal(place.region, region, `${source} region 불일치`);
    assert.deepEqual(
      data.placeIds,
      [placeId],
      `${destination}는 ${placeId} 한 곳의 주차만 다뤄야 합니다.`
    );
    assert.ok(
      data.title.includes(place.name.split(' ')[0]),
      `${destination} 제목에 장소명(${place.name})이 없습니다.`
    );
  }
});

test('closed place search URLs have no redirect besides mapped details', async () => {
  const mappedSources = new Set(
    PLACE_PARKING_REDIRECTS.map(({ source }) => source)
  );
  const redirects = await getConfiguredRedirects();

  assert.deepEqual(
    redirects
      .filter(
        ({ source }) =>
          source.startsWith('/places') || source.startsWith('/api/places')
      )
      .filter(({ source }) => !mappedSources.has(source))
      .map(({ source }) => source),
    []
  );
  assert.deepEqual(
    PLACE_PARKING_REDIRECTS.filter(({ source }) => /[:*(]/.test(source)),
    [],
    '패턴 source는 매핑되지 않은 상세까지 리디렉션합니다.'
  );
  assert.deepEqual(
    {
      placesRoute: existsSync(path.join(REPOSITORY_ROOT, 'app/places')),
      placesApiRoute: existsSync(path.join(REPOSITORY_ROOT, 'app/api/places')),
    },
    { placesRoute: false, placesApiRoute: false }
  );
});

test('mapped parking posts no longer link to their former place detail', () => {
  for (const { source, destination } of PLACE_PARKING_REDIRECTS) {
    const { content } = readParkingPost(destination);

    assert.equal(
      content.includes(`(${source})`),
      false,
      `${destination}가 리디렉션되는 ${source}를 링크합니다.`
    );
    assert.doesNotMatch(content, PLACE_SEARCH_LINK_PATTERN, destination);
  }
});

test('no blog post links to the closed place search', () => {
  const offenders = listMarkdownFiles(POSTS_ROOT)
    .filter(filePath =>
      PLACE_SEARCH_LINK_PATTERN.test(readFileSync(filePath, 'utf8'))
    )
    .map(filePath => path.relative(REPOSITORY_ROOT, filePath));

  assert.deepEqual(offenders, []);
});

test('sitemap excludes the closed place search and kids cafe guide', () => {
  const sitemapPaths = collectSitemapEntries().map(
    entry => new URL(entry.url).pathname
  );
  const closedPostPath = `/blog/${CLOSED_KIDS_CAFE_POST.categorySlug}/${CLOSED_KIDS_CAFE_POST.slug}`;

  assert.deepEqual(
    sitemapPaths.filter(
      pathname =>
        pathname === '/places' ||
        pathname.startsWith('/places/') ||
        pathname === closedPostPath
    ),
    []
  );
});

test('closed kids cafe guide is hidden from post listings, detail lookup and benefits', () => {
  const { categorySlug, slug } = CLOSED_KIDS_CAFE_POST;
  const closedPostPath = `/blog/${categorySlug}/${slug}`;

  assert.deepEqual(
    {
      detail: getPostBySlug(slug, categorySlug),
      listed: getAllPosts().some(
        post => post.categorySlug === categorySlug && post.slug === slug
      ),
      benefitLinks: ALL_BENEFITS.filter(
        benefit =>
          benefit.primaryActionHref === closedPostPath ||
          benefit.relatedPostSlug === slug
      ).map(benefit => benefit.id),
      linkedFromPosts: listMarkdownFiles(POSTS_ROOT)
        .filter(filePath =>
          readFileSync(filePath, 'utf8').includes(`(${closedPostPath})`)
        )
        .map(filePath => path.relative(REPOSITORY_ROOT, filePath)),
    },
    { detail: null, listed: false, benefitLinks: [], linkedFromPosts: [] }
  );
});
