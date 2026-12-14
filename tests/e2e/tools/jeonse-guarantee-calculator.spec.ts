import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('HUG 한도와 가입 조건을 확인하고 신청 기한을 일정에 추가한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/jeonse-guarantee-calculator', {
    waitUntil: 'domcontentloaded',
  });
  await chooseSelectOption(
    page,
    page.getByLabel('시·도', { exact: true }),
    '11'
  );
  await chooseSelectOption(page, page.getByLabel('시·군·구'), '11110');
  await chooseSelectOption(page, page.getByLabel('주택 유형'), 'apartment');
  const deposit = page.getByLabel('보증금 (원)', { exact: true });
  await deposit.fill('90000000');
  await expect(deposit).toHaveValue('90,000,000');
  await page.getByLabel('선순위채권 (원)').fill('0');
  await page.getByLabel('시세 또는 공시가격 (원)').fill('100000000');
  await page.getByLabel('신청일 또는 예정일').fill('2026-08-04');
  await page.getByLabel('계약 시작일').fill('2026-08-01');
  await page.getByLabel('계약 종료일').fill('2027-07-31');
  await page.getByLabel('잔금지급일').fill('2026-08-01');
  await page.getByLabel('전입신고일').fill('2026-08-03');
  await page.getByLabel('사회배려 할인 (선택)').press('Tab');
  const calculate = page.getByRole('button', { name: '보증 조건 확인' });
  await expect(calculate).toBeFocused();
  await calculate.press('Enter');

  const result = page.getByRole('region', { name: 'HUG 전세보증 결과' });
  await expect(result).toContainText('9,000만원');
  await expect(result).toContainText('보증금과 선순위 부담 합계 · 충족');
  await expect(result).toContainText('2027-01-31');
  await expect(page).toHaveURL(/\/tools\/jeonse-guarantee-calculator$/);
  await Promise.all([
    page.waitForURL(/\/tools\/move-in-planner\/schedule$/),
    result
      .getByRole('button', { name: '이사 플래너에 신청 기한 추가' })
      .click(),
  ]);
  await expect(
    page.getByText('계산기에서 신청 기한 일정을 가져왔어요.')
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('zento:move-in-planner');
        return raw?.includes('HUG 전세보증 신청 기한');
      })
    )
    .toBe(true);
});
