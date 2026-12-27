import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('2026년과 2027년 월세 공제액, 미지원 연도를 확인할 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/rent-tax-credit-calculator');
  const salary = page.getByLabel('총급여 (원)', { exact: true });
  await salary.fill('40000000');
  await expect(salary).toHaveValue('40,000,000');
  await salary.press('Home');
  await salary.press('ArrowRight');
  await salary.press('ArrowRight');
  await salary.press('ArrowRight');
  await salary.press('Backspace');
  await salary.press('Backspace');
  await expect(salary).toHaveValue('4,000,000');
  await salary.fill('40000000');
  await salary.press('Home');
  await salary.press('ArrowRight');
  await salary.press('ArrowRight');
  await salary.press('Delete');
  await salary.press('Delete');
  await expect(salary).toHaveValue('4,000,000');
  await salary.fill('40000000');
  await chooseSelectOption(
    page,
    page.getByLabel('합산할 다른 종합소득'),
    'wages-only'
  );
  await page.getByLabel('월세 (원)', { exact: true }).fill('600,000');
  await page.getByLabel('낸 개월 수').fill('12');
  await chooseSelectOption(
    page,
    page.getByLabel('연말 무주택 세대 요건'),
    'standard'
  );
  await page.getByLabel('전용면적 (㎡)').fill('85');
  await chooseSelectOption(
    page,
    page.getByLabel('주민등록과 임대차계약서 주소가 같나요?'),
    'yes'
  );
  const lease = page.getByLabel('본인 또는 기본공제 대상자가 계약했나요?');
  await chooseSelectOption(page, lease, 'yes');
  await lease.press('Tab');
  const calculate = page.getByRole('button', { name: '예상 공제액 계산' });
  await expect(calculate).toBeFocused();
  await calculate.press('Enter');
  const result = page.getByRole('region', { name: '월세 세액공제 결과' });
  await expect(result).toContainText('122만 4,000원');
  await expect(
    result.getByRole('link', { name: '전월세 전환 계산기' })
  ).toBeVisible();
  await expect(page).toHaveURL(/\/tools\/rent-tax-credit-calculator$/);

  const year = page.getByLabel('월세를 낸 연도');
  await chooseSelectOption(page, year, '2027');
  await salary.fill('60000000');
  await page.getByLabel('월세 (원)', { exact: true }).fill('1200000');
  await calculate.click();
  await expect(result).toContainText('210만원');
  await expect(result).toContainText('청년이면 238만원까지');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);

  await chooseSelectOption(page, year, 'other');
  await expect(page.getByRole('status')).toContainText(
    '아직 지원하지 않는 기간'
  );
  await expect(result).toHaveCount(0);
});
