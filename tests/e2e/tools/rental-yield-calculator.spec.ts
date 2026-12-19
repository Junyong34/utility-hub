import { expect, test } from '@playwright/test';

test('주택 구입 비용을 가져와 직접 수정하고 임대수익률을 확인한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/home-buying-funds-calculator', {
    waitUntil: 'domcontentloaded',
  });
  await page.getByLabel('매매가', { exact: true }).fill('500000000');
  await Promise.all([
    page.waitForURL(/\/tools\/rental-yield-calculator$/),
    page
      .getByRole('button', { name: '임대수익률에 취득 비용 가져가기' })
      .click(),
  ]);

  await expect(page).toHaveURL(/\/tools\/rental-yield-calculator$/);
  await expect(page.getByLabel('매매가 (원)', { exact: true })).toHaveValue(
    '500,000,000'
  );
  const acquisitionCosts = page.getByLabel('취득 비용 (원)', { exact: true });
  // 5억 기본 조건에서 인지세 15만 + 취득세·교육세 550만 + 채권 127.4만
  // + 중개보수 220만 + 법무사 비용 84만을 전달한다.
  await expect(acquisitionCosts).toHaveValue('9,964,000');
  await expect(page.getByLabel('임대 전 토지거래허가 안내')).toContainText(
    '실거주'
  );
  await acquisitionCosts.fill('10000000');
  await expect(acquisitionCosts).toHaveValue('10,000,000');
  await page.getByLabel('월세 (원)', { exact: true }).fill('2500000');
  await page.getByLabel('연 대출 금리 (%)').press('Tab');
  const calculate = page.getByRole('button', { name: '임대수익률 계산' });
  await expect(calculate).toBeFocused();
  await calculate.press('Enter');

  const result = page.getByRole('region', { name: '임대수익률 결과' });
  await expect(
    result.getByText('총수익률', { exact: true }).locator('..')
  ).toContainText('6.00%');
  await expect(
    result.getByText('순수익률', { exact: true }).locator('..')
  ).toContainText('5.88%');
  await expect(result.getByText('총 매입비').locator('..')).toContainText(
    '5억 1,000만원'
  );
  await expect(page).toHaveURL(/\/tools\/rental-yield-calculator$/);
});
