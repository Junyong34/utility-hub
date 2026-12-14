import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('보유세는 2026년 세액을 계산하고 2027년으로 바꾸면 납세자와 일정만 표시한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/holding-tax-calculator');
  await expect(
    page.getByRole('heading', { name: '보유세 계산기', level: 1 })
  ).toBeVisible();
  await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(
    0
  );
  const year = page.getByLabel('과세 연도');
  await expect(year).toContainText('2026');
  await chooseSelectOption(page, page.getByLabel('소유 형태'), 'sole');
  await chooseSelectOption(page, page.getByLabel('세대 구분'), 'single');
  await page.getByLabel('만 나이').fill('70');
  await page.getByLabel('보유 기간 (년)').fill('15');
  const price = page.getByLabel('공시가격 (원)', { exact: true });
  await price.fill('1400000000');
  await expect(price).toHaveValue('1,400,000,000');
  await chooseSelectOption(page, page.getByLabel('도시지역분 적용'), 'yes');
  const button = page.getByRole('button', { name: '보유세 계산하기' });
  await button.press('Enter');
  const result = page.getByRole('region', { name: '보유세 확인 결과' });
  await expect(result).toBeFocused();
  await expect(result).toContainText('3,242,160원');
  await expect(result).toContainText('76,800원');
  await expect(
    result.getByRole('link', { name: '이사 플래너 열기' })
  ).toHaveAttribute('href', '/tools/move-in-planner');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
  await chooseSelectOption(page, year, '2027');
  await expect(result).toHaveCount(0);
  const closing = page.getByLabel('잔금일');
  await closing.fill('2027-06-01');
  const dates = page.getByRole('button', { name: '과세 기준과 납기 확인' });
  await dates.press('Enter');
  await expect(result).toContainText('매수인');
  await expect(result).toContainText('2027-08-02');
  await expect(result).not.toContainText('3,242,160원');
  await closing.fill('2027-06-02');
  await dates.press('Enter');
  await expect(result).toContainText('매도인');
  await expect(page).toHaveURL(/\/tools\/holding-tax-calculator$/);
});

test('세대 구분을 먼저 고른 뒤 소유 형태를 선택해도 여러 채를 합산한다', async ({
  page,
}) => {
  await page.goto('/tools/holding-tax-calculator');
  await chooseSelectOption(page, page.getByLabel('세대 구분'), 'general');
  await chooseSelectOption(page, page.getByLabel('소유 형태'), 'sole');
  await page.getByRole('button', { name: '주택 추가' }).click();
  for (const field of await page
    .getByLabel('공시가격 (원)', { exact: true })
    .all())
    await field.fill('500000000');
  for (const field of await page.getByLabel('도시지역분 적용').all())
    await chooseSelectOption(page, field, 'no');
  await page.getByRole('button', { name: '보유세 계산하기' }).click();
  const report = page.getByRole('region', { name: '보유세 확인 결과' });
  await expect(report).toContainText('60,000,000원');
  await chooseSelectOption(page, page.getByLabel('소유 형태'), 'other');
  await expect(report).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('공동명의');
});
