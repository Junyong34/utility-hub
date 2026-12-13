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
