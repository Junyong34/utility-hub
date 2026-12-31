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

test('확인 기간 밖에서는 대출 포함 집값을 넘기지 않고 현금으로 다시 계산한다', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-07-01T01:00:00Z'));
  await page.goto(PATH);
  await fillHousehold(page, '서울특별시 강서구');
  const submit = page.getByRole('button', { name: '살 수 있는 집값 계산' });
  await submit.click();
  await expect(page.getByText(/대출 기준을 확인 중이라/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: /이하 단지 보기/ })
  ).toHaveCount(0);
  await page.getByLabel('연소득, 세전 (원)').fill('0');
  await submit.click();
  await expect(page.getByTestId('affordable-safe-price')).toContainText('억');
});

test('지도에서 입력한 예산을 적용하기 전에는 상세 계산기의 초안을 보존한다', async ({
  page,
}) => {
  await page.goto(PATH);
  await fillHousehold(page, '서울특별시 강서구');
  await page.goto('/home-buying/apartments');
  await page.getByText('내 예산에 맞는 단지 찾기').click();
  await page.getByLabel('가진 현금 (원)').fill('300000000');
  await page.getByLabel('연소득 (세전, 원)').fill('60000000');
  await page.getByRole('link', { name: '기존 대출까지 넣고 계산하기' }).click();
  const income = page.getByLabel('연소득, 세전 (원)');
  const apply = page.getByRole('button', { name: '지도 예산 적용' });
  await expect(apply).toBeVisible();
  await expect(income).toHaveValue('120,000,000');
  await apply.click();
  await expect(income).toHaveValue('60,000,000');
  await expect(page.getByLabel('집 사는 데 쓸 수 있는 돈 (원)')).toHaveValue(
    '300,000,000'
  );
  await expect(page.getByLabel('가구 월 실수령액 (원)')).toHaveValue(
    '8,000,000'
  );
  await expect(page.getByLabel('남은 대출 잔액 (원)')).toBeVisible();
  expect(page.url()).not.toMatch(/\d{6,}/);
});
