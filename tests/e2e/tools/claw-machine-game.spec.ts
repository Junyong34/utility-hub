import { expect, test, type Locator, type Page } from '@playwright/test';

const PATH = '/tools/claw-machine-game';

function parseRgb(value: string): [number, number, number] {
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) throw new Error(`Unsupported color format: ${value}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function contrastRatio(first: string, second: string): number {
  const lum = (color: string) => {
    const [r, g, b] = parseRgb(color).map(channel => {
      const s = channel / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [l1, l2] = [lum(first), lum(second)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

async function expectInsideViewport(
  locator: Locator,
  viewport: { width: number; height: number }
) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 0.5);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 0.5);
}

async function enterShop(
  page: Page,
  { isCalm = false }: { isCalm?: boolean } = {}
) {
  await page.goto(PATH);
  await page.getByRole('button', { name: '문 열고 들어가기' }).click();
  if (!isCalm)
    await page.getByRole('button', { name: '바로 들어가기' }).click();
  const shop = page.getByTestId('claw-shop');
  await expect(
    shop.getByRole('navigation', { name: '가게 안내도' })
  ).toBeVisible();
  return shop;
}

/** 걸어 들어가고 다가가는 장면 없이 바로 기계 앞에 선다. */
async function openGame(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterShop(page, { isCalm: true });
  await page.getByRole('button', { name: '이 기계로 하기' }).click();
  const game = page.getByTestId('claw-game');
  await expect(game.locator('canvas')).toBeVisible();
  return game;
}

test('동전을 넣고 키보드로 집게를 내리면 결과를 알리고 다음 동전을 기다린다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  // 외부 스크립트 대신 분석 도구로 보낸 호출을 모은다.
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    Object.assign(window, {
      sentEvents: calls,
      gtag: (...args: unknown[]) => calls.push(args),
    });
  });
  await enterShop(page);
  await page.getByRole('button', { name: '대왕뽑기', exact: true }).click();
  await page.getByRole('button', { name: '이 기계로 하기' }).click();
  const game = page.getByTestId('claw-game');
  await expect(game.locator('canvas')).toBeVisible();
  await expect(game.getByText('집게 힘 80/100')).toBeVisible();

  await page.getByRole('button', { name: '설정' }).click();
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
  await expect(game.getByText('동전 12개')).toBeVisible();
  await expect(page.getByRole('button', { name: '내리기' })).toBeEnabled();
  await expect(page.getByRole('timer')).toBeVisible();

  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '내리기' })).toBeDisabled();
  await expect(game.getByRole('status', { name: '판 결과' })).toContainText(
    /성공!|실패!/,
    {
      timeout: 40_000,
    }
  );
  // 뽑았으면 문에서 꺼내야 넣어 둔 동전으로 이어서 할 수 있다.
  const takeButton = page.getByRole('button', { name: '인형 꺼내기' });
  const nextButton = page.getByRole('button', { name: '다음 판 시작' });
  await expect(takeButton.or(nextButton)).toBeEnabled();
  if (await takeButton.isVisible()) await takeButton.click();
  await expect(nextButton).toBeEnabled({ timeout: 20_000 });
  await expect(game.getByText('2판 남았어요')).toBeVisible();

  await nextButton.click();
  await expect(page.getByRole('button', { name: '내리기' })).toBeEnabled();
  await expect(game.getByText('동전 12개')).toBeVisible();
  await expect(game.getByText('집게 힘 80/100')).toBeVisible();
  // 두 판을 해도 게임 시작은 한 번만 센다.
  expect(
    await page.evaluate(
      () => (window as unknown as { sentEvents: unknown[][] }).sentEvents
    )
  ).toEqual([['event', 'claw_game_start', { machine: 'large' }]]);
});

test('세로·가로 화면에서 조작 버튼이 잘리지 않고 회전해도 조준 상태가 유지된다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const portraits = [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
  ];

  await page.setViewportSize(portraits[0]);
  const game = await openGame(page);
  await expectInsideViewport(
    game.getByRole('button', { name: '동전 1개 넣기' }),
    portraits[0]
  );
  await expectInsideViewport(
    game.getByRole('button', { name: /바구니/ }),
    portraits[0]
  );
  await expectInsideViewport(
    game.getByRole('button', { name: '설정' }),
    portraits[0]
  );

  await page.getByRole('button', { name: '동전 1개 넣기' }).click();
  await expect(game).toHaveAttribute('data-phase', 'AIMING');

  for (const viewport of portraits) {
    await page.setViewportSize(viewport);
    const canvas = game.locator('canvas');
    const viewGroup = game.getByRole('group', { name: '보는 방향' });
    const joystick = game.getByTestId('joystick');
    const turnLeft = game.getByRole('button', {
      name: '집게를 왼쪽으로 돌리기',
    });
    const turnRight = game.getByRole('button', {
      name: '집게를 오른쪽으로 돌리기',
    });
    const dropButton = game.getByRole('button', { name: '내리기' });

    await expectInsideViewport(joystick, viewport);
    await expectInsideViewport(turnLeft, viewport);
    await expectInsideViewport(turnRight, viewport);
    await expectInsideViewport(dropButton, viewport);

    const canvasBox = await canvas.boundingBox();
    const viewBox = await viewGroup.boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(viewBox).not.toBeNull();
    if (canvasBox && viewBox) {
      expect(canvasBox.height).toBeGreaterThanOrEqual(200);
      expect(viewBox.y).toBeGreaterThanOrEqual(
        canvasBox.y + canvasBox.height - 1
      );
    }
  }

  // 조준 중 가로 화면으로 돌려도 남은 시간과 상태가 유지되고 조작판이 옆으로 이동한다.
  const landscape = { width: 844, height: 390 };
  await page.setViewportSize(landscape);
  await expect(game).toHaveAttribute('data-phase', 'AIMING');
  const timer = game.getByRole('timer');
  await expect(timer).toBeVisible();

  const canvasBox = await game.locator('canvas').boundingBox();
  const dropBox = await game
    .getByRole('button', { name: '내리기' })
    .boundingBox();
  const timerBox = await timer.boundingBox();
  expect(canvasBox).not.toBeNull();
  expect(dropBox).not.toBeNull();
  expect(timerBox).not.toBeNull();
  if (canvasBox && dropBox && timerBox) {
    expect(canvasBox.height).toBeGreaterThanOrEqual(200);
    expect(dropBox.x).toBeGreaterThanOrEqual(canvasBox.x + canvasBox.width - 1);
    expect(timerBox.y + timerBox.height).toBeLessThanOrEqual(canvasBox.y + 1);
  }

  await game.getByRole('button', { name: '오른쪽', exact: true }).click();
  await expect(
    game.getByRole('button', { name: '오른쪽', exact: true })
  ).toHaveAttribute('aria-pressed', 'true');

  await game.getByRole('button', { name: '내리기' }).click();
  await expect(game).toHaveAttribute('data-phase', 'DESCENDING');
  await game.getByRole('button', { name: '멈추기' }).click();
  await expect(game.getByRole('status', { name: '판 결과' })).toContainText(
    /성공!|실패!/,
    {
      timeout: 40_000,
    }
  );
  await expect(game).toHaveAttribute('data-phase', 'READY');
});

test('키보드 초점, 시점 선택, 집게 힘, 대비가 올바르게 동작한다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const game = await openGame(page);

  // 게임 중 Tab을 반복해도 배경의 도구 목록 등으로 초점이 빠져나가지 않는다.
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    // 마지막 버튼 다음에는 브라우저에 따라 문서(body)를 거쳐 처음으로 돌아온다.
    const isInBackground = await page.evaluate(
      () =>
        document.querySelector('main')?.contains(document.activeElement) ??
        false
    );
    expect(isInBackground).toBe(false);
  }

  // 바구니 버튼의 글자와 배경 대비가 4.5:1 이상인지 확인한다.
  const basketColors = await game
    .getByRole('button', { name: /바구니/ })
    .evaluate(button => ({
      color: getComputedStyle(button).color,
      backgroundColor: getComputedStyle(button).backgroundColor,
    }));
  expect(
    contrastRatio(basketColors.color, basketColors.backgroundColor)
  ).toBeGreaterThanOrEqual(4.5);

  // 대기 중 동전 개수 라디오에 초점을 두고 방향키로 바꾼다.
  await page.getByRole('radio', { name: '1개' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: '3개' })).toBeChecked();
  await expect(
    game.getByRole('button', { name: '동전 3개 넣기' })
  ).toBeVisible();

  // Enter로 동전을 넣고 시점 버튼 상태와 드래그 해제를 확인한다.
  await page.keyboard.press('Enter');
  await expect(game).toHaveAttribute('data-phase', 'AIMING');
  const frontBtn = game.getByRole('button', { name: '앞', exact: true });
  const rightBtn = game.getByRole('button', { name: '오른쪽', exact: true });
  const topBtn = game.getByRole('button', { name: '위', exact: true });
  await expect(frontBtn).toHaveAttribute('aria-pressed', 'true');

  await rightBtn.click();
  await expect(rightBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(frontBtn).toHaveAttribute('aria-pressed', 'false');

  // 직접 끌어 각도를 바꾸면 선택된 시점 버튼이 해제된다.
  const sceneBox = await game.getByTestId('claw-scene').boundingBox();
  expect(sceneBox).not.toBeNull();
  if (sceneBox) {
    const startX = sceneBox.x + sceneBox.width / 2;
    const startY = sceneBox.y + sceneBox.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 60, startY, { steps: 5 });
    await page.mouse.up();
  }
  await expect(rightBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(frontBtn).toHaveAttribute('aria-pressed', 'false');

  // Tab으로 찾아간 시점 버튼에서 Space를 누르면 시점만 바뀌고 집게는 내려가지 않는다.
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    if (await topBtn.evaluate(el => el === document.activeElement)) break;
  }
  await expect(topBtn).toBeFocused();
  await page.keyboard.press('Space');
  await expect(topBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(game).toHaveAttribute('data-phase', 'AIMING');

  // 마우스로 시점 버튼을 고른 뒤 Space를 누르면 집게가 내려간다.
  await frontBtn.click();
  await expect(frontBtn).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(game).toHaveAttribute('data-phase', 'DESCENDING');

  // 가게로 돌아갔다가 나가면 들어온 버튼으로 초점이 돌아온다.
  await game.getByRole('button', { name: '가게로 돌아가기' }).click();
  await page.getByRole('button', { name: '가게 나가기' }).click();
  await expect(
    page.getByRole('button', { name: '문 열고 들어가기' })
  ).toBeFocused();
});

test('가게를 키보드로 둘러보고, 기계에 다녀와도 남은 인형이 그대로다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const shop = await enterShop(page);
  const machine = (name: string) =>
    shop.getByRole('button', { name, exact: true });
  await expect(machine('말랑가득')).toHaveAttribute('aria-current', 'true');

  await page.keyboard.press('ArrowRight');
  await expect(machine('인형뽑기')).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Enter');
  const game = page.getByTestId('claw-game');
  await game.getByRole('button', { name: '설정' }).click();
  await page.getByText('6개', { exact: true }).click();
  await page.getByRole('button', { name: '확인' }).click();
  await game.getByRole('button', { name: '가게로 돌아가기' }).click();

  await expect(machine('인형뽑기')).toHaveAttribute('aria-current', 'true');
  await expect(shop.getByText(/남은 인형 6개/)).toBeVisible();

  await machine('내 진열장').click();
  await expect(shop.getByText('91종 중 0종 모음')).toBeVisible();
  await machine('동전교환기').click();
  await expect(shop.getByText(/동전이 15개 남아 있어요/)).toBeVisible();
  await expect(
    shop.getByRole('button', { name: '오른쪽으로 가기' })
  ).toBeHidden();
});

test('뒤로 가기로 창과 게임을 닫아도 페이지를 떠나지 않는다', async ({
  page,
}) => {
  await openGame(page);
  await page.getByRole('button', { name: /바구니 0개/ }).click();
  await expect(page.getByRole('dialog')).toContainText('아직 비어 있어요');

  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId('claw-game')).toBeVisible();

  await page.goBack();
  await expect(page.getByTestId('claw-shop')).toBeVisible();

  await page.goBack();
  await expect(
    page.getByRole('button', { name: '문 열고 들어가기' })
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${PATH}$`));
});

