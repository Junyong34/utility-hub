import { expect, test, type Page } from '@playwright/test';

const GUIDE_PATH = '/home-buying/guide';

const stageButton = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: '매수 단계' })
    .getByRole('button', { name: new RegExp(`^${name}`) });

test.describe('아파트 매수 과정', () => {
  test('매매 준비 화면의 바로가기로 들어오면 첫 화면에서 지도와 계산기를 함께 본다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying');
    await page.getByRole('link', { name: '아파트 매수 과정 보기' }).click();

    await expect(page).toHaveURL(/\/home-buying\/guide$/);
    await expect(
      page.getByRole('heading', { level: 1, name: /아파트 매수 과정/ })
    ).toBeInViewport();
    await expect(
      page.locator('#closing').getByRole('link', { name: '필요한 현금' })
    ).toBeInViewport();
  });

  test('모바일에서 대출 단계를 골라 DSR 계산기에 다녀와도 같은 단계가 열려 있다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GUIDE_PATH);
    await expect(stageButton(page, '잔금')).toHaveAttribute(
      'aria-current',
      'step'
    );

    await stageButton(page, '대출').click();
    await expect(page).toHaveURL(/#loan$/);
    await page.locator('#loan').getByRole('link', { name: 'DSR' }).click();
    await expect(page).toHaveURL(/\/tools\/dsr-calculator$/);

    await page.goBack();
    await expect(stageButton(page, '대출')).toHaveAttribute(
      'aria-current',
      'step'
    );
    await expect(
      page.locator('#loan').getByRole('heading', { level: 3 })
    ).toBeInViewport();
    await expect(page.locator('#closing')).toBeHidden();
  });

  test('모바일에서 보유·대환 주소로 들어오면 갈아타기 계산기를 바로 누를 수 있다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${GUIDE_PATH}#after`);

    const refinance = page
      .locator('#after')
      .getByRole('link', { name: '갈아타기 비용 비교하기' });
    await expect(refinance).toBeInViewport();
    await expect(page.locator('#budget')).toBeHidden();

    await refinance.click();
    await expect(page).toHaveURL(/\/tools\/mortgage-refinance-calculator$/);
  });

  test('모바일에서 그림의 건물을 누르면 그 건물이 속한 단계가 열린다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GUIDE_PATH);

    for (const id of [
      'budget',
      'loan',
      'contract',
      'closing',
      'move',
      'after',
    ]) {
      await page.locator(`[data-journey-area="${id}"]`).click();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(stageButton(page, '보유')).toHaveAttribute(
      'aria-current',
      'step'
    );
  });

  test('작은 화면에서 단계 버튼을 누르면 그 단계의 질문이 바로 보인다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(GUIDE_PATH);

    await stageButton(page, '보유').click();

    await expect(
      page.getByRole('heading', { name: '대출을 바꾸면 얼마나 아낄까요?' })
    ).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(320);
  });
});

test.describe('JavaScript를 쓸 수 없을 때', () => {
  test.use({ javaScriptEnabled: false });

  test('여섯 단계의 계산기 링크가 모두 보인다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GUIDE_PATH);

    for (const id of [
      'budget',
      'loan',
      'contract',
      'closing',
      'move',
      'after',
    ]) {
      await expect(
        page.locator(`#${id}`).getByRole('link').first()
      ).toBeVisible();
    }
  });
});
