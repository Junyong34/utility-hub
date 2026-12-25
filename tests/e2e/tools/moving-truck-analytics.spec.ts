import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/moving-truck-calculator';

/** 외부 스크립트 대신 분석 도구로 보낸 호출을 모은다. */
async function collectEvents(page: Page) {
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    Object.assign(window, {
      sentEvents: calls,
      gtag: (...args: unknown[]) => calls.push(args),
    });
  });
  return () =>
    page.evaluate(() =>
      (window as unknown as { sentEvents: unknown[][] }).sentEvents.filter(
        ([, name]) => String(name).startsWith('moving_truck_')
      )
    );
}

async function waitUntilReady(page: Page) {
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

async function addVariant(page: Page, item: string, variant: RegExp) {
  await page
    .getByRole('button', { name: `${item} 규격 고르기`, exact: true })
    .click();
  await page.getByRole('button', { name: variant }).click();
  await page.getByRole('button', { name: '품목 목록으로 돌아가기' }).click();
}

test('휴대폰에서는 결과 화면을 열었을 때만 결과 확인을 한 번 기록한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const events = await collectEvents(page);
  await page.goto(PATH);
  await waitUntilReady(page);

  await addVariant(page, '소파', /^3인용 .*KIVIK.* 담기$/);
  await addVariant(page, '거실장', /^폭 180cm .* 담기$/);
  const showResult = page.getByRole('button', { name: /결과 보기$/ });
  await expect(showResult).toBeEnabled();
  await expect(page.getByTestId('recommendation')).toBeAttached();
  expect(await events()).toEqual([['event', 'moving_truck_input']]);

  await showResult.click();
  await expect.poll(events).toEqual([
    ['event', 'moving_truck_input'],
    ['event', 'moving_truck_result_view'],
  ]);

  const result = page.getByRole('region', { name: '적재 결과' });
  await result
    .getByRole('button', { name: '거실 거실장 제외 수량 늘리기' })
    .click();
  await result.getByRole('table').first().scrollIntoViewIfNeeded();
  // 품목·수량·크기는 싣지 않고, 다시 계산해도 같은 행동을 또 세지 않는다.
  await expect.poll(events).toEqual([
    ['event', 'moving_truck_input'],
    ['event', 'moving_truck_result_view'],
    ['event', 'moving_truck_compare_view'],
  ]);
});

test('저장한 목록이 복원되기만 하면 아무것도 기록하지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const events = await collectEvents(page);
  await page.goto(PATH);
  await waitUntilReady(page);
  await addVariant(page, '거실장', /^폭 180cm .* 담기$/);
  await expect.poll(events).toEqual([
    ['event', 'moving_truck_input'],
    ['event', 'moving_truck_result_view'],
  ]);

  await page.reload();
  await waitUntilReady(page);
  await expect(page.getByTestId('recommendation')).toBeInViewport();
  expect(await events()).toEqual([]);

  await page
    .getByRole('button', { name: /거실장 수량 늘리기$/ })
    .first()
    .click();
  await expect.poll(events).toEqual([
    ['event', 'moving_truck_input'],
    ['event', 'moving_truck_result_view'],
  ]);
});
