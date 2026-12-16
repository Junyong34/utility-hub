import { expect, test, type Page } from '@playwright/test';

const ALIGNED_PATHS = [
  '/home-buying',
  '/mortgage-rates',
  '/moving',
  '/tools',
  '/tools/acquisition-tax-calculator',
  '/tools/loan-calculator',
  '/blog',
  '/blog/investment',
  '/blog/investment/apartment-purchase-extra-costs-checklist',
] as const;

const JSONLD_PATH_EXPECTATIONS: Array<{
  path: string;
  expectedVisibleNames: string[];
}> = [
  { path: '/home-buying', expectedVisibleNames: ['홈', '매매 준비'] },
  { path: '/mortgage-rates', expectedVisibleNames: ['홈', '금리'] },
  { path: '/moving', expectedVisibleNames: ['홈', '입주·이사 준비'] },
  { path: '/tools', expectedVisibleNames: ['홈', '도구'] },
  { path: '/blog', expectedVisibleNames: ['홈', '블로그'] },
  { path: '/blog/investment', expectedVisibleNames: ['홈', '블로그', '투자'] },
];

async function readVisibleBreadcrumbNames(page: Page): Promise<string[]> {
  return page.locator('nav[aria-label="Breadcrumb"]').evaluate(nav => {
    const items = [...nav.querySelectorAll('a, [aria-current="page"]')];
    return items.map(el => el.textContent?.trim() ?? '').filter(Boolean);
  });
}

async function readJsonLdBreadcrumbNames(page: Page): Promise<string[] | null> {
  return page.evaluate(() => {
    const scripts = [
      ...document.querySelectorAll('script[type="application/ld+json"]'),
    ];
    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script.textContent || '{}') as {
          '@type'?: string;
          itemListElement?: Array<{ name?: string }>;
        };
        if (parsed['@type'] === 'BreadcrumbList' && parsed.itemListElement) {
          return parsed.itemListElement.map(item => item.name ?? '');
        }
      } catch {
        // ignore invalid json-ld
      }
    }
    return null;
  });
}

test.describe('5개 주 메뉴 및 대표 상세 브레드크럼 정렬·본문 폭 규칙', () => {
  test.describe.configure({ timeout: 120_000 });

  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    test(`${viewport.width}x${viewport.height}에서 홈 시작선과 모든 메뉴 브레드크럼 시작선이 1px 이내로 일치한다`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const homeStartX = await page
        .locator('main h1')
        .first()
        .evaluate(el => el.getBoundingClientRect().left);

      for (const path of ALIGNED_PATHS) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        const breadcrumbs = page.locator('nav[aria-label="Breadcrumb"]');
        await expect(breadcrumbs, `${path} breadcrumb count`).toHaveCount(1);

        const firstLinkLeft = await breadcrumbs
          .getByRole('link', { name: '홈' })
          .evaluate(el => el.getBoundingClientRect().left);

        expect(
          Math.abs(firstLinkLeft - homeStartX),
          `${path} @ ${viewport.width}px`
        ).toBeLessThanOrEqual(1);
      }
    });
  }

  test('wide/narrow 본문 폭, 가시 경로·JSON-LD 일치, 320~1024px 반응형 넘침·헤더 가림 없음을 확인한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const homeStartX = await page
      .locator('main h1')
      .first()
      .evaluate(el => el.getBoundingClientRect().left);

    // 허브 3종(/home-buying, /mortgage-rates, /moving) wide 본문 폭(960~1120px) 및 홈 시작선 정렬 확인
    for (const wideCheck of [
      { path: '/home-buying', selector: '#area' },
      { path: '/mortgage-rates', selector: 'main h1' },
      { path: '/moving', selector: 'main header' },
    ]) {
      await page.goto(wideCheck.path, { waitUntil: 'domcontentloaded' });
      const rect = await page
        .locator(wideCheck.selector)
        .first()
        .evaluate(el => {
          const r = el.getBoundingClientRect();
          return { left: r.left, width: r.width };
        });
      expect(rect.width, `${wideCheck.path} min width`).toBeGreaterThanOrEqual(
        960
      );
      expect(rect.width, `${wideCheck.path} max width`).toBeLessThanOrEqual(
        1120
      );
      expect(
        Math.abs(rect.left - homeStartX),
        `${wideCheck.path} left alignment`
      ).toBeLessThanOrEqual(1);
    }

    // 단일 컬럼 계산기 narrow 본문 폭(<= 768px) 유지 확인
    await page.goto('/tools/acquisition-tax-calculator', {
      waitUntil: 'domcontentloaded',
    });
    const narrowToolWidth = await page
      .locator('main h1')
      .first()
      .evaluate(el => el.getBoundingClientRect().width);
    expect(narrowToolWidth).toBeLessThanOrEqual(768);

    // 블로그 상세 읽기 폭 유지
    await page.goto(
      '/blog/investment/apartment-purchase-extra-costs-checklist',
      { waitUntil: 'domcontentloaded' }
    );
    const articleWidth = await page
      .locator('main article')
      .first()
      .evaluate(el => el.getBoundingClientRect().width);
    expect(articleWidth).toBeLessThanOrEqual(896);

    // 가시 브레드크럼과 JSON-LD BreadcrumbList 이름·순서 일치 확인
    for (const item of JSONLD_PATH_EXPECTATIONS) {
      await page.goto(item.path, { waitUntil: 'domcontentloaded' });
      const visible = await readVisibleBreadcrumbNames(page);
      const jsonLd = await readJsonLdBreadcrumbNames(page);
      expect(visible, `${item.path} visible`).toEqual(
        item.expectedVisibleNames
      );
      expect(jsonLd, `${item.path} jsonLd`).toEqual(item.expectedVisibleNames);
    }

    // 블로그 상세도 가시 경로와 JSON-LD 일치
    await page.goto(
      '/blog/investment/apartment-purchase-extra-costs-checklist',
      { waitUntil: 'domcontentloaded' }
    );
    const postVisible = await readVisibleBreadcrumbNames(page);
    const postJsonLd = await readJsonLdBreadcrumbNames(page);
    expect(postVisible).toEqual(postJsonLd);
    expect(postVisible.length).toBe(4);

    // 320·375·768·1024px에서 긴 경로 가로 넘침 없음 및 고정 헤더 가림 없음
    for (const width of [320, 375, 768, 1024]) {
      await page.setViewportSize({ width, height: 812 });
      for (const path of [
        '/home-buying',
        '/moving',
        '/blog/investment/apartment-purchase-extra-costs-checklist',
        '/tools/acquisition-tax-calculator',
        '/mortgage-rates',
      ]) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        const layout = await page.evaluate(() => {
          const nav = document.querySelector('nav[aria-label="Breadcrumb"]');
          const header = document.querySelector('body > header');
          const navRect = nav?.getBoundingClientRect();
          const headerRect = header?.getBoundingClientRect();
          const headerPos = header ? getComputedStyle(header).position : '';
          return {
            noHorizontalOverflow:
              document.documentElement.scrollWidth <= window.innerWidth,
            headerIsFixed: headerPos === 'fixed',
            breadcrumbTop: navRect?.top ?? 0,
            headerBottom: headerRect?.bottom ?? 0,
          };
        });
        expect(
          layout.noHorizontalOverflow,
          `${path} @ ${width}px overflow`
        ).toBe(true);
        if (layout.headerIsFixed) {
          expect(
            layout.breadcrumbTop,
            `${path} @ ${width}px obscured by fixed header`
          ).toBeGreaterThanOrEqual(layout.headerBottom - 1);
        }
      }
    }
  });
});