test('3D를 쓸 수 없으면 이유를 알리고 다시 시도할 수 있다', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(PATH);
  await page.getByRole('button', { name: '문 열고 들어가기' }).click();

  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    '3D 화면을 열지 못했어요'
  );
  await expect(page.getByRole('button', { name: '다시 시도' })).toBeEnabled();
});

test('노래를 끄면 기계 앞에서도, 페이지를 다시 열어도 꺼져 있다', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const shop = await enterShop(page, { isCalm: true });
  await shop.getByRole('button', { name: '노래 끄기' }).click();
  await page.getByRole('button', { name: '이 기계로 하기' }).click();
  const game = page.getByTestId('claw-game');
  await expect(game.getByRole('button', { name: '노래 켜기' })).toBeVisible();

  await enterShop(page, { isCalm: true });
  await shop.getByRole('button', { name: '노래 켜기' }).click();
  await expect(shop.getByRole('button', { name: '노래 끄기' })).toBeVisible();
});

/** 간식 하나만 남은 진열장, 한 번 받은 무료 충전, 한 칸 채운 빙고판 */
const SAVED = {
  coins: 0,
  refill: { taken: 1, readyAt: null },
  board: {
    isSeen: false,
    rows: [
      [
        { machine: 'medium-snack', goal: 1, caught: 1 },
        { machine: 'large', goal: 1, caught: 0 },
        { machine: 'small', goal: 1, caught: 0 },
      ],
      [
        { machine: 'medium', goal: 1, caught: 0 },
        { machine: 'medium-beans', goal: 1, caught: 0 },
        { machine: 'small-dino', goal: 2, caught: 1 },
      ],
      [
        { machine: 'medium-hangul', goal: 2, caught: 0 },
        { machine: 'medium-number', goal: 2, caught: 0 },
        { machine: 'medium-plush', goal: 2, caught: 0 },
      ],
    ],
  },
  shelf: ['trex', 'donut', 'pudding'],
  completions: 0,
  paidCollections: [],
};

