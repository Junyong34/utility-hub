import { expect, test } from '@playwright/test';

test('개발 미리보기에서 잔금일에 따른 납세자를 확인하고 미확정 세액을 표시하지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const path = '/tools/holding-tax-calculator';
  await page.goto(path);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    'content',
    /noindex/
  );
  await page.getByLabel('잔금일').fill('2027-06-01');
  const submit = page.getByRole('button', { name: '과세 기준과 납기 확인' });
  await page.getByRole('checkbox', { name: /주택 자료/ }).press('Tab');
  await expect(submit).toBeFocused();
  await submit.press('Enter');
  await expect(
    page.getByRole('region', { name: '보유세 확인 결과' })
  ).toBeFocused();
  await expect(page.getByText(/재산세 납세자 예상은 매수인/)).toBeVisible();
  await expect(
    page.getByText(/2027년 보유세는 아직 계산할 수 없습니다/)
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: '이사 플래너 열기' })
  ).toHaveAttribute('href', '/tools/move-in-planner');
  await expect(page.getByText(/2027-08-02/)).toBeVisible();
  await page.getByRole('checkbox', { name: /주택 자료/ }).check();
  await page.getByLabel('공시가격').fill('1400000000');
  await page.getByLabel('주택 수').fill('1');
  await page.getByLabel('실거주 여부').selectOption('yes');
  await page.getByLabel('거주 기간').fill('60');
  await page.getByLabel('만 나이').fill('62');
  await page.getByLabel('소유 지분').fill('100');
  await page.getByLabel('조정대상지역 여부').selectOption('no');
  await page.getByLabel('잔금일').fill('2027-06-02');
  await submit.press('Enter');
  await expect(page.getByText(/재산세 납세자 예상은 매도인/)).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
});
