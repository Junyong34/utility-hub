import { expect, test } from '@playwright/test';

test.describe('/tools/mortgage-limit-calculator', () => {
  test('매매가와 연소득으로 한도와 방공제 실수령액을 계산하고 비용계산기로 안전하게 넘긴다', async ({
    page,
  }) => {
    await page.goto('/tools/mortgage-limit-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { name: '주담대 한도 계산기' })
    ).toBeVisible();

    await page.getByLabel('매매가', { exact: true }).fill('1000000000');
    await page
      .getByLabel('연소득 (세전 · 부부 합산 시 합산액)', { exact: true })
      .fill('200000000');
    await page
      .getByLabel('마이너스통장 한도', { exact: true })
      .fill('30000000');

    const resultCard = page.getByTestId('mortgage-limit-result');
    await expect(resultCard).toBeVisible();
    await expect(page.getByTestId('commitment-amount')).toContainText('4억원');
    await expect(page.getByTestId('net-disbursement-amount')).toContainText(
      '3억 4,500만원'
    );

    const comparisonList = page.getByTestId('limit-comparison-list');
    await expect(comparisonList).toContainText('LTV 한도');
    await expect(comparisonList).toContainText('총액 상한');
    await expect(comparisonList).toContainText('DSR 한도');
    await expect(comparisonList).toContainText('DTI 한도');
    await expect(comparisonList).toContainText('막는 기준');

    const currentUrl = new URL(page.url());
    expect(currentUrl.searchParams.has('annualIncome')).toBe(false);
    expect(currentUrl.searchParams.has('income')).toBe(false);
    expect(currentUrl.searchParams.has('existingLoans')).toBe(false);
    expect(currentUrl.searchParams.has('overdraftLimit')).toBe(false);

    await page
      .getByRole('button', { name: '이 한도로 필요한 현금 계산하기' })
      .click();

    await page.waitForURL(/\/tools\/home-buying-funds-calculator/);
    const nextUrl = new URL(page.url());
    expect(nextUrl.searchParams.get('hasDefenseFund')).toBe('true');
    expect(nextUrl.searchParams.has('salePrice')).toBe(false);
    expect(nextUrl.searchParams.has('loanAmount')).toBe(false);
    expect(nextUrl.searchParams.has('manualDefenseFundAmount')).toBe(false);
    expect(nextUrl.searchParams.has('annualIncome')).toBe(false);
    expect(nextUrl.searchParams.has('income')).toBe(false);
    expect(nextUrl.searchParams.has('existingLoans')).toBe(false);
    expect(nextUrl.searchParams.has('overdraftLimit')).toBe(false);

    await expect(page.locator('#salePrice')).toHaveValue('1,000,000,000');
    await expect(page.locator('#loanAmount')).toHaveValue('400,000,000');
    await expect(
      page.getByText('실제 대출 가능 금액: 345,000,000원')
    ).toBeVisible();

    const storedHandoff = await page.evaluate(() =>
      window.sessionStorage.getItem('zento:loan-handoff:v1')
    );
    expect(storedHandoff).not.toBeNull();
    const parsedHandoff = JSON.parse(storedHandoff ?? '{}');
    expect(parsedHandoff.value.annualIncome).toBe(200000000);
    expect(parsedHandoff.value.loanCommitment).toBe(400000000);
    expect(parsedHandoff.value.defenseFund).toBe(55000000);
  });

  test('정책대출(LTV 80% · DTI 60%) 모드로 전환하고 LTV·DTI 비율을 변경해 계산한다', async ({
    page,
  }) => {
    await page.goto('/tools/mortgage-limit-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await page
      .getByRole('radio', { name: '정책대출 (LTV 80% · DTI 60%)' })
      .click();

    await expect(page.getByTestId('applied-ltv-badge')).toContainText(
      '직접 설정 80%'
    );
    await expect(page.getByLabel('DTI 한도 비율', { exact: true })).toHaveValue(
      '60'
    );

    await page.getByLabel('매매가', { exact: true }).fill('500000000');
    await page
      .getByLabel('연소득 (세전 · 부부 합산 시 합산액)', { exact: true })
      .fill('70000000');

    const resultCard = page.getByTestId('mortgage-limit-result');
    await expect(resultCard).toBeVisible();
    await expect(page.getByTestId('commitment-amount')).toContainText('4억원');

    const comparisonList = page.getByTestId('limit-comparison-list');
    await expect(comparisonList).toContainText('DTI 60% 한도');
    await expect(comparisonList).toContainText('미적용 (DTI 기준 계산)');
    await expect(comparisonList).toContainText('미적용 (정책대출 기준)');

    // DTI 비율을 40%로 낮추고 매매가를 높이면 DTI 40%가 막는 기준이 된다.
    await page.getByRole('button', { name: 'DTI 40%', exact: true }).click();
    await page.getByLabel('매매가', { exact: true }).fill('900000000');
    await expect(comparisonList).toContainText('DTI 40% 한도');
    await expect(resultCard).toContainText('막는 기준: DTI 40% 한도');
  });
});
