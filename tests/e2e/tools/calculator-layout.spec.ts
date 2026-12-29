import { expect, test } from '@playwright/test';

test('320px에서 중개사 과세 유형과 빠른 금액 버튼을 옆으로 스크롤하지 않고 선택할 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/tools/brokerage-fee-calculator');
  const options = page.getByRole('group', { name: '중개사 과세 유형' });
  await expect(options).toBeVisible();
  const out = await options.evaluate(group => {
    const rect = group.getBoundingClientRect();
    return [...group.querySelectorAll('button')]
      .filter(
        b =>
          b.getBoundingClientRect().right > rect.right + 1 ||
          b.getBoundingClientRect().left < rect.left - 1
      )
      .map(el => el.innerText);
  });
  expect(out).toEqual([]);
  const actions = page.getByRole('button', { name: '+1억', exact: true });
  await expect(actions).toBeVisible();
  expect(
    await actions.evaluate(el => {
      for (
        let parent = el.parentElement;
        parent;
        parent = parent.parentElement
      ) {
        if (
          parent.scrollWidth > parent.clientWidth + 1 &&
          getComputedStyle(parent).overflowX === 'auto'
        )
          return false;
      }
      return true;
    })
  ).toBe(true);
});
test('좁은 화면에서 취득세 전체 비용 버튼의 긴 문구가 잘리지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/tools/acquisition-tax-calculator');
  const button = page.getByRole('button', {
    name: /중개보수·법무사까지 전체 비용 보기/,
  });
  await expect(button).toBeVisible();
  expect(
    await button.evaluate(el => el.scrollWidth - el.clientWidth)
  ).toBeLessThanOrEqual(1);
});

test('공유 메뉴는 계산기 입력 영역 위의 도구 선택 옆에 하나만 나타난다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/tools/holding-tax-calculator');
  const share = page.getByRole('button', { name: '공유 메뉴 열기' });
  await expect(share).toHaveCount(1);
  await share.click();
  await expect(
    page.getByRole('menuitem', { name: '링크 복사' })
  ).toBeInViewport();
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: '보유세 계산하기' })
    .scrollIntoViewIfNeeded();
  await expect(share).not.toBeInViewport();
});

for (const { tool, field, height } of [
  { tool: 'mortgage-limit-calculator', field: /^연소득/, height: 844 },
  { tool: 'home-buying-funds-calculator', field: '매매가', height: 664 },
]) {
  test(`390×${height}에서 ${tool}의 첫 입력칸을 누르면 하단 메뉴가 아니라 입력칸이 눌린다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height });
    await page.goto(`/tools/${tool}`);
    const input = page.getByRole('textbox', { name: field }).first();
    await expect(input).toBeEnabled();
    const box = (await input.boundingBox())!;

    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

    await expect(input).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`/tools/${tool}$`));
  });
}

test('모바일 계산기에서는 주 메뉴가 화면을 덮지 않고 페이지 끝에 남는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/mortgage-limit-calculator');
  const menu = page.getByRole('navigation', { name: '주 메뉴' });
  await expect(menu).not.toBeInViewport();

  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight)
  );
  await menu.getByRole('link', { name: '이사' }).click();
  await expect(page).toHaveURL(/\/moving$/);
});

test('계산기가 아닌 모바일 화면에서는 주 메뉴가 화면 아래에 고정된다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools');
  await expect(
    page.getByRole('navigation', { name: '주 메뉴' })
  ).toBeInViewport();
});

test('모바일에서 한글 금액이 길어져도 금액 버튼이 제자리에 있어 연달아 누를 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/loan-calculator');
  const principal = page.locator('#loan-principal');
  await expect(principal).toBeEnabled();
  const addButton = page.getByRole('button', { name: '+500만' }).first();
  await addButton.scrollIntoViewIfNeeded();
  const before = (await addButton.boundingBox())!;

  await principal.fill('123450000');
  await expect(page.getByText('1억 2,345만원').first()).toBeVisible();

  expect((await addButton.boundingBox())!.y).toBeCloseTo(before.y, 0);
});
