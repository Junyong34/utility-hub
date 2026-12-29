import { expect, test } from '@playwright/test';

const PATH = '/tools/claw-machine-game';

test('동전을 넣고 키보드로 집게를 내리면 결과를 알리고 다음 동전을 기다린다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto(PATH);
  await page.getByText('대왕뽑기', { exact: true }).click();
  await page.getByRole('button', { name: '시작' }).click();
  const game = page.getByTestId('claw-game');
  await expect(game.locator('canvas')).toBeVisible();

  await page.getByRole('button', { name: '설정' }).click();
  await expect(page.getByRole('radio', { name: '대왕뽑기' })).toBeChecked();
  await page.getByText('8개', { exact: true }).click();
  await page.getByText('어려움', { exact: true }).click();
  await expect(page.getByRole('radio', { name: '8개' })).toBeChecked();
  await page.getByText('집게 위치 가이드').click();
  await expect(
    page.getByRole('switch', { name: /집게 위치 가이드/ })
  ).not.toBeChecked();
  await page.getByRole('button', { name: '확인' }).click();
  await expect(game.getByText('대왕뽑기, 어려움, 남은 인형 8개')).toBeVisible();
  await page.getByText('3개', { exact: true }).click();
  await page.getByRole('button', { name: '동전 3개 넣기' }).click();
  await expect(game.getByText('동전 7개')).toBeVisible();
  await expect(page.getByRole('button', { name: '내리기' })).toBeEnabled();
  await expect(page.getByRole('timer')).toBeVisible();

  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '내리기' })).toBeDisabled();
  await expect(game.getByRole('status')).toContainText(/성공!|실패!/, {
    timeout: 40_000,
  });
  // 뽑았으면 문에서 꺼내야 넣어 둔 동전으로 이어서 할 수 있다.
  const takeButton = page.getByRole('button', { name: '인형 꺼내기' });
  const nextButton = page.getByRole('button', { name: '다음 판 시작' });
  await expect(takeButton.or(nextButton)).toBeEnabled();
  if (await takeButton.isVisible()) await takeButton.click();
  await expect(nextButton).toBeEnabled({ timeout: 20_000 });
  await expect(game.getByText('2판 남았어요')).toBeVisible();

  await nextButton.click();
  await expect(page.getByRole('button', { name: '내리기' })).toBeEnabled();
  await expect(game.getByText('동전 7개')).toBeVisible();
});

test('뒤로 가기로 창과 게임을 닫아도 페이지를 떠나지 않는다', async ({
  page,
}) => {
  await page.goto(PATH);
  await page.getByRole('button', { name: '시작' }).click();
  await page.getByRole('button', { name: /바구니 0개/ }).click();
  await expect(page.getByRole('dialog')).toContainText('아직 비어 있어요');

  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId('claw-game')).toBeVisible();

  await page.goBack();
  await expect(page.getByRole('button', { name: '시작' })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${PATH}$`));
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
