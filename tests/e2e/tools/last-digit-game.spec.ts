import { expect, test } from '@playwright/test';

test('두 참가자가 두 번씩 기록하면 순위가 바뀌고 새 게임에서 기록이 초기화된다', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-30T01:00:00Z') });
  await page.goto('/tools/last-digit-game');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await page.getByRole('textbox').fill('2');
  await button('참가자 생성').click();
  await expect(button('Start')).toBeEnabled();
  await page.clock.pauseAt(new Date('2026-12-30T01:01:00Z'));

  async function record(action: string, elapsed: number) {
    await button(action).click();
    await page.clock.fastForward(elapsed);
    await button('Stop').click();
  }

  await record('Start', 20);
  await record('2회차 시작', 40);
  await record('다음 차례 시작', 30);
  await record('2회차 시작', 70);

  const results = page.getByRole('alertdialog');
  await expect(results.getByText(/^\d+점$/)).toHaveText(['21점', '8점']);
  await expect(page.getByText('🔺 +1', { exact: true })).toHaveCount(1);
  await button('새 게임 시작').click();
  await expect(page.getByText('참가 완료: 0명 / 2명')).toBeVisible();
  await expect(button('Start')).toBeEnabled();
});
