import { expect, test } from '@playwright/test';

test.describe('/tools/acquisition-tax-calculator', () => {
  test('6억 원 생애최초 취득세·지방교육세·농특세와 실효세율을 계산한다', async ({
    page,
  }) => {
    await page.goto('/tools/acquisition-tax-calculator');

    await expect(
      page.getByRole('heading', { name: '취득세 계산기', exact: true })
    ).toBeVisible();

    await page.getByLabel('매매가', { exact: true }).fill('600000000');
    await page.getByLabel('생애최초 주택 구입 (최대 200만 원 감면)').check();

    await expect(page.getByTestId('acquisition-tax-total')).toContainText(
      '4,600,000원'
    );
    await expect(page.getByTestId('acquisition-tax-amount')).toContainText(
      '400만원'
    );
    await expect(page.getByTestId('local-education-tax-amount')).toContainText(
      '60만원'
    );
    await expect(page.getByTestId('rural-special-tax-amount')).toContainText(
      '0원'
    );
    await expect(page.getByTestId('acquisition-tax-rates')).toContainText(
      '매매가 대비 총 세금 비율 0.77%'
    );
    await expect(page.getByTestId('first-time-relief-note')).toContainText(
      '200만원 공제 적용'
    );
  });

  test('소재지를 고르기 전에는 예시 지역이라고 알리고, 고르면 안내를 없앤다', async ({
    page,
  }) => {
    await page.goto('/tools/acquisition-tax-calculator');
    const hint = page.getByTestId('example-region-hint');
    await expect(hint).toContainText('서울특별시 강남구');

    await page.getByRole('combobox', { name: '시·도 선택' }).click();
    await page.getByRole('option', { name: '부산광역시' }).click();
    await expect(hint).toHaveCount(0);
  });

  test('8억 원 85㎡ 초과 시 농어촌특별세 0.2%와 생애최초 추가 확인 안내를 표시한다', async ({
    page,
  }) => {
    await page.goto('/tools/acquisition-tax-calculator');

    await page.getByRole('button', { name: '8억', exact: true }).click();
    await page.getByRole('radio', { name: '85㎡ 초과', exact: true }).click();

    await expect(page.getByTestId('acquisition-tax-amount')).toContainText(
      '1,864만원'
    );
    await expect(page.getByTestId('local-education-tax-amount')).toContainText(
      '186만 4,000원'
    );
    await expect(page.getByTestId('rural-special-tax-amount')).toContainText(
      '160만원'
    );
    await expect(page.getByTestId('acquisition-tax-total')).toContainText(
      '22,104,000원'
    );

    await page.getByLabel('생애최초 주택 구입 (최대 200만 원 감면)').check();
    await expect(page.getByTestId('acquisition-tax-total')).toContainText(
      '20,104,000원'
    );
    await expect(
      page.getByTestId('rural-special-tax-review-notice')
    ).toBeVisible();
  });

  test('조정대상지역 2주택 중과(8%)와 일시적 2주택·비조정지역 세율 차이를 반영한다', async ({
    page,
  }) => {
    await page.goto('/tools/acquisition-tax-calculator');

    await page.getByRole('button', { name: '9억', exact: true }).click();
    await page.getByRole('radio', { name: '2주택', exact: true }).click();

    await expect(
      page.getByLabel('생애최초 주택 구입 (최대 200만 원 감면)')
    ).toBeDisabled();
    await expect(
      page.getByTestId('acquisition-tax-regime-badge')
    ).toContainText('조정대상지역 2주택 중과 (8%)');
    await expect(page.getByTestId('acquisition-tax-total')).toContainText(
      '75,600,000원'
    );

    await page.getByLabel('일시적 2주택 (종전 주택 처분 조건)').check();
    await expect(
      page.getByTestId('acquisition-tax-regime-badge')
    ).toContainText('일시적 2주택 (1주택 표준세율 적용)');
    await expect(page.getByTestId('acquisition-tax-total')).toContainText(
      '29,700,000원'
    );

    await page.getByLabel('일시적 2주택 (종전 주택 처분 조건)').uncheck();
    await page
      .getByRole('combobox', { name: '시·도 선택', exact: true })
      .click();
    await page.getByRole('option', { name: '인천광역시', exact: true }).click();
    await page
      .getByRole('combobox', { name: '시·군·구 선택', exact: true })
      .click();
    await page.getByRole('option', { name: '연수구', exact: true }).click();

    await expect(
      page.getByTestId('acquisition-tax-region-status')
    ).toContainText('비조정대상지역');
    await expect(page.getByTestId('acquisition-tax-total')).toContainText(
      '29,700,000원'
    );
  });

  test('잔금일과 등기 예정일로 신고·납부 기한을 계산하고 비용계산기로 조건·세금을 연동한다', async ({
    page,
  }) => {
    await page.goto('/tools/acquisition-tax-calculator');

    await page.getByRole('button', { name: '9억', exact: true }).click();
    await page.getByRole('radio', { name: '85㎡ 초과', exact: true }).click();
    await page.getByRole('radio', { name: '2주택', exact: true }).click();
    await page.getByLabel('일시적 2주택 (종전 주택 처분 조건)').check();

    await page
      .getByRole('combobox', { name: '시·도 선택', exact: true })
      .click();
    await page.getByRole('option', { name: '인천광역시', exact: true }).click();
    await page
      .getByRole('combobox', { name: '시·군·구 선택', exact: true })
      .click();
    await page.getByRole('option', { name: '연수구', exact: true }).click();

    await page.getByLabel('잔금일 (취득일)').fill('2026-12-20');
    await expect(page.getByTestId('acquisition-tax-due-date')).toHaveText(
      '2027-02-18'
    );

    await page.getByLabel('등기 예정일 (선택)').fill('2026-12-28');
    await expect(page.getByTestId('acquisition-tax-due-date')).toHaveText(
      '2026-12-28'
    );

    await expect(page.getByTestId('acquisition-tax-total')).toContainText(
      '31,500,000원'
    );

    const handoffButton = page.getByRole('button', {
      name: /중개보수·법무사까지 전체 비용 보기/,
    });
    await handoffButton.click();

    await expect(page).toHaveURL(/\/tools\/home-buying-funds-calculator/, {
      timeout: 15_000,
    });
    await expect(page).not.toHaveURL(/salePrice=/);
    await expect(page).toHaveURL(/regionCode=28185/);
    await expect(page).toHaveURL(/ownedHouseCount=1/);
    await expect(page).toHaveURL(/isOver85m2=true/);
    await expect(page).toHaveURL(/isTempTwoHouse=true/);
    await expect(page).toHaveURL(/acquisitionDate=2026-12-20/);

    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '900,000,000'
    );
    await expect(page.getByTestId('acquisition-tax-deadline')).toContainText(
      '2026-12-28'
    );
    await expect(page.getByText('27,000,000원').first()).toBeVisible();
    await expect(page.getByText('2,700,000원').first()).toBeVisible();
    await expect(page.getByText('1,800,000원').first()).toBeVisible();
  });
});
