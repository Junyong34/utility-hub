import { expect, test, type Locator } from '@playwright/test';
import { openMoreInputs } from './report-sections';

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('화면에 보이지 않는 요소입니다.');
  return box;
}

test.describe('A13 매수 자금 리포트 핵심 입력과 고정 답', () => {
  test('핵심 질문만 한 열로 먼저 보이고, 선택 입력은 적용 중인 값과 함께 접혀 있다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');

    const fields = await Promise.all(
      [
        '#report-sido',
        '#report-district',
        '#report-purchase-price',
        '#report-house-count',
        '#report-tax-relief',
      ].map(selector => boxOf(page.locator(selector)))
    );
    expect(new Set(fields.map(field => Math.round(field.x))).size).toBe(1);
    for (let index = 1; index < fields.length; index += 1) {
      expect(fields[index].y).toBeGreaterThan(
        fields[index - 1].y + fields[index - 1].height
      );
    }

    await expect(page.locator('#report-exclusive-area')).toBeHidden();
    await expect(
      page.getByRole('button', { name: /더 정확하게 계산하기/ })
    ).toHaveAccessibleDescription(/전용 84㎡/);
    await openMoreInputs(page);
    await expect(page.locator('#report-exclusive-area')).toBeVisible();

    // 직접 정하지 않은 담보평가액은 매수가를 따라가고, 정한 값은 유지한다
    await page.locator('#report-purchase-price').fill('900000000');
    await expect(page.locator('#report-collateral-value')).toHaveValue(
      '900,000,000'
    );
    await page.locator('#report-collateral-value').fill('850000000');
    await page.locator('#report-purchase-price').fill('950000000');
    await expect(page.locator('#report-collateral-value')).toHaveValue(
      '850,000,000'
    );

    // 받을 돈이 있을 때만 입금 시점을 묻는다
    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await expect(page.locator('#report-inflow-timing')).toHaveCount(0);
    await page.locator('#report-expected-inflow').fill('50000000');
    await expect(page.locator('#report-inflow-timing')).toBeVisible();
  });

  test('데스크톱에서는 스크롤해도 답이 오른쪽에 남고, 비어 있는 답에서 필요한 입력으로 바로 간다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');

    const answers = page.getByRole('region', { name: '지금까지의 답' });
    const price = await boxOf(page.locator('#report-purchase-price'));
    expect((await boxOf(answers)).x).toBeGreaterThan(price.x + price.width);

    await answers.getByRole('button', { name: '보유 현금 입력하기' }).click();
    await expect(page.locator('#report-held-cash')).toBeFocused();
    await page.locator('#report-held-cash').fill('230000000');
    await expect(answers.getByTestId('summary-cash-gap')).toBeVisible();

    await page.getByTestId('report-print-footer').scrollIntoViewIfNeeded();
    await expect(answers.getByTestId('summary-cash-gap')).toBeInViewport();
  });

  test('모바일에서는 하단 바에 답이 남고, 언제든 결과로 이동할 수 있다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/home-buying/apartments/report');

    const bar = page.getByTestId('report-answer-bar');
    await expect(bar).toBeInViewport({ ratio: 1 });
    await expect(bar).toContainText('입력 전');

    // 긴 단계를 넘기면 다음 질문의 처음이 보인다
    await page.getByRole('button', { name: '다음 단계' }).click();
    await expect(page.locator('#report-held-cash')).toBeInViewport();
    await page.locator('#report-held-cash').fill('230000000');
    await expect(bar).not.toContainText(/남는 현금\s*입력 전/);

    await page.getByRole('button', { name: '먼저 결과 보기' }).click();
    await expect(page.getByTestId('summary-cash-gap')).toBeInViewport();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(overflow).toBe(0);
  });
});
