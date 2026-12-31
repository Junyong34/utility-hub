import { expect, test } from '@playwright/test';

const GUIDE_PATH = '/home-buying/guide';

test.describe('매수 단계 관계도', () => {
  test('데스크톱에서 그림의 잔금 구역을 누르면 취득세 기한을 확인하고 계산기로 갈 수 있다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(GUIDE_PATH);
    await page.locator('[data-journey-area="closing"]').click();

    const dialog = page.getByRole('dialog', { name: '잔금일에 맞물리는 일' });
    await dialog.getByRole('button', { name: /^취득세/ }).click();
    await expect(
      dialog.getByText('60일 안에 신고하고 내요').filter({ visible: true })
    ).toBeInViewport();

    await dialog.getByRole('link', { name: '취득세 계산하기' }).click();
    await expect(page).toHaveURL(/\/tools\/acquisition-tax-calculator$/);
  });

  test('키보드로 관계도를 열어 다른 단계로 넘긴 뒤 Esc로 닫으면 열었던 버튼으로 돌아온다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${GUIDE_PATH}#contract`);
    const openButton = page.getByRole('button', { name: '계약 관계 보기' });
    await openButton.focus();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /다음 단계/ }).click();
    await expect(
      dialog.getByRole('heading', { name: '잔금일에 맞물리는 일' })
    ).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    // 팝업용 방문 기록이 지워진 뒤에도 포커스가 남아 있어야 한다.
    await page.waitForFunction(
      () => !window.history.state?.__zentoSelectDismissId
    );
    await expect(openButton).toBeFocused();
  });

  test('모바일 바텀시트에서 이어지는 단계로 옮겨 가고 뒤로 가기로 닫는다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GUIDE_PATH);
    await page.locator('[data-journey-area="after"]').click();

    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /^대출 갈아타기/ }).click();
    await dialog.getByRole('button', { name: '대출 단계 보기' }).click();
    await expect(
      dialog.getByRole('heading', { name: '대출에 맞물리는 일' })
    ).toBeVisible();

    await page.goBack();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/home-buying\/guide#after$/);
  });

  test('모바일 바텀시트의 손잡이를 끌어내리면 닫힌다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GUIDE_PATH);
    await page.getByRole('button', { name: '잔금·등기 관계 보기' }).click();

    const dialog = page.getByRole('dialog');
    const handle = dialog.locator('[data-relation-handle]');
    await handle.hover({ position: { x: 100, y: 10 } });
    const box = (await handle.boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + 210, { steps: 5 });
    await page.mouse.up();

    await expect(dialog).toBeHidden();
  });
});
