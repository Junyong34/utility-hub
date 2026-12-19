import { expect, test } from '@playwright/test';
import { openMoreInputs } from './report-sections';

test('계약일로 허가구역을 확인하고 일정 확인을 인쇄하되 자금과 별도로 관리한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-18T00:00:00Z'));
  await page.goto('/home-buying/apartments/report');
  await page.getByLabel('시·도', { exact: true }).selectOption('11');
  await page.getByLabel('시·군·구', { exact: true }).selectOption('11500');
  const permit = page.getByRole('group', { name: '토지거래허가와 입주 일정' });
  await expect(permit).toContainText('오늘(한국 기준) 2026-12-18');
  await expect(permit).toContainText('2026-12-31');
  await permit
    .getByRole('button', { name: '계약·잔금·입주 일정 입력' })
    .click();
  await page.locator('#report-held-cash').fill('350000000');
  await openMoreInputs(page);
  await page.getByLabel('계약일', { exact: true }).fill('2027-01-15');
  await page.getByLabel('잔금일', { exact: true }).fill('2027-05-25');
  await page.getByLabel(/이사·입주일/).fill('2027-06-02');
  await expect(permit).toContainText('계약일 2027-01-15');
  await expect(permit).toContainText('2027-06-30');
  await expect(permit).not.toContainText('2026-12-31');
  const cashGap = page.getByTestId('summary-cash-gap');
  await expect(cashGap).toBeVisible();
  const initialCashGap = await cashGap.innerText();
  await permit.getByRole('button', { name: '허가·임차인 확인 입력' }).click();
  await permit.getByLabel('허가 진행 상태').selectOption('granted');
  await permit.getByLabel('허가일').fill('2027-01-31');
  await permit.getByLabel('기존 임차인').selectOption('yes');
  await permit.getByLabel('임대차 만료일').fill('2027-06-03');
  await expect(permit).toContainText('취득 참고 기한 2027-05-31');
  await expect(permit).toContainText('임대차 만료일이 입주 예정일보다 늦어요');
  await expect(permit).toContainText('잔금일보다 늦게 입주할 예정이에요');
  await expect(permit).toContainText('관할청에 유예 요건을 확인하세요');
  await permit.getByLabel('실거주 유예 확인').selectOption('confirmed');
  await expect(permit).toContainText('관할청에서 유예 적용 여부 확인함');
  await expect(cashGap).toHaveText(initialCashGap);

  await page.emulateMedia({ media: 'print' });
  await expect(permit).toBeVisible();
  await expect(permit.getByText('임대차 만료일 2027-06-03')).toBeVisible();
  await expect(permit.getByLabel('허가일')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  expect(new URL(page.url()).search).toBe('');
  const stored = await page.evaluate(() =>
    JSON.stringify([window.sessionStorage, window.localStorage])
  );
  expect(stored).not.toContain('2027-01-31');
  expect(stored).not.toContain('2027-06-03');

  await page.getByRole('tab', { name: '1. 집·계약' }).click();
  await page.getByLabel('시·군·구', { exact: true }).selectOption('11680');
  await page.getByLabel('시·군·구', { exact: true }).selectOption('11500');
  await permit.getByRole('button', { name: '허가·임차인 확인 입력' }).click();
  await expect(permit.getByLabel('허가 진행 상태')).toHaveValue('unchecked');
  await expect(permit.getByLabel('기존 임차인')).toHaveValue('unchecked');
  await expect(permit).not.toContainText('2027-05-31');
  await page.reload();
  await expect(permit).not.toContainText('2027-05-31');
});

test('허가와 임대차 날짜가 바뀌면 유예 확인을 다시 요청하고 허가 전 잔금은 세무 확인을 안내한다', async ({
  page,
}) => {
  await page.goto('/home-buying/apartments/report');
  const permit = page.getByRole('group', { name: '토지거래허가와 입주 일정' });
  const openPermit = permit.getByRole('button', {
    name: '허가·임차인 확인 입력',
  });
  const earlyPaymentNotice = permit.getByText(/허가 전에 대금을 모두 냈다면/);
  const moveInNotice = permit.getByText(/잔금일보다 늦게 입주할 예정이에요/);
  await expect(permit).toContainText('지정 목록 밖');
  await expect(permit).toContainText('별도 지정 여부');
  await expect(openPermit).toHaveCount(0);

  await page.getByLabel('시·도', { exact: true }).selectOption('11');
  await page.getByLabel('시·군·구', { exact: true }).selectOption('11500');
  await permit
    .getByRole('button', { name: '계약·잔금·입주 일정 입력' })
    .click();
  await page.getByLabel('계약일', { exact: true }).fill('2027-01-15');
  await page.getByLabel('잔금일', { exact: true }).fill('2027-01-30');
  await page.getByLabel(/이사·입주일/).fill('2027-03-02');
  await expect(moveInNotice).toHaveCount(0);
  await expect(earlyPaymentNotice).toHaveCount(0);

  await openPermit.click();
  const status = permit.getByLabel('허가 진행 상태');
  const permitDate = permit.getByLabel('허가일');
  const leaseEnd = permit.getByLabel('임대차 만료일');
  const deferral = permit.getByLabel('실거주 유예 확인');
  await status.selectOption('granted');
  await permitDate.fill('2027-01-30');
  await expect(moveInNotice).toBeVisible();
  await expect(earlyPaymentNotice).toHaveCount(0);
  await permit.getByLabel('기존 임차인').selectOption('yes');
  await leaseEnd.fill('2027-02-01');
  await deferral.selectOption('confirmed');

  await permitDate.fill('2027-01-31');
  await expect(deferral).toHaveValue('unchecked');
  await expect(earlyPaymentNotice).toContainText('관할 시·군·구 세무부서');
  await page.emulateMedia({ media: 'print' });
  await expect(earlyPaymentNotice).toBeVisible();
  await page.emulateMedia({ media: 'screen' });

  await deferral.selectOption('confirmed');
  await leaseEnd.fill('2027-02-02');
  await expect(deferral).toHaveValue('unchecked');

  await deferral.selectOption('confirmed');
  await status.selectOption('not-required');
  await expect(deferral).toHaveCount(0);
  await expect(earlyPaymentNotice).toHaveCount(0);
  await expect(moveInNotice).toHaveCount(0);
  await status.selectOption('granted');
  await expect(deferral).toHaveValue('unchecked');
  await expect(permitDate).toHaveValue('');
  await expect(earlyPaymentNotice).toHaveCount(0);
});
