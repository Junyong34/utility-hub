import { expect, test, type Page } from '@playwright/test';

/** 외부 스크립트 대신 분석 도구로 보낸 로또 기록을 모은다. */
async function collectLottoEvents(page: Page) {
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    Object.assign(window, {
      sentEvents: calls,
      gtag: (...args: unknown[]) => calls.push(args),
    });
  });
  return () =>
    page.evaluate(() =>
      (window as unknown as { sentEvents: unknown[][] }).sentEvents
        .filter(([, name]) => String(name).startsWith('lotto_'))
        .map(([, name, params]) => [name, params])
    );
}

const resultGames = (page: Page) =>
  page
    .getByRole('list', { name: '생성된 로또 번호 목록' })
    .getByRole('listitem');

test('콜드넘버로 뽑은 5게임은 서로 다르고, 생성과 공유를 번호 없이 기록한다', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const events = await collectLottoEvents(page);
  await page.goto('/tools/lotto');

  await page.getByRole('button', { name: '콜드넘버 전략 선택' }).click();
  await page.getByRole('button', { name: '번호 생성하기' }).click();

  await expect(resultGames(page)).toHaveCount(5, { timeout: 10_000 });
  const games = await resultGames(page).locator('.font-mono').allTextContents();
  expect(new Set(games).size).toBe(5);

  const generated = [
    'lotto_generate',
    { mode: 'stats', strategy: 'cold', game_count: 5 },
  ];
  await expect.poll(events).toEqual([generated]);

  await page
    .getByRole('button', { name: '현재 생성 번호 공유 링크 복사' })
    .click();
  await expect
    .poll(events)
    .toEqual([
      generated,
      ['lotto_share', { mode: 'stats', method: 'link', game_count: 5 }],
    ]);
});

test('공유 링크로 번호를 열어 본 것은 생성으로 기록하지 않는다', async ({
  page,
}) => {
  const events = await collectLottoEvents(page);
  await page.goto('/tools/lotto?mode=stats&count=1&numbers=3,12,21,28,34,41');

  await page.getByRole('button', { name: '결과 다시 보기' }).click();
  await expect(resultGames(page)).toHaveText(/03, 12, 21, 28, 34, 41/);
  expect(await events()).toEqual([]);
});
