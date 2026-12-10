import { expect, test } from '@playwright/test';

// `?scenario=`는 개발 서버(NODE_ENV=development)에서만 반영된다.
test.describe('/mortgage-rates fixture 상태', () => {
  test('정상 상태는 예시 데이터 안내와 은행명 순 공시 표를 보여주고 지연 안내는 없다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates?scenario=normal', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('region', { name: '예시 데이터 안내' })
    ).toContainText('실제 금리가 아닙니다');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex/
    );
    await expect(page.locator('[role="status"][data-freshness]')).toHaveCount(
      0
    );

    const bankNames = await page
      .getByRole('table')
      .locator('tbody th[scope="row"]')
      .allTextContents();
    expect(bankNames).toEqual([
      '예시은행 가',
      '예시은행 가',
      '예시은행 나',
      '예시은행 나',
      '예시은행 다',
      '예시은행 다',
      '예시은행 라',
      '예시은행 마',
    ]);

    await expect(
      page.getByRole('link', { name: '월 상환액 계산하기' })
    ).toHaveAttribute('href', '/tools/loan-calculator');
  });

  test('지연 상태는 마지막 확인값 날짜와 함께 갱신 지연을 안내한다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates?scenario=delayed', {
      waitUntil: 'domcontentloaded',
    });

    const notice = page.locator('[role="status"][data-freshness="delayed"]');
    await expect(notice).toContainText('갱신 지연');
    await expect(notice).toContainText(/\d{4}\.\d{2}\.\d{2} 확인값/);
  });

  test('결측 상태는 자료 없음 안내와 차트의 관측값 없음 구간을 보여준다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates?scenario=missing-gap', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.locator('[role="status"][data-freshness="missing"]')
    ).toContainText('최근 자료 없음');
    await expect(
      page.locator('.recharts-reference-area').first()
    ).toBeVisible();
    await expect(page.getByText('관측값 없음').first()).toBeVisible();
  });
});
