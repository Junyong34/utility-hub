import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('모바일에서 전세대출 조건과 입력한 날짜의 신청 마감일을 확인한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/jeonse-policy-loan-eligibility', {
    waitUntil: 'domcontentloaded',
  });

  await page.getByLabel('신청 기준일').fill('2026-10-19');
  await page.getByLabel('신청인 만 나이').fill('28');
  await chooseSelectOption(page, page.getByLabel('신청인 세대주 유형'), 'head');
  await chooseSelectOption(page, page.getByLabel('혼인 상태'), 'married');
  await page.getByLabel('미성년 자녀 수').fill('0');
  await page.getByLabel('부부합산 연소득 (원)').fill('50000001');
  await chooseSelectOption(
    page,
    page.getByLabel('중복 심사 대상 대출'),
    'existing'
  );
  await chooseSelectOption(page, page.getByLabel('임차 주택 시·도'), '11');
  await chooseSelectOption(
    page,
    page.getByLabel('임차 주택 시·군·구'),
    '11110'
  );
  const deposit = page.getByLabel('임차보증금 (원)');
  await deposit.fill('300000001');
  await expect(deposit).toHaveValue('300,000,001');
  await chooseSelectOption(page, page.getByLabel('계약 유형'), 'new');
  await page.getByLabel('잔금지급일 (선택)').fill('2026-09-01');
  await page.getByLabel('전입일 (선택)').fill('2026-08-10');
  const paid = page.getByLabel('계약 체결 및 보증금 5% 이상 납부');
  await chooseSelectOption(page, paid, 'yes');
  await paid.press('Tab');
  const submit = page.getByRole('button', { name: '상품별 조건 확인' });
  await expect(submit).toBeFocused();
  await submit.press('Enter');

  const result = page.getByRole('region', { name: '상품별 판정' });
  await expect(result).toBeFocused();
  await expect(result.getByRole('heading', { level: 3 })).toHaveText([
    '버팀목전세자금',
    '청년전용 버팀목전세자금',
    '신혼부부전용 전세자금',
    '신생아 특례 버팀목대출',
  ]);
  await expect(result.locator('time')).toHaveText('2026-11-10');
  const standard = result.getByRole('table', {
    name: '버팀목전세자금 조건표',
    exact: true,
  });
  await expect(
    standard.getByRole('row', { name: /^임차보증금 / })
  ).toContainText('미충족');
  await expect(standard.getByRole('row', { name: /기존 대출/ })).toContainText(
    '미충족'
  );
  await expect(standard.getByRole('row', { name: /순자산/ })).toContainText(
    '확인 필요'
  );
  await expect(
    result.getByRole('link', { name: '전세보증보험 계산기' })
  ).toHaveAttribute('href', '/tools/jeonse-guarantee-calculator');
  await expect(
    result.getByRole('link', { name: '전월세 전환 계산기' })
  ).toHaveAttribute('href', '/tools/rent-conversion-calculator');
  await expect(page).toHaveURL(/\/tools\/jeonse-policy-loan-eligibility$/);
  const main = page.locator('main').filter({ has: result }).last();
  expect(await main.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(390);
});
