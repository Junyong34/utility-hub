import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/moving-truck-calculator';

/** 장면에 뜨는 라벨을 기준으로 누를 곳을 찾는다(px). 라벨은 대상의 윗면 바로 위에 있다. */
const CAB = { label: '운전석', dx: 0, dy: 45 };
const EMPTY_BED = { label: '후문', dx: -50, dy: 90 };
const TV_STAND = { label: '거실장', dx: 0, dy: 20 };
const AIR_PURIFIER = { label: '공기청정기', dx: 0, dy: 30 };

const stageOf = (page: Page) =>
  page.getByRole('region', { name: '적재함 보기' });
const loadedScene = (page: Page) =>
  stageOf(page).getByRole('img', { name: /^1톤 탑차 적재 장면/ });
const unloadedScene = (page: Page) =>
  stageOf(page).getByRole('img', {
    name: /^1톤 탑차에 실은 짐 3개를 꺼내 보는 중/,
  });
const card = (page: Page) => page.getByTestId('selected-unit-card');

async function openCalculator(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

/** 거실장 뒤에 공기청정기가 가려지는 세 가지 짐. */
async function loadThreeItems(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);
  const search = page.getByRole('searchbox', { name: '짐 검색' });
  for (const [name, variant] of [
    ['거실장', /^폭 180cm .* 담기$/],
    ['공기청정기', /AS065PWHA.* 담기$/],
  ] as const) {
    await search.fill(name);
    await page
      .getByRole('button', { name: `${name} 규격 고르기`, exact: true })
      .click();
    await page.getByRole('button', { name: variant }).click();
    await page.getByRole('button', { name: '품목 목록으로 돌아가기' }).click();
  }
  await search.fill('안마의자');
  await page
    .getByRole('button', { name: '안마의자 담기', exact: true })
    .click();
  await search.fill('');
  await expect(
    stageOf(page).getByRole('img', { name: /실은 짐 3개/ })
  ).toBeVisible();
  await settle(page);
}

/** 장면을 그리고 움직임이 끝나 안내 라벨이 다시 보일 때까지 기다린다. */
async function settle(page: Page) {
  await expect(stageOf(page).getByText('운전석', { exact: true })).toHaveCSS(
    'opacity',
    '1'
  );
}

async function pointAt(
  page: Page,
  { label, dx, dy }: { label: string; dx: number; dy: number }
) {
  const target = stageOf(page)
    .getByTestId('truck-scene-viewport')
    .getByText(label, { exact: true });
  await expect(target).toHaveCSS('opacity', '1');
  // 카메라가 멈춰 라벨 자리가 더 바뀌지 않을 때까지 기다린다.
  let previous = '';
  await expect
    .poll(async () => {
      const current = JSON.stringify(await target.boundingBox());
      const isStill = current === previous;
      previous = current;
      return isStill;
    })
    .toBe(true);
  const box = await target.boundingBox();
  expect(box).not.toBeNull();
  return { x: box!.x + box!.width / 2 + dx, y: box!.y + box!.height + dy };
}

/** 장면 오른쪽 끝의 빈 곳. */
async function clickBackground(page: Page) {
  const box = await stageOf(page)
    .getByTestId('truck-scene-viewport')
    .boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width - 16, box!.y + box!.height / 2);
}

async function clickScene(
  page: Page,
  target: { label: string; dx: number; dy: number }
) {
  const { x, y } = await pointAt(page, target);
  await page.mouse.move(x, y);
  await page.mouse.click(x, y);
}

test('트럭을 눌러 짐을 꺼내고 고른 뒤 다시 실어도 같은 짐이 선택돼 있다', async ({
  page,
}) => {
  await loadThreeItems(page);
  const recommendation = page.getByTestId('recommendation');
  const recommended = await recommendation.innerText();

  await clickScene(page, CAB);
  await expect(unloadedScene(page)).toBeVisible();

  await clickScene(page, AIR_PURIFIER);
  await expect(card(page)).toContainText('공기청정기');
  await clickScene(page, CAB);
  await expect(loadedScene(page)).toBeVisible();
  await settle(page);
  await expect(card(page)).toContainText('공기청정기');
  expect(await recommendation.innerText()).toBe(recommended);
});

