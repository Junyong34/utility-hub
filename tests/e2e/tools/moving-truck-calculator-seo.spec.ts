import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/moving-truck-calculator';

async function openCalculator(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

test.describe('자바스크립트 없이 읽는 첫 방문자', () => {
  test.use({ javaScriptEnabled: false });

  test('냉장고 한 대로 차량이 달라지는 사례와 트럭 크기를 읽을 수 있다', async ({
    page,
  }) => {
    await page.goto(PATH);
    await expect(page).toHaveTitle(
      '이삿짐 톤수 계산기 – 1톤·2.5톤·5톤 이사 트럭 비교 | Zento'
    );

    const example = page.getByRole('table', {
      name: '냉장고를 뺐을 때 달라지는 차량',
    });
    const withFridge = example.getByRole('row', { name: /냉장고 포함/ });
    await expect(withFridge).toContainText('3.65㎥');
    await expect(withFridge).toContainText('2.5톤');
    const withoutFridge = example.getByRole('row', { name: /냉장고 제외/ });
    await expect(withoutFridge).toContainText('2.09㎥');
    await expect(withoutFridge).toContainText('1톤');
    await expect(page.getByText(/잔짐은 ‘아직 모름’/)).toBeVisible();

    const trucks = page.getByRole('table', {
      name: '계산에 쓰는 트럭 크기',
    });
    for (const [truck, inner, door] of [
      ['1톤 탑차', '279 × 161 × 164cm', '148 × 154cm'],
      ['2.5톤 탑차', '430 × 185 × 200cm', '172 × 190cm'],
      ['5톤 탑차', '620 × 224 × 227cm', '211 × 217cm'],
    ]) {
      const row = trucks.getByRole('row').filter({
        has: page.getByRole('rowheader', { name: truck, exact: true }),
      });
      await expect(row).toContainText(inner);
      await expect(row).toContainText(door);
    }
  });
});

for (const width of [360, 1440]) {
  test(`비교 예시를 보고 돌아와도 담은 짐이 그대로다 (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openCalculator(page);
    const inventory = page.getByRole('group', { name: '우리 집 짐' });
    await expect(
      inventory.getByRole('searchbox', { name: '짐 검색' })
    ).toBeInViewport();
    await expect(
      inventory.getByRole('button', { name: '그림 보고 고르기' })
    ).toBeInViewport();

    await page
      .getByRole('button', { name: '거실장 규격 고르기', exact: true })
      .click();
    await page.getByRole('button', { name: /^폭 180cm .* 담기$/ }).click();
    const row = inventory.getByRole('button', {
      name: '거실 거실장 자세히',
      exact: true,
    });
    await expect(row).toBeVisible();

    await page.getByRole('link', { name: '1톤과 2.5톤 비교 예시' }).click();
    const example = page.getByRole('heading', {
      name: /^1톤 트럭에 다 실릴까요/,
    });
    await expect(example).toBeInViewport();
    await expect(example).toBeFocused();
    await page.getByRole('link', { name: '내 짐으로 계산하기' }).click();
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toBeInViewport();
    await expect(title).toBeFocused();
    await expect(row).toBeVisible();

    expect(new URL(page.url()).search).toBe('');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
  });
}
