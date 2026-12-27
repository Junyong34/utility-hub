import { expect, test, type Page } from '@playwright/test';
import { addTvStand, getPicker, openCalculator } from './moving-truck-actions';

declare global {
  interface Window {
    __draws: number;
  }
}

/** 브라우저가 WebGL에 그리라고 한 횟수를 센다. */
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    window.__draws = 0;
    const gl = WebGL2RenderingContext.prototype;
    for (const name of [
      'drawElements',
      'drawArrays',
      'drawElementsInstanced',
      'drawArraysInstanced',
    ] as const) {
      const draw = gl[name] as (...args: unknown[]) => void;
      Object.assign(gl, {
        [name](this: WebGL2RenderingContext, ...args: unknown[]) {
          window.__draws += 1;
          draw.apply(this, args);
        },
      });
    }
  });
}

const getDraws = (page: Page) => page.evaluate(() => window.__draws);

/** 장면을 다 그리고 더는 그리지 않을 때까지 기다린다. */
async function waitUntilStill(page: Page) {
  let previous = 0;
  await expect
    .poll(
      async () => {
        const current = await getDraws(page);
        const isStill = current > 0 && current === previous;
        previous = current;
        return isStill;
      },
      { intervals: [400] }
    )
    .toBe(true);
}

/** 늦게 그리는 프레임까지 세도록 잠시 기다린다. */
async function countDrawsDuring(page: Page, act: () => Promise<void>) {
  const before = await getDraws(page);
  await act();
  await page.waitForTimeout(400);
  return (await getDraws(page)) - before;
}

const getViewport = (page: Page) => page.getByTestId('truck-scene-viewport');

test('짐을 검색하는 동안에는 바뀌지 않은 3D 장면을 다시 그리지 않는다', async ({
  page,
}) => {
  await countDraws(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);
  await addTvStand(page);
  await expect(getViewport(page)).toBeVisible();
  await waitUntilStill(page);

  const search = getPicker(page).getByRole('searchbox', { name: '짐 검색' });
  const draws = await countDrawsDuring(page, async () => {
    await search.fill('');
    await search.pressSequentially('sofa', { delay: 60 });
  });
  expect(draws).toBe(0);
});

test('페이지를 스크롤하거나 장면이 화면 밖일 때는 그리지 않고, 돌아오면 바뀐 짐을 그린다', async ({
  page,
}) => {
  await countDraws(page);
  await page.setViewportSize({ width: 1100, height: 900 });
  await openCalculator(page);
  await addTvStand(page);
  await getViewport(page).scrollIntoViewIfNeeded();
  await waitUntilStill(page);

  const scrolling = await countDrawsDuring(page, async () => {
    for (const top of [40, 80, 40, 0]) {
      await page.evaluate(y => window.scrollTo(0, y), top);
      await page.waitForTimeout(100);
    }
  });
  expect(scrolling).toBe(0);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(getViewport(page)).not.toBeInViewport();
  const away = await countDrawsDuring(page, async () => {
    // 초점을 옮기면 화면이 따라 움직이므로 요소에 직접 알린다.
    await page
      .getByRole('button', { name: '거실 거실장 수량 늘리기' })
      .dispatchEvent('click');
    await expect(
      page.getByRole('img', { name: /실은 짐 2개/, includeHidden: true })
    ).toBeAttached();
  });
  expect(away).toBe(0);

  const back = await countDrawsDuring(page, () =>
    getViewport(page).scrollIntoViewIfNeeded()
  );
  expect(back).toBeGreaterThan(0);
});

test('짐 그림은 화면에 보일 만큼만 받고 넘기면 이어서 받는다', async ({
  page,
}) => {
  const images = new Set<string>();
  page.on('request', request => {
    if (request.url().includes('/images/moving-truck/'))
      images.add(request.url());
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);
  await page.waitForLoadState('networkidle');
  expect(images.size).toBeGreaterThanOrEqual(9);
  expect(images.size).toBeLessThanOrEqual(15);

  const shelf = getPicker(page).getByRole('region', { name: /^소파·의자/ });
  const last = shelf.getByRole('button', { name: /^바 스툴/ });
  await expect(last.getByRole('presentation')).toHaveCount(0);
  await last.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      last
        .getByRole('presentation')
        .evaluate(image => (image as HTMLImageElement).naturalWidth)
    )
    .toBeGreaterThan(0);
});
