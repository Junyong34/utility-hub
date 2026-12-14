import { expect, test } from '@playwright/test';

test.describe('/tools/brokerage-fee-calculator', () => {
  test('매매 5억원 기본 계산, 과세 유형 전환, 공유 링크 복원, 다음 단계 전달을 확인한다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/brokerage-fee-calculator');

    await expect(
      page.getByRole('heading', { level: 1, name: '중개보수 계산기' })
    ).toBeVisible();

    const result = page.getByTestId('brokerage-fee-result');
    await expect(page.getByTestId('brokerage-rate-percent')).toHaveText('0.4%');
    await expect(page.getByTestId('brokerage-fee-cap')).toHaveText('200만원');
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '220만원'
    );
    await expect(result).toContainText('중개보수 상한 200만원 + 부가세 20만원');

    const nextSaleLink = page.getByRole('link', {
      name: '전체 매매 부대비용 계산하기',
    });
    await expect(nextSaleLink).toHaveAttribute(
      'href',
      '/tools/home-buying-funds-calculator'
    );

    await page.getByRole('radio', { name: '간이과세자 0%' }).click();
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '200만원'
    );
    await expect(result).toContainText('중개보수 상한 200만원 + 부가세 0원');

    await page.getByRole('radio', { name: '모름' }).click();
    await expect(result).toContainText('중개보수 상한 (부가세 별도)');
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '200만원'
    );
    await expect(result).toContainText(
      '일반과세자라면 부가세 10%(20만원)가 추가돼 최대 220만원까지 나올 수 있어요.'
    );

    await page.getByRole('button', { name: '결과 링크 복사' }).click();
    await expect(
      page.getByRole('button', { name: /링크 복사됨/ })
    ).toBeVisible();
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    const parsedShared = new URL(sharedUrl);
    expect(parsedShared.searchParams.get('share')).toBe('1');
    expect(parsedShared.searchParams.get('taxType')).toBe('unknown');

    const restored = await context.newPage();
    await restored.goto(sharedUrl);
    await expect(restored.getByTestId('share-preview-banner')).toBeVisible();
    await expect(restored.getByTestId('brokerage-fee-result')).toContainText(
      '중개보수 상한 (부가세 별도)'
    );
    await expect(restored.getByTestId('brokerage-total-amount')).toHaveText(
      '200만원'
    );
    await restored.close();

    // 다음 단계 클릭 시 주소창에 salePrice 없이 5억 원이 도착한다.
    await nextSaleLink.click();
    await expect(page).toHaveURL('/tools/home-buying-funds-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '500,000,000'
    );
  });

  test('전세 3억원과 7천만원·9천만원 구간 한도 및 다음 단계 링크를 확인한다', async ({
    page,
  }) => {
    await page.goto('/tools/brokerage-fee-calculator');

    await page.getByRole('radio', { name: '전세', exact: true }).click();
    const amountInput = page.getByRole('textbox', {
      name: '전세 보증금',
      exact: true,
    });
    await amountInput.fill('300000000');

    await expect(page.getByTestId('brokerage-rate-percent')).toHaveText('0.3%');
    await expect(page.getByTestId('brokerage-fee-cap')).toHaveText('90만원');
    await expect(page.getByTestId('brokerage-rate-limit')).toHaveText(
      '한도 없음'
    );
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '99만원'
    );

    await amountInput.fill('70000000');
    await expect(page.getByTestId('brokerage-rate-percent')).toHaveText('0.4%');
    await expect(page.getByTestId('brokerage-rate-limit')).toHaveText('30만원');
    await expect(page.getByTestId('brokerage-fee-cap')).toHaveText('28만원');
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '30만 8,000원'
    );

    await amountInput.fill('90000000');
    await expect(page.getByTestId('brokerage-fee-cap')).toHaveText('30만원');
    await expect(page.getByTestId('brokerage-fee-result')).toContainText(
      '구간 한도 30만원 적용'
    );
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '33만원'
    );

    await expect(
      page.getByRole('link', {
        name: '전세·월세 이사 준비 체크리스트 보기',
        exact: true,
      })
    ).toHaveAttribute('href', '/moving');
    await expect(
      page.getByRole('link', { name: '전월세 전환 계산기', exact: true })
    ).toHaveAttribute('href', '/tools/rent-conversion-calculator');
  });

  test('월세 5천만원 미만 ×70 환산과 5천만원 이상 ×100 환산 전환을 확인한다', async ({
    page,
  }) => {
    await page.goto('/tools/brokerage-fee-calculator');

    await page.getByRole('radio', { name: '월세', exact: true }).click();
    await page
      .getByRole('textbox', { name: '보증금', exact: true })
      .fill('10000000');
    const rentInput = page.getByRole('textbox', { name: '월세', exact: true });
    await rentInput.fill('350000');

    await expect(page.getByTestId('monthly-conversion-line')).toContainText(
      '70배를 적용해 환산 거래금액 3,450만원입니다.'
    );
    await expect(page.getByTestId('brokerage-rate-percent')).toHaveText('0.5%');
    await expect(page.getByTestId('brokerage-rate-limit')).toHaveText('20만원');
    await expect(page.getByTestId('brokerage-fee-cap')).toHaveText(
      '17만 2,500원'
    );
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '18만 9,750원'
    );

    await rentInput.fill('400000');
    await expect(page.getByTestId('monthly-conversion-line')).toContainText(
      '환산 거래금액 5,000만원입니다.'
    );
    await expect(page.getByTestId('brokerage-rate-percent')).toHaveText('0.4%');
    await expect(page.getByTestId('brokerage-rate-limit')).toHaveText('30만원');
    await expect(page.getByTestId('brokerage-fee-cap')).toHaveText('20만원');
    await expect(page.getByTestId('brokerage-total-amount')).toHaveText(
      '22만원'
    );
  });
});
