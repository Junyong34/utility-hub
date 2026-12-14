import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('모바일에서 배우자 상속액별 예상 세액을 비교하고 단독 상속으로 바꾸면 금액을 숨긴다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/inheritance-tax-calculator');
  await chooseSelectOption(page, page.getByLabel('상속 범위'), 'ordinary');
  await page.getByLabel('상속개시일').fill('2026-12-13');
  await page.getByLabel('자녀 수').fill('1');
  const spouse = page.getByLabel('배우자 유무');
  await chooseSelectOption(page, spouse, 'joint');
  await page.getByLabel('배우자 실제 상속액').fill('400000000');
  const estate = page.getByLabel('상속재산 총액');
  await estate.fill('1505000000');
  await expect(estate).toHaveValue('1,505,000,000');
  for (const name of ['채무와 공과금', '장례비', '봉안시설', '순금융재산'])
    await page.getByLabel(name).fill('0');
  await chooseSelectOption(page, page.getByLabel('사전증여 여부'), 'none');
  const home = page.getByLabel('동거주택 공제');
  await chooseSelectOption(page, home, 'none');
  await home.press('Tab');
  const submit = page.getByRole('button', { name: '상속세 계산하기' });
  await expect(submit).toBeFocused();
  await submit.press('Enter');
  const result = page.getByRole('region', { name: '상속세 결과' });
  await expect(result).toBeFocused();
  await expect(result).toContainText('87,300,000원');
  await expect(result).toContainText('9,409,000원');
  await expect(result).toContainText('2027-06-30');
  await expect(page).toHaveURL(/inheritance-tax-calculator$/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
  await chooseSelectOption(page, spouse, 'sole');
  await expect(result).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('배우자 단독 상속');
});
