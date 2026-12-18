import { expect, test } from '@playwright/test';
import { mockApartmentLiveData, openSection } from './live-data';

// 가양우성: 75㎡대 2건, 84㎡대 13건
const COMPLEX_ID = 'kapt-A15780002';

test('거래가 5건 미만인 면적에서는 차트 대신 이유를 안내하고 5건 이상이면 차트를 보여준다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  await page.locator(`[data-complex-id="${COMPLEX_ID}"]`).click();
  await openSection(page, '실거래가');

  const areas = page.getByRole('group', { name: '전용면적 선택' });
  const chart = page.getByTestId('apartment-price-scatter-chart');
  const notice = page.getByTestId('detail-chart-unavailable');

  await areas.getByRole('button', { name: '75㎡대' }).click();
  await expect(notice).toContainText('5건 미만');
  await expect(chart).toHaveCount(0);

  await areas.getByRole('button', { name: '84㎡대' }).click();
  await expect(chart).toBeVisible();
  await expect(notice).toHaveCount(0);
  await expect(
    chart.getByRole('list', { name: '차트 점 설명' }).getByRole('listitem')
  ).toContainText(['중개거래', '선택한 거래']);
});
