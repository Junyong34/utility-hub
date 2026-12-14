import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';
test('모바일에서 혼인일과 동거 조건을 반영한 가점을 키보드로 확인한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/subscription-score-calculator');
  await page.getByLabel('입주자모집공고일').fill('2026-12-12');
  await page.getByLabel('본인 생년월일').fill('1998-12-15');
  await chooseSelectOption(page, page.getByLabel('세대의 주택 보유'), 'none');
  await chooseSelectOption(page, page.getByLabel('혼인 상태'), 'married');
  await page.getByLabel('혼인신고일').fill('2022-12-12');
  await page.getByLabel('본인 통장 가입일').fill('2024-06-10');
  await chooseSelectOption(page, page.getByLabel('배우자 통장 합산'), 'no');
  await chooseSelectOption(page, page.getByLabel('세대주 여부'), 'yes');
  await chooseSelectOption(page, page.getByLabel('3년 이상'), '1');
  await chooseSelectOption(page, page.getByLabel('만 30세 미만'), '1');
  const older = page.getByLabel('만 30세 이상');
  await chooseSelectOption(page, older, '0');
  await older.press('Tab');
  const button = page.getByRole('button', { name: '가점 계산하기' });
  await expect(button).toBeFocused();
  await button.press('Enter');
  const result = page.getByRole('region', { name: '청약가점 결과' });
  await expect(result).toBeFocused();
  await expect(result).toContainText('34점');
  await expect(result).toContainText('2027-06-10');
  await expect(page).toHaveURL(/subscription-score-calculator$/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
  await chooseSelectOption(page, page.getByLabel('세대주 여부'), 'no');
  await expect(result).toHaveCount(0);
  await button.click();
  await expect(result).toContainText('29점');
});
