import { test, expect } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';
test('모바일에서 단지와 거주지를 따로 선택하고 부족한 예치금과 납입 횟수를 확인한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/subscription-priority-checker');
  await page.getByLabel('입주자모집공고일').fill('2026-12-12');
  await chooseSelectOption(page, page.getByLabel('통장 종류'), 'combined');
  await page.getByLabel('통장 가입일').fill('2024-12-13');
  await page.getByLabel('납입 인정 횟수').fill('23');
  await page.getByLabel('다음 납입 인정일').fill('2026-12-20');
  await page.getByLabel('예치금 잔액').fill('2300000');
  await chooseSelectOption(page, page.getByLabel('주소지 시·도'), '28');
  await chooseSelectOption(page, page.getByLabel('주소지 시·군·구'), '28185');
  await chooseSelectOption(page, page.getByLabel('단지 시·도'), '11');
  await chooseSelectOption(page, page.getByLabel('단지 시·군·구'), '11110');
  await page.getByLabel('전용면적').fill('84.99');
  await chooseSelectOption(page, page.getByLabel('세대주 여부'), 'yes');
  await chooseSelectOption(page, page.getByLabel('세대 주택 수'), '0');
  const history = page.getByLabel('5년 이내');
  await chooseSelectOption(page, history, 'no');
  await history.press('Tab');
  const button = page.getByRole('button', { name: '1순위 조건 확인하기' });
  await expect(button).toBeFocused();
  await button.press('Enter');
  const result = page.getByRole('region', { name: '1순위 확인 결과' });
  await expect(result).toBeFocused();
  await expect(result).toContainText('추가 예치금 200,000원');
  await expect(result).toContainText('2026-12-20');
  await expect(
    result.getByRole('table', { name: '국민주택 조건표' })
  ).toContainText('1회 부족');
  await expect(
    result.getByRole('link', { name: '청약가점 계산기' })
  ).toHaveAttribute('href', '/tools/subscription-score-calculator');
  await expect(page).toHaveURL(/subscription-priority-checker$/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
});
