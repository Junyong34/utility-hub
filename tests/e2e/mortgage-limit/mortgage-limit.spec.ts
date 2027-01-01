import { expect, test } from '@playwright/test';

test.describe('/tools/mortgage-limit-calculator', () => {
  test('소재지를 정하지 않았을 때만 예시 지역이라고 알린다', async ({
    page,
  }) => {
    const hint = page.getByTestId('example-region-hint');
    await page.goto('/tools/mortgage-limit-calculator');
    await expect(hint).toContainText('서울특별시 종로구');

    await page.goto('/tools/mortgage-limit-calculator?regionCode=11680');
    await expect(
      page.getByRole('combobox', { name: '시·군·구' })
    ).toContainText('강남구');
    await expect(hint).toHaveCount(0);
  });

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

  test('정책대출 모드의 LTV가 지역과 생애최초에 맞춰 바뀌고 LTV·DTI 비율을 변경해 계산한다', async ({
    page,
  }) => {
    await page.goto('/tools/mortgage-limit-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await page.getByRole('radio', { name: '정책대출 가정' }).click();

    await expect(page.getByTestId('applied-ltv-badge')).toContainText(
      '자동: 정책대출 70%'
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
    await expect(page.getByTestId('commitment-amount')).toContainText(
      '3억 5,000만원'
    );

    // 지방 생애최초는 80%, 수도권으로 옮기면 70%로 돌아온다.
    await page.getByLabel('생애최초 주택 구입').click();
    await page.getByLabel('시·도', { exact: true }).click();
    await page.getByRole('option', { name: /^부산/ }).click();
    await expect(page.getByTestId('applied-ltv-badge')).toContainText(
      '자동: 정책대출 생애최초 80%'
    );
    await expect(page.getByTestId('commitment-amount')).toContainText('4억원');
    await page.getByLabel('시·도', { exact: true }).click();
    await page.getByRole('option', { name: /^인천/ }).click();
    await expect(page.getByTestId('applied-ltv-badge')).toContainText(
      '자동: 정책대출 생애최초 70%'
    );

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

  test('정책대출에서 LTV·DTI를 직접 변경하거나 자동 복귀한 상태가 새로고침 후에도 유지된다', async ({
    page,
  }) => {
    await page.goto('/tools/mortgage-limit-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await page.getByRole('radio', { name: '정책대출 가정' }).click();

    await page.getByRole('button', { name: 'LTV 60%', exact: true }).click();
    await page.getByRole('button', { name: 'DTI 40%', exact: true }).click();

    await expect(page.getByTestId('applied-ltv-badge')).toContainText(
      '직접 설정 60%'
    );
    await expect(page.getByLabel('DTI 한도 비율', { exact: true })).toHaveValue(
      '40'
    );

    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('applied-ltv-badge')).toContainText(
      '직접 설정 60%'
    );
    await expect(page.getByLabel('DTI 한도 비율', { exact: true })).toHaveValue(
      '40'
    );

    // 직접 입력으로도 변경 후 새로고침 유지 확인
    await page.locator('#mortgage-custom-ltv').fill('55');
    await page.locator('#mortgage-dti-percent').fill('45');
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('applied-ltv-badge')).toContainText(
      '직접 설정 55%'
    );
    await expect(page.getByLabel('DTI 한도 비율', { exact: true })).toHaveValue(
      '45'
    );

    // 자동 버튼으로 돌아간 뒤 새로고침해도 자동 상태가 유지된다.
    await page.getByRole('button', { name: /^자동 \(/ }).click();
    await expect(page.getByTestId('applied-ltv-badge')).toContainText('자동:');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('applied-ltv-badge')).toContainText('자동:');
  });
});

test('정책 확인 기간이 지나면 은행 한도 전달을 막고 DTI 가정은 비교할 수 있다', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-07-01T01:00:00Z'));
  await page.goto('/tools/mortgage-limit-calculator');
  await page.getByLabel('매매가', { exact: true }).fill('500000000');
  await page
    .getByLabel('연소득 (세전 · 부부 합산 시 합산액)', { exact: true })
    .fill('70000000');
  await expect(
    page.getByText('대출 기준 확인 필요', { exact: true })
  ).toBeVisible();
  await expect(page.getByTestId('commitment-amount')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '이 한도로 필요한 현금 계산하기' })
  ).toHaveCount(0);
  await page.getByRole('radio', { name: '정책대출 가정' }).click();
  await expect(page.getByTestId('commitment-amount')).toContainText(
    '3억 5,000만원'
  );
});
