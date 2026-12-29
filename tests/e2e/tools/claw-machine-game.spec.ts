import { expect, test } from '@playwright/test';

const PATH = '/tools/claw-machine-game';

test('동전을 넣고 키보드로 집게를 내리면 결과를 알리고 다음 동전을 기다린다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto(PATH);
  await page.getByRole('button', { name: '시작' }).click();
  const game = page.getByTestId('claw-game');
  await expect(game.locator('canvas')).toBeVisible();

  await page.getByText('어려움', { exact: true }).click();
  await expect(page.getByRole('radio', { name: '어려움' })).toBeChecked();
  await page.getByRole('button', { name: '동전 넣기' }).click();
  await expect(game.getByText('동전 9개')).toBeVisible();
  await expect(page.getByRole('button', { name: '내리기' })).toBeEnabled();
  await expect(page.getByRole('timer')).toBeVisible();

  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '내리기' })).toBeDisabled();
  await expect(game.getByRole('status')).toContainText(/성공|요/, {
    timeout: 40_000,
  });
  await expect(page.getByRole('button', { name: '동전 넣기' })).toBeEnabled();
  await expect(
    page.getByRole('button', { name: /1판 중 \d판 성공/ })
  ).toBeVisible();
});

test('3D를 쓸 수 없으면 이유를 알리고 다시 시도할 수 있다', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(PATH);
  await page.getByRole('button', { name: '시작' }).click();

  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    '3D 화면을 열지 못했어요'
  );
  await expect(page.getByRole('button', { name: '다시 시도' })).toBeEnabled();
});
