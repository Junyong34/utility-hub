import { expect, test, type Page } from '@playwright/test';
import {
  mockApartmentLiveData,
  openSection,
  readDistrictCounts,
} from './live-data';

const COMPLEX_ID = 'kapt-A15721006';

async function searchAndSelectComplex(
  page: Page,
  query: string,
  complexId: string
) {
  await page.getByRole('searchbox').fill(query);
  await page.locator(`[data-complex-id="${complexId}"]`).click();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('지역을 바꾸면 그 지역 단지만 보이고 새로고침해도 지역이 유지된다', async ({
  page,
}) => {
  const liveRequests = await mockApartmentLiveData(page);
  const { total } = await readDistrictCounts('11470');
  await page.goto('/home-buying/apartments');

  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  await picker.getByRole('searchbox').fill('양천구');
  await picker.getByRole('button', { name: /서울 양천구 전체 보기/ }).click();
  await expect(page.getByText(`검색 결과 ${total}곳`)).toBeVisible();
  await expect(page.locator('[data-complex-id]')).toHaveCount(20);
  await expect(page.getByTestId('explore-list-load-more')).toBeVisible();
  await expect(page.locator(`[data-complex-id="${COMPLEX_ID}"]`)).toHaveCount(
    0
  );

  await page.reload();
  await expect(page.getByText(`검색 결과 ${total}곳`)).toBeVisible();
  await expect(
    page.getByRole('button', { name: '지역 선택 서울 양천구' })
  ).toBeVisible();
  expect(liveRequests).toEqual([]);
});

test('버튼을 눌러야 조회하고, 다시 방문하면 3일 동안 요청 없이 보여준다', async ({
  page,
}) => {
  const liveRequests = await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  await searchAndSelectComplex(page, '마곡엠밸리6단지', COMPLEX_ID);
  await expect(page.getByTestId('detail-sales-deferred')).toBeVisible();
  expect(liveRequests).toEqual([]);

  await openSection(page, '실거래가');
  await expect(page.getByTestId('detail-latest-price')).toBeVisible();
  await expect(page.locator('#explore-purchase-price')).not.toHaveValue('');
  expect(liveRequests).toEqual([`sales:${COMPLEX_ID}`]);

  await page.goto('about:blank');
  await page.goto('/home-buying/apartments');
  await searchAndSelectComplex(page, '마곡엠밸리6단지', COMPLEX_ID);
  await expect(page.getByTestId('detail-latest-price')).toBeVisible();
  expect(liveRequests).toEqual([`sales:${COMPLEX_ID}`]);

  await page.evaluate(() => {
    for (const key of Object.keys(window.localStorage)) {
      if (!key.startsWith('zento:apartment-cache:')) continue;
      const entry = JSON.parse(window.localStorage.getItem(key)!);
      entry.savedAt -= 3 * 24 * 60 * 60 * 1000;
      window.localStorage.setItem(key, JSON.stringify(entry));
    }
  });
  await page.goto('about:blank');
  await page.goto('/home-buying/apartments');
  await searchAndSelectComplex(page, '마곡엠밸리6단지', COMPLEX_ID);
  await expect(page.getByTestId('detail-sales-deferred')).toBeVisible();
});

test('직접 입력한 매수 희망가는 실거래가를 불러와도 바뀌지 않는다', async ({
  page,
}) => {
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  await searchAndSelectComplex(page, '마곡엠밸리6단지', COMPLEX_ID);
  const price = page.locator('#explore-purchase-price');
  await price.fill('950000000');
  await openSection(page, '실거래가');
  await expect(page.getByTestId('detail-latest-price')).toBeVisible();
  await expect(price).toHaveValue('950,000,000');
});

test('조회에 실패하면 이유를 알리고 다시 시도할 수 있다', async ({ page }) => {
  await mockApartmentLiveData(page);
  let shouldFail = true;
  await page.route('**/api/apartments/section', route =>
    shouldFail
      ? route.fulfill({
          status: 503,
          json: { error: '조회량이 많아 잠시 쉬고 있어요.' },
        })
      : route.fallback()
  );
  await page.goto('/home-buying/apartments');
  await searchAndSelectComplex(page, '마곡엠밸리6단지', COMPLEX_ID);
  await page.getByRole('button', { name: /최근 12개월 실거래가 보기/ }).click();

  const card = page.getByTestId('detail-sales-deferred');
  await expect(card.getByRole('alert')).toContainText('조회량이 많아');
  shouldFail = false;
  await card.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.getByTestId('detail-latest-price')).toBeVisible();
});
