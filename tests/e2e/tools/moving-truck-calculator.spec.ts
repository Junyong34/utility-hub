import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/moving-truck-calculator';

async function openCalculator(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

for (const width of [360, 1280]) {
  test(`짐을 담고 일부를 빼 비교한 뒤 새로고침해도 이어서 볼 수 있다 (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await openCalculator(page);
    const showResult = async () => {
      const button = page.getByRole('button', { name: /결과 보기$/ });
      if (await button.isVisible()) await button.click();
    };

    await page.getByRole('button', { name: '소파 담기' }).click();
    await page.getByRole('button', { name: '거실장 담기' }).click();
    await showResult();

    const result = page.getByRole('region', { name: '적재 결과' });
    // 소파 1.798㎥ + 거실장 0.287㎥
    await expect(result.getByText('2.09㎥').first()).toBeVisible();
    await result
      .getByRole('button', { name: '거실 거실장 제외 수량 늘리기' })
      .click();
    await expect(result.getByRole('table')).toContainText('1.8㎥');

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    expect(new URL(page.url()).search).toBe('');

    await page.reload();
    await expect(page.locator('[data-ready="true"]')).toBeVisible();
    await showResult();
    await expect(result.getByRole('table')).toContainText('1.8㎥');

    await result.getByRole('button', { name: '원래대로' }).click();
    await expect(result.getByRole('button', { name: '제외 적용' })).toHaveCount(
      0
    );
    await expect(result.getByText('2.09㎥').first()).toBeVisible();
  });
}

test('PC에서 짐을 담으면 세 영역이 한 화면에 있고 가운데에 추천 차량의 적재 모습이 보인다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);
  const stage = page.getByRole('region', { name: '적재함 보기' });

  await stage.getByRole('button', { name: '거실 짐 추가' }).click();
  await page.getByRole('button', { name: '소파 담기' }).click();
  await page.getByRole('button', { name: 'TV 담기' }).click();

  await expect(
    stage.getByRole('img', { name: /^1톤 탑차 적재 장면. 실은 짐 2개/ })
  ).toBeVisible();
  const recommendation = page.getByTestId('recommendation');
  await expect(recommendation).toContainText('1톤');
  await expect(recommendation).toContainText('여러 자료의 평균값');
  await expect(
    stage.getByRole('button', { name: '왼쪽으로 회전' })
  ).toBeInViewport();
  await expect(
    page.getByRole('region', { name: '적재 결과' })
  ).toBeInViewport();
});

test('3D를 쓸 수 없어도 짐을 담고 부피를 확인할 수 있다', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);

  await page.getByRole('button', { name: '소파 담기' }).click();

  await expect(
    page.getByText('3D를 열지 못해 같은 배치를 목록으로 보여드려요.')
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: '적재 결과' }).getByText('1.8㎥').first()
  ).toBeVisible();
});

test('Worker를 쓸 수 없어도 같은 부피를 계산한다', async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        throw new Error('Worker unavailable');
      }
    } as unknown as typeof Worker;
  });
  await page.setViewportSize({ width: 1280, height: 844 });
  await openCalculator(page);

  await page.getByRole('button', { name: '소파 담기' }).click();

  await expect(
    page.getByRole('region', { name: '적재 결과' }).getByText('1.8㎥').first()
  ).toBeVisible();
});

test('이 계산기만 또는 전체를 초기화하면 새로고침해도 짐이 되살아나지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  await openCalculator(page);
  const addSofa = page.getByRole('button', { name: '소파 담기' });
  const empty = page.getByText('아직 담은 가구가 없어요.');
  const resetMenu = page.getByRole('button', { name: '초기화 메뉴' });

  await addSofa.click();
  await resetMenu.click();
  await page.getByRole('menuitem', { name: /만 초기화$/ }).click();
  await expect(empty).toBeVisible();
  await page.reload();
  await expect(empty).toBeVisible();

  await addSofa.click();
  await expect(empty).toHaveCount(0);
  await resetMenu.click();
  await page.getByRole('menuitem', { name: '모든 계산기 초기화' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '모두 지우기' })
    .click();
  await expect(empty).toBeVisible();
  await page.reload();
  await expect(empty).toBeVisible();
});
