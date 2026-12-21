import { expect, test } from '@playwright/test';
import { mockApartmentLiveData } from './live-data';

const RESULT = 'apartment-budget-result';

for (const width of [390, 1280]) {
  test(`지역을 고르고 예산을 넣으면 살 수 있는 단지만 남고 리포트까지 이어진다 (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockApartmentLiveData(page);
    await page.goto('/home-buying/apartments');

    const cash = page.getByLabel('가진 현금 (원)');
    await expect(cash).toBeEnabled();
    await cash.fill('900000000');
    await page.getByLabel('연소득 (세전, 원)').fill('120000000');
    await page.getByRole('button', { name: '살 수 있는 집 보기' }).click();

    const result = page.getByTestId(RESULT);
    await expect(result).toContainText(/서울 강서구에서 .+ 이하 집을 살 수/);
    const card = page.locator('[data-complex-id="kapt-A15721006"]');
    await page.getByRole('searchbox').fill('마곡엠밸리6단지');
    await expect(card).toHaveCount(0);

    // 현금이 늘면 같은 단지가 예산 안에 들어온다.
    await result.getByRole('button', { name: '예산 바꾸기' }).click();
    await page.getByLabel('가진 현금 (원)').fill('2500000000');
    await page.getByRole('button', { name: '살 수 있는 집 보기' }).click();
    await card.click();
    await expect(page.getByTestId('explore-budget-gap')).toContainText(
      /내 현금 25억원으로 사고 .+ 남아요/
    );
    const savedState = await page.evaluate(() =>
      JSON.stringify(window.history.state)
    );
    expect(savedState).not.toContain('2500000000');
    expect(page.url()).not.toContain('2500000000');

    await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
    await expect(page).toHaveURL(/\/home-buying\/apartments\/report$/);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelector<HTMLInputElement>('#report-held-cash')?.value
        )
      )
      .toBe('2,500,000,000');
  });
}

test('지역을 바꾸면 예산으로 살 수 있는 집값을 다시 구한다', async ({
  page,
}) => {
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  await expect(page.getByLabel('가진 현금 (원)')).toBeEnabled();
  await page.getByLabel('가진 현금 (원)').fill('300000000');
  await page.getByLabel('연소득 (세전, 원)').fill('80000000');
  await page.getByRole('button', { name: '살 수 있는 집 보기' }).click();
  const result = page.getByTestId(RESULT).getByRole('status');
  const gangseo = await result.innerText();

  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const dialog = page.getByRole('dialog', { name: '지역 선택' });
  await dialog.getByRole('searchbox').fill('동두천');
  await dialog.getByRole('button', { name: /동두천시 전체 보기/ }).click();
  await expect(result).toContainText('경기 동두천시에서');
  const price = (text: string) => text.replace(/^.*에서 /, '');
  expect(price(await result.innerText())).not.toBe(price(gangseo));

  // 새로고침해도 이 탭에서는 예산이 남고, 지우면 사라진다.
  await page.reload();
  await expect(result).toContainText('경기 동두천시에서');
  await page.getByRole('button', { name: '지우기', exact: true }).click();
  await expect(page.getByTestId('apartment-budget-form')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('apartment-budget-form')).toBeVisible();
});

test('일부 달의 실거래가가 빠져도 받은 거래로 단지를 보여주고 다시 시도할 수 있다', async ({
  page,
}) => {
  await mockApartmentLiveData(page, { partialSalesResponses: 1 });
  await page.goto('/home-buying/apartments');
  const cash = page.getByLabel('가진 현금 (원)');
  await expect(cash).toBeEnabled();
  await cash.fill('900000000');
  await page.getByLabel('연소득 (세전, 원)').fill('120000000');
  await page.getByRole('button', { name: '살 수 있는 집 보기' }).click();

  const notice = page.getByTestId('district-sales-loader');
  await expect(notice).toContainText('일부 달의 실거래가를 못 불러왔어요');
  const cards = page.locator('[data-complex-id]');
  await expect(cards.first()).toBeVisible();
  const partialCount = await cards.count();

  await notice.getByRole('button', { name: '다시 시도' }).click();
  await expect(notice).toHaveCount(0);
  await expect(cards).toHaveCount(partialCount);
});

test('고른 동에 예산에 맞는 단지가 없으면 지역 전체 결과로 넓혀 볼 수 있다', async ({
  page,
}) => {
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  const cash = page.getByLabel('가진 현금 (원)');
  await expect(cash).toBeEnabled();
  await cash.fill('900000000');
  await page.getByLabel('연소득 (세전, 원)').fill('120000000');
  await page.getByRole('button', { name: '살 수 있는 집 보기' }).click();
  await expect(page.locator('[data-complex-id]').first()).toBeVisible();

  // 마곡권 밖인 염창동은 시험 자료에 거래가 없다.
  await page.getByRole('button', { name: /^염창동 \d+곳$/ }).click();
  await expect(page.getByText('염창동에는 맞는 단지가 없어요')).toBeVisible();
  await page.getByRole('button', { name: /^서울.* 전체 \d+곳 보기$/ }).click();
  await expect(page.locator('[data-complex-id]').first()).toBeVisible();
});
