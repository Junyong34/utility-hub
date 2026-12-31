import { expect, test, type Page } from '@playwright/test';
import { mockApartmentLiveData } from '../apartments/live-data';

const EXPLORE_PATH = '/home-buying/apartments';
const PHONE = { width: 390, height: 844 };

const mobileMenu = (page: Page) =>
  page.getByRole('navigation', { name: '주 메뉴' });

test.describe('주 메뉴', () => {
  test('모바일에서 아파트 찾기로 가도 하단 메뉴가 남아 다른 화면으로 바로 이동한다', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await page.goto('/');
    const menu = mobileMenu(page);
    await expect(menu.getByRole('link')).toHaveText([
      '매매비용',
      '아파트',
      '이사',
      '도구',
      '블로그',
    ]);

    await menu.getByRole('link', { name: '아파트' }).click();
    await expect(page).toHaveURL(EXPLORE_PATH);
    await expect(menu).toBeInViewport();
    await expect(menu.locator('[aria-current="page"]')).toHaveText(['아파트']);

    await menu.getByRole('link', { name: '이사' }).click();
    await expect(page).toHaveURL('/moving');
    await expect(menu.locator('[aria-current="page"]')).toHaveText(['이사']);
  });

  test('단지를 고르면 계산 막대만 보이고 목록으로 돌아오면 하단 메뉴가 다시 보인다', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await mockApartmentLiveData(page);
    await page.goto(EXPLORE_PATH);
    const menu = mobileMenu(page);
    const calculationBar = page.getByTestId('explore-calculation-bar');

    await page.getByRole('searchbox').fill('마곡엠밸리6단지');
    await page.locator('[data-complex-id="kapt-A15721006"]').click();
    await expect(calculationBar).toBeVisible();
    await expect(menu).toBeHidden();

    await page.getByRole('button', { name: '검색 목록으로' }).click();
    await expect(calculationBar).toBeHidden();
    await expect(menu).toBeInViewport();
  });

  test('모바일 지도는 하단 메뉴 위에서 끝난다', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto(`${EXPLORE_PATH}?dataset=sample`);
    await page.getByRole('button', { name: '지도 보기' }).click();
    const map = page.locator('[data-map-adapter]');
    await expect(map).toBeVisible();

    const mapBox = (await map.boundingBox())!;
    const menuBox = (await mobileMenu(page).getByRole('list').boundingBox())!;
    expect(mapBox.y + mapBox.height).toBeLessThanOrEqual(menuBox.y);
  });

  test('지원하지 않는 지역의 집은 아파트 찾기에서 매매가 계산으로 바로 간다', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await page.goto(EXPLORE_PATH);
    await expect(
      page.getByText('서울·경기 단지를 찾을 수 있어요.')
    ).toBeInViewport();

    await page.getByRole('link', { name: '다른 지역은 매매가로 계산' }).click();
    await expect(page).toHaveURL('/home-buying#price');
    await expect(page.locator('#home-hero-sale-price')).toBeInViewport();
  });

  test('PC에서는 블로그를 보조 링크로 두고 현재 화면 하나만 표시한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying');
    const menu = page.getByRole('banner').getByRole('navigation');
    await expect(menu.getByRole('link')).toHaveText([
      '매매 비용',
      '아파트 찾기',
      '입주·이사',
      '전체 도구',
      '블로그',
    ]);
    await expect(menu.locator('[aria-current="page"]')).toHaveText([
      '매매 비용',
    ]);

    await menu.getByRole('link', { name: '아파트 찾기' }).click();
    await expect(page).toHaveURL(EXPLORE_PATH);
  });
});
