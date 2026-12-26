import { expect, test, type Page } from '@playwright/test';

const FIRST_THUMB_SLUG = 'housing-tax-deduction-changes-2027';
const MANUAL_CHART_SLUGS = [
  'apartment-purchase-extra-costs-checklist',
  'national-housing-bond-cost-guide',
];

async function collectBlogEvents(page: Page) {
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    Object.assign(window, {
      __blogGaCalls: calls,
      gtag: (...args: unknown[]) => calls.push(args),
    });
  });

  return () =>
    page.evaluate(() =>
      (
        window as unknown as { __blogGaCalls: unknown[][] }
      ).__blogGaCalls.filter(([, name]) => String(name).startsWith('blog_'))
    );
}

test('첫 페이지 상위 10편은 전용 썸네일로, 미전환 글과 공유·상세 OG는 기존 이미지로 유지된다', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog');

  const cards = page.locator('a[href^="/blog/"] .aspect-\\[16\\/10\\]');
  await expect(cards).toHaveCount(20);

  for (let i = 0; i < 10; i += 1) {
    const img = cards.nth(i).locator('img');
    await expect(img).toHaveAttribute('alt', '');
    await expect(img).toHaveAttribute('src', /thumbnail-v1\.webp/);
    await expect(img).toHaveClass(/object-cover/);
    await expect(img).toHaveAttribute('sizes', /\(min-width: 1120px\) 308px/);
  }

  for (let i = 10; i < 20; i += 1) {
    const img = cards.nth(i).locator('img');
    await expect(img).toHaveAttribute('alt', '');
    await expect(img).toHaveClass(/object-contain/);
    await expect(img).toHaveClass(/p-2/);
  }

  // 2페이지 미전환 글은 기존 OG 표시 방식 유지
  await page.goto('/blog?page=2');
  const page2Img = page
    .locator('a[href^="/blog/"] .aspect-\\[16\\/10\\] img')
    .first();
  await expect(page2Img).toHaveAttribute('alt', '');
  await expect(page2Img).toHaveClass(/object-contain/);
  await expect(page2Img).toHaveClass(/p-2/);

  // 카테고리 페이지(/blog/investment)에서도 같은 썸네일 6편 유지
  await page.goto('/blog/investment');
  const investmentThumbs = page.locator(
    'a[href^="/blog/investment/"] img[src*="thumbnail-v1.webp"]'
  );
  await expect(investmentThumbs).toHaveCount(6);
  await expect(
    page.locator(
      `a[href="/blog/investment/${FIRST_THUMB_SLUG}"] img[src*="thumbnail-v1.webp"]`
    )
  ).toBeVisible();

  // 미전환 주차 카테고리는 기존 OG 표시 방식 유지
  await page.goto('/blog/parking');
  const parkingFirstImg = page
    .locator('a[href^="/blog/parking/"] .aspect-\\[16\\/10\\] img')
    .first();
  await expect(parkingFirstImg).toHaveAttribute('alt', '');
  await expect(parkingFirstImg).toHaveClass(/object-contain/);
  await expect(parkingFirstImg).toHaveClass(/p-2/);

  // ItemList 구조화 데이터는 기존 OG 이미지 계약 유지
  const listHtml = await (await request.get('/blog')).text();
  const listSchemas = [
    ...listHtml.matchAll(
      /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => JSON.parse(json));
  const itemList = listSchemas.find(s => s['@type'] === 'ItemList');
  expect(itemList?.itemListElement?.[0]?.image).toContain(
    `/api/og/blog/investment/${FIRST_THUMB_SLUG}`
  );
  expect(JSON.stringify(itemList)).not.toContain('thumbnail-v1.webp');

  // 수동 차트 2편 + 자동 OG 1편 상세 메타/JSON-LD 유지
  for (const slug of MANUAL_CHART_SLUGS) {
    const html = await (await request.get(`/blog/investment/${slug}`)).text();
    expect(html).not.toContain('thumbnail-v1.webp');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:image"');
    expect(html).toContain(`/images/blog/${slug}/`);
  }

  const autoHtml = await (
    await request.get(`/blog/investment/${FIRST_THUMB_SLUG}`)
  ).text();
  expect(autoHtml).not.toContain('thumbnail-v1.webp');
  expect(autoHtml).toContain(`/api/og/blog/investment/${FIRST_THUMB_SLUG}`);
});

