import { expect, test } from '@playwright/test';

import {
  getToolGroupWithTools,
  listToolsByGroup,
} from '../../../modules/tools/catalog/public.ts';

const GROUPS = listToolsByGroup();
const REAL_ESTATE_GROUPS = GROUPS.filter(
  group => group.section === 'real-estate'
);
const LIVING_TOOLS = GROUPS.filter(group => group.section === 'living').flatMap(
  group => group.tools
);

const HUB_HREF_BY_GROUP: Record<string, string> = {
  'purchase-costs': '/home-buying',
  'loans-rates': '/mortgage-rates',
  renting: '/moving',
};

test.describe('/tools 허브', () => {
  test('종류 탭과 추천 섹션 없이 부동산 계산기·생활 도구 2개 묶음으로 렌더링한다', async ({
    page,
  }) => {
    await page.goto('/tools');

    await expect(
      page.getByRole('heading', { name: '필요한 계산과 비교를 찾아보세요' })
    ).toBeVisible();

    await expect(page.getByText('바로 쓰는 도구')).toHaveCount(0);
    await expect(page.getByText(/추천·실험형 도구/)).toHaveCount(0);

    const jumpNav = page.getByRole('navigation', { name: '도구 묶음 이동' });
    await expect(
      jumpNav.getByRole('button', { name: /부동산 계산기/ })
    ).toBeVisible();
    await expect(
      jumpNav.getByRole('button', { name: /생활 도구/ })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^전체\s+\d+$/ })
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: /^생성기\s+\d+$/ })
    ).toHaveCount(0);

    const realEstateSection = page.locator('#section-real-estate');
    await expect(
      realEstateSection.getByRole('heading', {
        level: 2,
        name: '부동산 계산기',
      })
    ).toBeVisible();

    for (const group of REAL_ESTATE_GROUPS) {
      const groupContainer = realEstateSection.locator(`#group-${group.id}`);
      await expect(
        groupContainer.getByRole('heading', { level: 3, name: group.name })
      ).toBeVisible();

      for (const tool of group.tools) {
        const toolLink = groupContainer.locator(`a[href="${tool.href}"]`);
        await expect(toolLink).toBeVisible();
      }

      const hubHref = HUB_HREF_BY_GROUP[group.id];
      if (hubHref) {
        await expect(
          groupContainer.locator(`a[href="${hubHref}"]`)
        ).toBeVisible();
      }
    }

    await expect(
      realEstateSection
        .locator('#group-renting')
        .getByRole('link', { name: '전세·월세 중개보수' })
    ).toHaveAttribute('href', '/tools/brokerage-fee-calculator');
  });

  test('생활 도구는 처음부터 펼쳐져 있고, 접어도 HTML DOM에 링크가 남으며 칩으로 다시 펼칠 수 있다', async ({
    page,
  }) => {
    await page.goto('/tools');

    const livingSection = page.locator('#section-living');
    const toggleButton = livingSection.getByRole('button', {
      name: /펼쳐보기|접기/,
    });

    await expect(
      livingSection.getByRole('heading', { level: 2, name: '생활 도구' })
    ).toBeVisible();
    await expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    for (const tool of LIVING_TOOLS) {
      await expect(
        livingSection.locator(`a[href="${tool.href}"]`)
      ).toBeVisible();
    }

    await toggleButton.click();
    await expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    for (const tool of LIVING_TOOLS) {
      const link = livingSection.locator(`a[href="${tool.href}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).not.toBeVisible();
    }

    await page
      .getByRole('navigation', { name: '도구 묶음 이동' })
      .getByRole('button', { name: /생활 도구/ })
      .click();

    await expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    for (const tool of LIVING_TOOLS) {
      await expect(
        livingSection.locator(`a[href="${tool.href}"]`)
      ).toBeVisible();
    }
  });

  test('생활 도구에서 인형뽑기를 검색해 게임을 열 수 있다', async ({
    page,
  }) => {
    await page.goto('/tools');
    await page.getByPlaceholder(/도구 검색/).fill('인형 뽑기');
    const living = page.getByRole('region', { name: '생활 도구' });
    await living.getByRole('link', { name: /인형뽑기 게임/ }).click();
    await expect(page).toHaveURL(/\/tools\/claw-machine-game$/);
    await expect(
      page.getByRole('heading', { level: 1, name: '인형뽑기 게임' })
    ).toBeVisible();
  });

  test('검색은 결과를 좁히고 생활 도구가 매칭되면 자동으로 펼친다', async ({
    page,
  }) => {
    await page.goto('/tools');

    const searchInput = page.getByPlaceholder(/도구 검색/);
    await searchInput.fill('DSR');

    await expect(page.locator('a[href="/tools/dsr-calculator"]')).toBeVisible();
    await expect(page.locator('a[href="/tools/lotto"]')).toHaveCount(0);

    await searchInput.fill('로또');

    const livingSection = page.locator('#section-living');
    await expect(
      livingSection.getByRole('button', { name: /접기|펼쳐보기/ })
    ).toHaveAttribute('aria-expanded', 'true');
    await expect(livingSection.locator('a[href="/tools/lotto"]')).toBeVisible();
    await expect(page.locator('a[href="/tools/dsr-calculator"]')).toHaveCount(
      0
    );

    await searchInput.fill('복비');
    await expect(page.getByRole('status')).toContainText('1개');
    await expect(
      page
        .locator('#section-real-estate')
        .locator('a[href="/tools/brokerage-fee-calculator"]')
    ).toHaveCount(1);

    await searchInput.fill('존재하지않는도구');
    await expect(page.getByText('검색 결과가 없습니다')).toBeVisible();
    await expect(page.getByText('다른 검색어를 시도해 보세요.')).toBeVisible();

    await page.getByRole('button', { name: '전체 도구 보기' }).click();
    await expect(searchInput).toHaveValue('');
    await expect(page.locator('a[href="/tools/dsr-calculator"]')).toBeVisible();
  });

  test('레거시 ?category 쿼리로 접근하면 해당 묶음 상태를 맞춘다', async ({
    page,
  }) => {
    await page.goto('/tools?category=generator');

    const livingSection = page.locator('#section-living');
    await expect(
      livingSection.getByRole('button', { name: /접기|펼쳐보기/ })
    ).toHaveAttribute('aria-expanded', 'true');
    await expect(livingSection.locator('a[href="/tools/lotto"]')).toBeVisible();
  });

  test('JSON-LD ItemList가 그룹 순서대로 도구를 포함한다', async ({ page }) => {
    await page.goto('/tools', { waitUntil: 'domcontentloaded' });

    const itemListUrls = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll(scripts => {
        for (const script of scripts) {
          const parsed = JSON.parse(script.textContent ?? 'null');
          if (parsed && parsed['@type'] === 'ItemList') {
            return parsed.itemListElement.map(
              (entry: { url: string }) => new URL(entry.url).pathname
            );
          }
        }
        return null;
      });

    expect(itemListUrls).toEqual(
      GROUPS.flatMap(group => group.tools.map(tool => tool.href))
    );
  });
});

test.describe('허브 화면 그룹 도구 카드', () => {
  test('/home-buying, /mortgage-rates, /moving에 각 그룹 도구가 노출된다', async ({
    page,
  }) => {
    const hubChecks = [
      { path: '/home-buying', groupId: 'purchase-costs' as const },
      { path: '/mortgage-rates', groupId: 'loans-rates' as const },
      { path: '/moving', groupId: 'renting' as const },
    ];

    for (const { path, groupId } of hubChecks) {
      const group = getToolGroupWithTools(groupId);
      expect(group).not.toBeNull();

      await page.goto(path, { waitUntil: 'domcontentloaded' });

      const section = page.getByRole('region', {
        name: `${group!.name} 계산기`,
      });
      await expect(section).toBeVisible();

      for (const tool of group!.tools) {
        await expect(section.locator(`a[href="${tool.href}"]`)).toBeVisible();
      }
    }
  });
});