test('다시 오면 진열장과 퀘스트가 남아 있고, 동전은 2분을 기다리면 들어온다', async ({
  page,
}) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(saved => {
    window.localStorage.setItem('zento:claw-machine:save:v1', saved);
  }, JSON.stringify(SAVED));
  const shop = await enterShop(page, { isCalm: true });

  // 퀘스트를 펼치면 알림 화살표가 사라지고, 고른 기계 앞으로 간다.
  await expect(shop.getByText('퀘스트 있어요')).toBeVisible();
  await shop.getByRole('button', { name: '새 퀘스트 보기' }).click();
  const quest = page.getByRole('dialog');
  await expect(
    quest.getByRole('button', { name: '달콤간식 1개 중 1개, 완료' })
  ).toBeVisible();
  await quest.getByRole('button', { name: '꼬마공룡 2개 중 1개' }).click();
  await quest.getByRole('button', { name: '꼬마공룡 기계로 가기' }).click();
  await expect(
    shop.getByRole('button', { name: '꼬마공룡', exact: true })
  ).toHaveAttribute('aria-current', 'true');
  await expect(shop.getByText('퀘스트 있어요')).toBeHidden();

  // 기계 앞에서 기다리는 동안 진열장을 보러 가도 시간이 흐른다.
  await shop.getByRole('button', { name: '이 기계로 하기' }).click();
  const game = page.getByTestId('claw-game');
  await expect(game.getByRole('timer')).toContainText('뒤 동전 3개');
  await game.getByRole('button', { name: '진열장 구경하기' }).click();
  await expect(shop.getByText('91종 중 3종 모음')).toBeVisible();
  await expect(shop.getByRole('button', { name: '전체 3/91' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await shop.getByRole('button', { name: '간식 2/5' }).click();
  await expect(shop.getByText('간식, 3종을 더 모으면 동전 5개')).toBeVisible();
  await page.clock.fastForward('02:01');
  await expect(shop.getByText('동전 3개', { exact: true })).toBeVisible();

  // 비우기는 한 번 더 묻고, 동전은 남긴다.
  await shop.getByRole('button', { name: '진열장 비우기' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '비우기', exact: true })
    .click();
  await expect(shop.getByText('91종 중 0종 모음')).toBeVisible();
  await expect(shop.getByText('동전 3개', { exact: true })).toBeVisible();
});

test('새로 고쳐도 넣어 둔 동전까지 돌려받고, 저장이 망가져도 게임은 열린다', async ({
  page,
}) => {
  const game = await openGame(page);
  await page.getByText('3개', { exact: true }).click();
  await page.getByRole('button', { name: '동전 3개 넣기' }).click();
  await expect(game).toHaveAttribute('data-phase', 'AIMING');

  await page.reload();
  await expect(page.getByText(/지난번에 남긴 동전 15개/)).toBeVisible();

  await page.evaluate(() =>
    window.localStorage.setItem('zento:claw-machine:save:v1', '{망가짐')
  );
  const shop = await enterShop(page, { isCalm: true });
  await expect(shop.getByText('동전 15개', { exact: true })).toBeVisible();
});