test('이미지 로드 실패 시 1회만 기존 OG로 폴백하고 재실패 시 높이와 링크를 유지한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const requestedUrls: string[] = [];

  await page.route(
    `**/images/blog/${FIRST_THUMB_SLUG}/thumbnail-v1.webp*`,
    route => {
      requestedUrls.push(route.request().url());
      return route.abort();
    }
  );
  await page.route(`**/_next/image*${FIRST_THUMB_SLUG}*`, route => {
    requestedUrls.push(route.request().url());
    return route.abort();
  });
  await page.route(`**/api/og/blog/investment/${FIRST_THUMB_SLUG}*`, route => {
    requestedUrls.push(route.request().url());
    return route.abort();
  });

  await page.goto('/blog');
  const firstLink = page.locator(
    `a[href="/blog/investment/${FIRST_THUMB_SLUG}"]`
  );
  const imageBox = firstLink.locator('.aspect-\\[16\\/10\\]');
  await expect(firstLink).toBeVisible();
  const initialBox = await imageBox.boundingBox();
  expect(initialBox?.height).toBeGreaterThan(100);

  await expect(imageBox.locator('img')).toHaveCount(0);
  const finalBox = await imageBox.boundingBox();
  expect(
    Math.abs((finalBox?.height ?? 0) - (initialBox?.height ?? 0))
  ).toBeLessThan(2);

  // 무한 재요청 없이 제한된 횟수만 시도
  const countAfterFail = requestedUrls.length;
  await page.waitForTimeout(500);
  expect(requestedUrls.length).toBe(countAfterFail);
  expect(countAfterFail).toBeLessThanOrEqual(4);
});

test('블로그 목록은 주요 뷰포트·다크모드·키보드 탐색에서 깨지지 않는다', async ({
  page,
}) => {
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/blog');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow, `width=${width}`).toBe(false);
  }

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/blog');

  const firstLink = page.locator(
    `a[href="/blog/investment/${FIRST_THUMB_SLUG}"]`
  );
  const accessibleName = await firstLink.innerText();
  expect(accessibleName).toContain('2027년 달라지는 주택 공제');
  await firstLink.focus();
  await expect(firstLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(
    new RegExp(`/blog/investment/${FIRST_THUMB_SLUG}$`)
  );
});

test('블로그 GA4 이벤트는 검색어를 빼고 노출·클릭·상세 읽기를 1회씩 기록한다', async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 900 });
  const events = await collectBlogEvents(page);

  await page.goto('/blog');
  await page.clock.runFor(100);

  await expect
    .poll(async () => (await events()).length)
    .toBeGreaterThanOrEqual(1);
  const initialEvents = await events();
  expect(initialEvents[0]).toEqual([
    'event',
    'blog_list_view',
    {
      list_type: 'all',
      category_slug: 'all',
      page: 1,
      experiment_variant: 'thumbnail_v1',
      viewport_group: 'desktop',
    },
  ]);

  // 1초 노출 후 카드 view 기록
  await page.clock.runFor(1200);
  await expect
    .poll(async () =>
      (await events()).some(([, name]) => name === 'blog_card_view')
    )
    .toBe(true);

  const countViewsForFirst = async () =>
    (await events()).filter(
      ([, name, params]) =>
        name === 'blog_card_view' &&
        (params as { post_key?: string })?.post_key ===
          `investment/${FIRST_THUMB_SLUG}`
    ).length;

  expect(await countViewsForFirst()).toBe(1);

  // 검색 실행 시 검색어 문자열이 GA4에 실리지 않음
  const searchInput = page.getByPlaceholder(/검색/);
  if (await searchInput.isVisible()) {
    await searchInput.fill('비밀검색어123');
    await searchInput.press('Enter');
    await page.clock.runFor(200);
    const serialized = JSON.stringify(await events());
    expect(serialized).not.toContain('비밀검색어123');
  }

  // 새 검색 결과 첫 카드 즉시 클릭 시 card_view 선행 기록 + card_click + 상세 이동
  await page.goto('/blog');
  await page.clock.runFor(100);
  const firstLink = page.locator(
    `a[href="/blog/investment/${FIRST_THUMB_SLUG}"]`
  );
  await firstLink.click();
  await expect(page).toHaveURL(
    new RegExp(`/blog/investment/${FIRST_THUMB_SLUG}$`)
  );

  await expect
    .poll(async () =>
      (await events()).some(([, name]) => name === 'blog_card_click')
    )
    .toBe(true);

  // 상세 페이지에서 본문 25% 도달 + 15초 가시 체류 시 blog_post_read 1회 기록
  await page.evaluate(() => {
    const article = document.querySelector('article');
    if (article) {
      const rect = article.getBoundingClientRect();
      window.scrollTo(0, window.scrollY + rect.top + rect.height * 0.35);
    }
  });
  await page.clock.runFor(15_500);

  await expect
    .poll(
      async () =>
        (await events()).filter(([, name]) => name === 'blog_post_read').length
    )
    .toBe(1);

  // 새로고침 후에는 클릭 출처가 소비돼 재기록되지 않음
  await page.reload();
  await page.clock.runFor(16_000);
  expect(
    (await events()).filter(([, name]) => name === 'blog_post_read')
  ).toHaveLength(0);
});
