import { expect, test, type Page } from '@playwright/test';
import { mockApartmentLiveData } from '../apartments/live-data';

const PATH = '/tools/affordable-home-price-calculator';

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

async function fillHousehold(page: Page, district: string) {
  const [sido, name] = district.split(' ');
  await choose(page, '시·도', sido);
  await choose(page, '시·군·구', name);
  await page.getByLabel('집 사는 데 쓸 수 있는 돈 (원)').fill('900000000');
  await page.getByLabel('연소득, 세전 (원)').fill('120000000');
  await page.getByLabel('가구 월 실수령액 (원)').fill('8000000');
  await page.getByLabel('월 생활비 (원)').fill('3000000');
}

for (const width of [390, 1280]) {
  test(`부채까지 넣어 안전한 집값을 구하고 그 가격으로 단지를 찾는다 (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockApartmentLiveData(page);
    await page.goto(PATH);
    const submit = page.getByRole('button', { name: '살 수 있는 집값 계산' });
    await expect(submit).toBeDisabled();

    await fillHousehold(page, '서울특별시 강서구');
    await page.getByRole('radio', { name: '있어요', exact: true }).click();
    await page.getByLabel('남은 대출 잔액 (원)').fill('50000000');
    await page.getByLabel('매달 갚는 금액 (원)').fill('1000000');
    await submit.click();

    const price = page.getByTestId('affordable-safe-price');
    await expect(price).toHaveText(/억/);
    await expect(page.getByTestId('affordable-debt-effect')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    const safePrice = await price.innerText();
    expect(page.url()).not.toMatch(/\d{6,}/);

    await page.getByRole('button', { name: `${safePrice} 이하 단지` }).click();
    await expect(page).toHaveURL(/\/home-buying\/apartments$/);
    await expect(page.locator('[data-complex-id]').first()).toBeVisible();
    // 거래가 24억 원대인 단지는 가격 상한에 걸려 빠진다.
    await page.getByRole('searchbox').fill('마곡엠밸리6단지');
    await expect(
      page.locator('[data-complex-id="kapt-A15721006"]')
    ).toHaveCount(0);

    // 돌아오면 입력값이 남아 있다.
    await page.goto(PATH);
    await expect(page.getByLabel('남은 대출 잔액 (원)')).toHaveValue(
      '50,000,000'
    );
    await expect(submit).toBeEnabled();
  });
}

test('기본 지역이 아닌 곳을 계산하면 그 지역의 단지 목록이 열린다', async ({
  page,
}) => {
  await mockApartmentLiveData(page);
  await page.goto(PATH);
  await fillHousehold(page, '경기도 동두천시');
  await page.getByRole('button', { name: '살 수 있는 집값 계산' }).click();
  await page.getByRole('button', { name: /이하 단지 보기$/ }).click();

  await expect(
    page.getByRole('button', { name: '지역 선택 경기 동두천시' })
  ).toBeVisible();
});

test('생활비가 소득보다 많으면 매달 부족한 금액을 알린다', async ({ page }) => {
  await page.goto(PATH);
  await fillHousehold(page, '서울특별시 강서구');
  await page.getByLabel('월 생활비 (원)').fill('9000000');
  await page.getByRole('button', { name: '살 수 있는 집값 계산' }).click();

  await expect(
    page.getByRole('region', { name: '살 수 있는 집값' }).getByRole('alert')
  ).toContainText('지금도 매달 100만원이 부족해요');
});

test('초기화하면 입력값과 결과가 사라진다', async ({ page }) => {
  await page.goto(PATH);
  await fillHousehold(page, '서울특별시 강서구');
  await page.getByRole('button', { name: '살 수 있는 집값 계산' }).click();
  await expect(page.getByTestId('affordable-safe-price')).toBeVisible();

  await page.getByRole('button', { name: /초기화/ }).click();
  await page
    .getByRole('menuitem', { name: '살 수 있는 집값 계산기만 초기화' })
    .click();
  await expect(page.getByTestId('affordable-safe-price')).toHaveCount(0);
  await expect(page.getByLabel('집 사는 데 쓸 수 있는 돈 (원)')).toHaveValue(
    ''
  );
  await page.reload();
  await expect(page.getByLabel('집 사는 데 쓸 수 있는 돈 (원)')).toHaveValue(
    ''
  );
});
