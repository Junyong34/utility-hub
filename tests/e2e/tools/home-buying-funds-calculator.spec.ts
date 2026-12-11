import { expect, test } from '@playwright/test';

test.describe('/tools/home-buying-funds-calculator', () => {
  test('기본 필요자금을 보여주고 매매가 변경을 URL과 계산 결과에 즉시 반영한다', async ({
    page,
  }) => {
    await page.goto('/tools/home-buying-funds-calculator', {
      waitUntil: 'networkidle',
    });

    await expect(
      page.getByRole('heading', { name: '주택 구입 비용 계산기' })
    ).toBeVisible();

    const salePriceInput = page.getByLabel('매매가', { exact: true });
    const totalCost = page.getByText('총 비용', { exact: true }).locator('..');

    await expect(salePriceInput).toHaveValue('0');
    await expect(totalCost).toContainText('1,575,000원');

    await salePriceInput.fill('500000000');

    await expect(salePriceInput).toHaveValue('500,000,000');
    await expect(page).toHaveURL(url => {
      return url.searchParams.get('salePrice') === '500000000';
    });
    // 5억, 무주택, 85㎡ 이하, 시가표준액 0: 계약금 5천만 + 매매계약서 인지세 7.5만 + 취득세 500만
    // + 지방교육세 50만 + 중개보수 200만 + 법무사 100만 + 이사 100만 + 예비비 47.875만 + 잔금 4.5억
    await expect(totalCost).toContainText('510,053,750원');
  });

  test('분양 아파트 전환 시 주택가격·발코니 확장비·옵션비용 합계와 중개보수 0원을 반영한다', async ({
    page,
  }) => {
    await page.goto('/tools/home-buying-funds-calculator', {
      waitUntil: 'networkidle',
    });

    await page.getByRole('button', { name: '분양 아파트' }).click();

    await page
      .getByLabel('주택가격 (분양가)', { exact: true })
      .fill('500000000');
    await page.getByLabel('발코니 확장비', { exact: true }).fill('15000000');
    await page.getByLabel('옵션비용', { exact: true }).fill('10000000');

    await expect(page).toHaveURL(
      url =>
        url.searchParams.get('purchaseType') === 'presale' &&
        url.searchParams.get('balconyExtensionFee') === '15000000' &&
        url.searchParams.get('optionFee') === '10000000'
    );
    await expect(page.getByText('525,000,000원').first()).toBeVisible();
  });
});
