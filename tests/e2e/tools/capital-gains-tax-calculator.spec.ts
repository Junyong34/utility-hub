import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('390px에서 주택 양도세와 신고 기한을 확인하고 미지원 연도로 바꾸면 세액이 사라진다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/capital-gains-tax-calculator');
  await chooseSelectOption(page, page.getByLabel('거래 유형'), 'ordinary');
  await page.getByLabel('취득일', { exact: true }).fill('2016-12-01');
  const sold = page.getByLabel('양도일', { exact: true });
  await sold.fill('2026-12-01');
  await page.getByLabel('취득가액 (원)').fill('800000000');
  const price = page.getByLabel('양도가액 (원)');
  await price.fill('1500000000');
  await expect(price).toHaveValue('1,500,000,000');
  await page.getByLabel('필요경비 (원)').fill('20000000');
  await page.getByLabel('실거주 기간 (년)').fill('5');
  await chooseSelectOption(page, page.getByLabel('세대 보유 주택 수'), '1');
  await chooseSelectOption(
    page,
    page.getByLabel('취득 당시 조정대상지역'),
    'no'
  );
  const last = page.getByLabel('양도 당시 조정대상지역');
  await chooseSelectOption(page, last, 'no');
  await last.press('Tab');
  const submit = page.getByRole('button', { name: '양도세 계산하기' });
  await expect(submit).toBeFocused();
  await submit.press('Enter');
  const result = page.getByRole('region', { name: '양도세 계산 결과' });
  await expect(result).toBeFocused();
  await expect(result).toContainText('7,365,600원');
  await expect(result).toContainText('2027-03-02');
  await expect(
    result.locator('a[href="/tools/move-in-planner/costs#necessary-expenses"]')
  ).toBeVisible();
  await expect(page).toHaveURL(/\/tools\/capital-gains-tax-calculator$/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
  await sold.fill('2027-01-01');
  await expect(result).not.toContainText('7,365,600원');
  await submit.press('Enter');
  await expect(result).toContainText('아직 지원하지 않는 기간');
});

test('다주택 매매계약의 경과조치 기한이 지나면 세액을 제시하지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/capital-gains-tax-calculator');
  await chooseSelectOption(page, page.getByLabel('거래 유형'), 'ordinary');
  await page.getByLabel('취득일', { exact: true }).fill('2016-01-01');
  await page.getByLabel('양도일', { exact: true }).fill('2026-09-10');
  await page.getByLabel('취득가액 (원)').fill('300000000');
  await page.getByLabel('양도가액 (원)').fill('500000000');
  await page.getByLabel('필요경비 (원)').fill('0');
  await page.getByLabel('실거주 기간 (년)').fill('0');
  await chooseSelectOption(page, page.getByLabel('세대 보유 주택 수'), '2');
  await chooseSelectOption(
    page,
    page.getByLabel('취득 당시 조정대상지역'),
    'no'
  );
  await chooseSelectOption(
    page,
    page.getByLabel('양도 당시 조정대상지역'),
    'yes'
  );
  await chooseSelectOption(
    page,
    page.getByRole('combobox', { name: '다주택 중과 예외', exact: true }),
    'transition'
  );
  await page.getByLabel('매매계약일').fill('2026-06-30');
  await chooseSelectOption(page, page.getByLabel('허가·계약 증빙'), 'permit');
  const zone = page.getByLabel('경과조치 지역');
  await chooseSelectOption(page, zone, 'standard');
  const submit = page.getByRole('button', { name: '양도세 계산하기' });
  await submit.click();
  const result = page.getByRole('region', { name: '양도세 계산 결과' });
  await expect(result).toContainText('2026-09-09');
  await expect(result).not.toContainText('예상 납부액');
  await chooseSelectOption(page, zone, 'extended');
  await submit.click();
  await expect(result).toContainText('경과조치 적용');
  await expect(page).toHaveURL(/capital-gains-tax-calculator$/);
});
