import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('모바일에서 부모의 증여세와 신고 기한을 확인하고 입력을 바꾸면 이전 결과가 사라진다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/gift-tax-calculator');
  const date = page.getByLabel('이번 증여일');
  await date.fill('2026-03-12');
  await chooseSelectOption(page, page.getByLabel('증여한 사람'), 'parent');
  await chooseSelectOption(page, page.getByLabel('받는 사람의 연령'), 'adult');
  const amount = page.getByLabel('이번 증여액 (원)');
  await amount.fill('300000000');
  await expect(amount).toHaveValue('300,000,000');
  await chooseSelectOption(
    page,
    page.getByLabel('혼인·출산 추가 공제 적용'),
    'no'
  );
  const history = page.getByLabel('이전 증여 내역이 있나요?');
  await chooseSelectOption(page, history, 'no');
  await history.press('Tab');
  const submit = page.getByRole('button', { name: '증여세 계산하기' });
  await expect(submit).toBeFocused();
  await submit.press('Enter');
  const result = page.getByRole('region', { name: '증여세 계산 결과' });
  await expect(result).toBeFocused();
  await expect(result).toContainText('38,800,000원');
  await expect(
    page.getByRole('heading', { name: '자주 묻는 질문' })
  ).toHaveCount(1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
  await expect(result).toContainText('2026-06-30');
  await expect(
    result.locator('a[href="/tools/home-buying-funds-calculator"]')
  ).toBeVisible();
  await expect(page).toHaveURL(/\/tools\/gift-tax-calculator$/);
  await expect(
    result.getByRole('link', { name: '양도소득세 계산기' })
  ).toHaveAttribute('href', '/tools/capital-gains-tax-calculator');
  await date.fill('2027-10-15');
  await submit.press('Enter');
  await expect(result).toContainText('38,800,000원');
  await expect(result).toContainText('2028-01-31');
  await date.fill('2028-01-01');
  await expect(result).not.toContainText('38,800,000원');
  await submit.press('Enter');
  await expect(result).toContainText('아직 지원하지 않는 기간');
});
