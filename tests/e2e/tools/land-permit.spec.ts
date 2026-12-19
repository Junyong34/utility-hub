import { test, expect, type Locator } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

async function chooseRegion(trigger: Locator, name: string) {
  await chooseSelectOption(trigger.page(), trigger, { name });
  await expect(trigger).toHaveText(name);
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-18T05:00:00Z'));
});

test('매수자는 허가 확인 할 일과 4개월 참고 일정을 한 번씩 추가할 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/move-in-planner/todo');
  await page.getByText('토지거래허가 확인하기', { exact: true }).click();
  await page.getByRole('button', { name: '할 일 4개 추가' }).click();
  const check = page.getByRole('checkbox', {
    name: '토지거래허가 대상 여부 확인',
  });
  await check.check();
  await page.getByLabel('토지거래허가일').fill('2026-10-31');
  await expect(page.getByText(/2027-02-28/)).toBeVisible();
  await page.getByRole('button', { name: '참고 일정 추가' }).click();
  await expect(page.getByText('일정에 추가됨')).toBeVisible();
  await page.reload();
  await expect(check).toBeChecked();
  await page.getByText('토지거래허가 확인하기', { exact: true }).click();
  await page.getByLabel('토지거래허가일').fill('2026-10-31');
  await expect(
    page.getByRole('button', { name: '일정에 추가됨' })
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: '할 일 추가됨' })
  ).toBeDisabled();
});

test('주담대 소재지를 변경하면 구별 지정 기한을 구분한다', async ({ page }) => {
  await page.goto('/tools/mortgage-limit-calculator');
  await chooseRegion(page.locator('#mortgage-region-sido'), '경기도');
  const district = page.locator('#mortgage-region-district');
  const notice = page.getByLabel('담보 지역 토지거래허가 안내');
  for (const [name, end] of [
    ['용인시 수지구', '2027-06-30'],
    ['용인시 기흥구', '2027-12-31'],
  ]) {
    await chooseRegion(district, name);
    await expect(notice).toContainText(end);
  }
});

test('주택 구입 비용에서 전달한 지역은 임대수익률의 매입 조건을 바꾸면 해제된다', async ({
  page,
}) => {
  await page.goto('/tools/home-buying-funds-calculator');
  await page.getByLabel('매매가', { exact: true }).fill('500000000');
  await chooseRegion(page.locator('#region-sido'), '서울특별시');
  await chooseRegion(page.locator('#region-district'), '강서구');
  await page
    .getByRole('button', { name: '임대수익률에 취득 비용 가져가기' })
    .click();
  const message = page.getByLabel('임대 전 토지거래허가 안내');
  await expect(message).toContainText('서울특별시 강서구');
  await expect(message).toContainText('2027-06-30');
  await expect(page).toHaveURL(/\/tools\/rental-yield-calculator$/);
  await page.getByLabel('월세 (원)', { exact: true }).fill('2400000');
  await expect(message).toContainText('2027-06-30');
  await page.getByLabel('매매가 (원)', { exact: true }).fill('520000000');
  await expect(message).not.toContainText('강서구');
  await expect(message).not.toContainText('2027-06-30');
  await expect(message).toContainText('실거주');
});