test('짐을 누르거나 장면을 돌릴 때는 꺼내지 않고 빈 적재함을 누르면 꺼낸다', async ({
  page,
}) => {
  await loadThreeItems(page);

  // 목록에서 고른 짐의 자리를 기억해 두고 선택을 푼다.
  const stage = stageOf(page);
  await stage.getByRole('radio', { name: '목록' }).click();
  await stage.getByRole('button', { name: /거실장 1개/ }).click();
  await stage.getByRole('radio', { name: '3D' }).click();
  const tvStand = await pointAt(page, TV_STAND);
  await clickBackground(page);
  await expect(card(page)).toHaveCount(0);

  // 투명한 외벽 너머의 짐은 짐으로 고른다.
  await page.mouse.click(tvStand.x, tvStand.y);
  await expect(card(page)).toContainText('거실장');
  await expect(loadedScene(page)).toBeVisible();

  const start = await pointAt(page, CAB);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 40, start.y, { steps: 4 });
  await page.mouse.move(start.x, start.y + 12, { steps: 4 });
  await page.mouse.up();
  await expect(loadedScene(page)).toBeVisible();

  await stageOf(page).getByRole('button', { name: '원위치' }).click();
  await clickScene(page, EMPTY_BED);
  await expect(unloadedScene(page)).toBeVisible();

  // 빈 배경은 선택만 해제하고 꺼낸 상태는 유지한다.
  await expect(card(page)).toBeVisible();
  await clickBackground(page);
  await expect(card(page)).toHaveCount(0);
  await expect(unloadedScene(page)).toBeVisible();
});

test('키보드로 꺼내고 Escape로 다시 실으면 처음 화면과 같다', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadThreeItems(page);
  const viewport = stageOf(page).getByTestId('truck-scene-viewport');
  await pointAt(page, CAB);
  const before = await viewport.screenshot();

  const button = stageOf(page).getByRole('button', { name: '실은 짐 보기' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(unloadedScene(page)).toBeVisible();
  await expect(
    stageOf(page).getByRole('button', { name: '다시 싣기' })
  ).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(loadedScene(page)).toBeVisible();
  await expect(button).toBeFocused();
  await button.blur();
  await settle(page);
  // 버튼의 초점 표시가 사라진 뒤 장면과 라벨이 픽셀까지 같아야 한다.
  await expect
    .poll(async () => (await viewport.screenshot()).equals(before))
    .toBe(true);
});

test('꺼내 본 채로 짐을 바꾸면 새 배치를 실은 상태로 보여준다', async ({
  page,
}) => {
  await loadThreeItems(page);
  await stageOf(page).getByRole('button', { name: '실은 짐 보기' }).click();
  await expect(unloadedScene(page)).toBeVisible();

  await page.getByRole('button', { name: '거실 거실장 수량 늘리기' }).click();
  await expect(
    stageOf(page).getByRole('img', { name: /^1톤 탑차 적재 장면. 실은 짐 4개/ })
  ).toBeVisible();
  await expect(
    stageOf(page).getByRole('button', { name: '실은 짐 보기' })
  ).toBeEnabled();
});

test('여러 대를 함께 볼 때 한 대를 골라 꺼내고 다시 실으면 전체 보기로 돌아온다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  await page.getByRole('button', { name: '소파 규격 고르기' }).click();
  await page.getByRole('button', { name: /^3인용 .*KIVIK.* 담기$/ }).click();
  const quantity = page.getByRole('textbox', { name: '거실 소파 수량' });
  await quantity.fill('10');
  await quantity.press('Enter');

  const stage = stageOf(page);
  const all = stage.getByRole('img', { name: /^차량 3대 전체 적재 장면/ });
  await expect(all).toBeVisible();
  const open = stage.getByRole('button', { name: '실은 짐 보기' });
  await open.click();
  await page.getByRole('menuitem', { name: /^3번 차/ }).click();
  await expect(
    stage.getByRole('img', { name: /^3번 차 · 실은 짐 \d+개를 꺼내 보는 중/ })
  ).toBeVisible();
  await expect(stage.getByRole('button', { name: '다시 싣기' })).toBeFocused();

  await stage.getByRole('button', { name: '다시 싣기' }).click();
  await expect(all).toBeVisible();
  await expect(open).toHaveAttribute('aria-haspopup', 'menu');
});

test('작은 화면에서도 장면 높이를 지키며 버튼으로 꺼내 본다 (360x740)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openCalculator(page);
  await page.getByRole('button', { name: '거실장 규격 고르기' }).click();
  await page.getByRole('button', { name: /^폭 180cm .* 담기$/ }).click();
  await page.getByRole('button', { name: /결과 보기$/ }).click();

  const stage = stageOf(page);
  const button = stage.getByRole('button', { name: '실은 짐 보기' });
  await button.click();
  await expect(
    stage.getByRole('img', { name: /실은 짐 1개를 꺼내 보는 중/ })
  ).toBeVisible();

  const reload = await stage
    .getByRole('button', { name: '다시 싣기' })
    .boundingBox();
  const scene = await stage.getByTestId('truck-scene-viewport').boundingBox();
  expect(reload!.height).toBeGreaterThanOrEqual(44);
  expect(scene!.height).toBeGreaterThanOrEqual(240);
  expect(reload!.y + reload!.height).toBeLessThanOrEqual(scene!.y);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true);
});
