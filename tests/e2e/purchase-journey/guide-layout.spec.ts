import { expect, test, type Locator, type Page } from '@playwright/test';

const GUIDE_PATH = '/home-buying/guide';

/** 자동 스크롤과 재시도 없이, 지금 보이는 자리를 그대로 누른다. */
async function clickRightEnd(page: Page, target: Locator) {
  const box = (await target.boundingBox())!;
  await page.mouse.click(box.x + box.width - 24, box.y + box.height / 2);
}

test.describe('아파트 매수 과정의 화면 배치', () => {
  for (const { width, height } of [
    { width: 320, height: 640 },
    { width: 375, height: 667 },
    { width: 390, height: 664 },
  ]) {
    test(`${width}×${height}에서 화면 맨 아래에 걸린 계산기 버튼의 화살표를 눌러도 계산기가 열린다`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(GUIDE_PATH);
      const calculator = page
        .locator('#closing')
        .getByRole('link', { name: '필요한 현금 계산하기' });
      await calculator.evaluate(link => link.scrollIntoView({ block: 'end' }));

      await clickRightEnd(page, calculator);

      await expect(page).toHaveURL(/\/tools\/home-buying-funds-calculator$/);
    });
  }

  test('1024×768에서 공유 버튼에 가리지 않고 갈아타기 계산기를 연다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(GUIDE_PATH);
    const refinance = page
      .locator('#after')
      .getByRole('link', { name: '갈아타기 비용' });
    // 떠 있는 공유 버튼이 놓이던 높이에 링크를 맞춘다.
    await refinance.evaluate(link =>
      window.scrollBy(0, link.getBoundingClientRect().top - 686)
    );

    await clickRightEnd(page, refinance);

    await expect(page).toHaveURL(/\/tools\/mortgage-refinance-calculator$/);
  });

  test('공유 메뉴는 화면 위쪽에 하나만 있고 스크롤하면 본문과 함께 올라간다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(GUIDE_PATH);
    const share = page.getByRole('button', { name: '공유 메뉴 열기' });
    await expect(share).toHaveCount(1);
    await share.click();
    await expect(
      page.getByRole('menuitem', { name: '링크 복사' })
    ).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');

    await page.locator('#closing').getByRole('link').last().focus();

    await expect(share).not.toBeInViewport();
  });

  test('지도의 점선 설명을 눌러도 다른 단계로 바뀌거나 관계도가 열리지 않는다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(GUIDE_PATH);
    const budget = page
      .getByRole('navigation', { name: '매수 단계' })
      .getByRole('button', { name: /^예산/ });
    await budget.click();
    await expect(budget).toHaveAttribute('aria-current', 'step');

    for (const note of [
      '대출금은 보통 잔금일에 나와요',
      '대출을 바꿀 땐 은행부터 다시',
    ]) {
      const box = (await page.getByText(note).boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

      await expect(budget).toHaveAttribute('aria-current', 'step');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
  });

  for (const { width, height } of [
    { width: 1280, height: 720 },
    { width: 1366, height: 768 },
    { width: 1440, height: 780 },
  ]) {
    test(`${width}×${height} 첫 화면에서 스크롤하지 않고 첫 계산기 버튼이 모두 보인다`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(GUIDE_PATH);

      await expect(
        page.locator('#closing').getByRole('link', { name: '필요한 현금' })
      ).toBeInViewport({ ratio: 1 });
    });
  }

  for (const width of [320, 390]) {
    test(`${width}px 화면에서 글자를 두 배로 키워도 여섯 단계가 잘리지 않는다`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(GUIDE_PATH);
      await page.addStyleTag({
        content: 'html { font-size: 200% !important; }',
      });

      const rightEdges = await page
        .getByRole('navigation', { name: '매수 단계' })
        .getByRole('button')
        .evaluateAll(buttons =>
          buttons.map(button => button.getBoundingClientRect().right)
        );

      expect(rightEdges).toHaveLength(6);
      expect(Math.max(...rightEdges)).toBeLessThanOrEqual(width);
    });
  }
});
