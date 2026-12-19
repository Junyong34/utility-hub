import { expect, test } from '@playwright/test';

test('허가 전 완납을 선택하면 세금과 비용은 유지하고 플래너에서 세금 기한을 만들지 않는다', async ({
  page,
}) => {
  await page.goto(
    '/tools/acquisition-tax-calculator?regionCode=11500&salePrice=500000000&acquisitionDate=2026-12-20&registrationDate=2026-12-28'
  );

  const deadline = page.getByTestId('acquisition-tax-deadline');
  await expect(deadline).toContainText('2026-12-28');
  await page
    .getByRole('checkbox', { name: '토지거래허가 전에 대금을 완납했어요' })
    .check();
  await expect(deadline).toContainText('허가일·지정 해제일·축소일');
  await expect(deadline).not.toContainText('2026-12-28');

  await page
    .getByRole('button', { name: '중개보수·법무사까지 전체 비용 보기' })
    .click();
  await expect(page).toHaveURL(/\/tools\/home-buying-funds-calculator/);
  await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
    '500,000,000'
  );
  await expect(
    page.getByRole('checkbox', { name: '토지거래허가 전에 대금을 완납했어요' })
  ).toBeChecked();
  await expect(deadline).toContainText('허가일·지정 해제일·축소일');
  await expect(deadline).not.toContainText('2026-12-28');
  await expect(page.getByLabel('잔금일 (취득일)')).toHaveValue('2026-12-20');
  await expect(page.getByLabel('등기 예정일 (선택)')).toHaveValue('2026-12-28');
  await expect(page).toHaveURL(url =>
    ['acquisitionDate', 'registrationDate', 'paidBeforeLandPermit'].every(
      key => !url.searchParams.has(key)
    )
  );

  await page.reload();
  await expect(page.getByTestId('share-preview-banner')).toHaveCount(0);
  await expect(
    page.getByRole('checkbox', { name: '토지거래허가 전에 대금을 완납했어요' })
  ).toBeChecked();
  await expect(page.getByLabel('잔금일 (취득일)')).toHaveValue('2026-12-20');
  await expect(page.getByLabel('등기 예정일 (선택)')).toHaveValue('2026-12-28');
  await expect(page).toHaveURL(url =>
    ['acquisitionDate', 'registrationDate', 'paidBeforeLandPermit'].every(
      key => !url.searchParams.has(key)
    )
  );

  await page.getByRole('button', { name: '플래너로 비용 넘기기' }).click();
  await expect(page).toHaveURL(/\/tools\/move-in-planner\/schedule/);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(
    page
      .getByTestId('schedule-entry')
      .filter({ hasText: '취득세 신고·납부 기한' })
  ).toHaveCount(0);

  await page
    .getByRole('navigation', { name: '플래너 메뉴' })
    .getByRole('link', { name: '비용', exact: true })
    .click();
  await expect(
    page.getByTestId('cost-row').filter({
      has: page.locator('input[value="취득세"]'),
    })
  ).toHaveCount(1);
});

test('비용 계산기에서 예외를 켜면 날짜를 주소에서 빼고 해제하면 입력 날짜를 되돌린다', async ({
  page,
}) => {
  await page.goto('/tools/home-buying-funds-calculator');
  const acquisitionDate = page.getByLabel('잔금일 (취득일)');
  const registrationDate = page.getByLabel('등기 예정일 (선택)');
  const exception = page.getByRole('checkbox', {
    name: '토지거래허가 전에 대금을 완납했어요',
  });
  await acquisitionDate.fill('2027-03-01');
  await registrationDate.fill('2027-03-04');
  await expect(page).toHaveURL(
    url => url.searchParams.get('registrationDate') === '2027-03-04'
  );

  await exception.check();
  await acquisitionDate.fill('2027-03-02');
  await expect(page).toHaveURL(url =>
    ['acquisitionDate', 'registrationDate', 'paidBeforeLandPermit'].every(
      key => !url.searchParams.has(key)
    )
  );

  await page.reload();
  await expect(exception).toBeChecked();
  await expect(acquisitionDate).toHaveValue('2027-03-02');
  await expect(registrationDate).toHaveValue('2027-03-04');
  await expect(page).toHaveURL(url =>
    ['acquisitionDate', 'registrationDate', 'paidBeforeLandPermit'].every(
      key => !url.searchParams.has(key)
    )
  );
  await exception.uncheck();
  await expect(page.getByTestId('acquisition-tax-deadline')).toContainText(
    '2027-03-04'
  );
  await expect(page).toHaveURL(
    url =>
      url.searchParams.get('acquisitionDate') === '2027-03-02' &&
      url.searchParams.get('registrationDate') === '2027-03-04'
  );
});

test('주소에 공유 표시가 있으면 허가 전 완납 초안이 있어도 공유 조건을 보여준다', async ({
  page,
}) => {
  await page.goto('/tools/home-buying-funds-calculator');
  const exception = page.getByRole('checkbox', {
    name: '토지거래허가 전에 대금을 완납했어요',
  });
  await exception.check();
  await page.getByLabel('잔금일 (취득일)').fill('2027-03-02');

  await page.goto(
    '/tools/home-buying-funds-calculator?share=1&regionCode=11500&acquisitionDate=2027-03-10'
  );
  await expect(page.getByTestId('share-preview-banner')).toBeVisible();
  await expect(exception).not.toBeChecked();
  await expect(page.getByLabel('잔금일 (취득일)')).toHaveValue('2027-03-10');
  await page.getByRole('button', { name: '내 조건으로 돌아가기' }).click();
  await expect(exception).toBeChecked();
  await expect(page.getByLabel('잔금일 (취득일)')).toHaveValue('2027-03-02');
});
