import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/moving-truck-calculator';

async function openCalculator(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

/** 규격이 여럿인 품목은 규격까지 골라 담고 품목 목록으로 돌아온다. */
async function addVariant(page: Page, item: string, variant: RegExp) {
  await page.getByRole('button', { name: `${item} 규격 고르기` }).click();
  await page.getByRole('button', { name: variant }).click();
  await page.getByRole('button', { name: '품목 목록으로 돌아가기' }).click();
}
const addSofa = (page: Page) => addVariant(page, '소파', /^3인용 .* 담기$/);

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

    await addSofa(page);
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
  await addSofa(page);
  await addVariant(page, 'TV', /^65형.*LG.* 담기$/);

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

  await addSofa(page);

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

  await addSofa(page);

  await expect(
    page.getByRole('region', { name: '적재 결과' }).getByText('1.8㎥').first()
  ).toBeVisible();
});

test('이 계산기만 또는 전체를 초기화하면 새로고침해도 짐이 되살아나지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  await openCalculator(page);
  const empty = page.getByText('아직 담은 가구가 없어요.');
  const resetMenu = page.getByRole('button', { name: '초기화 메뉴' });

  await addSofa(page);
  await resetMenu.click();
  await page.getByRole('menuitem', { name: /만 초기화$/ }).click();
  await expect(empty).toBeVisible();
  await page.reload();
  await expect(empty).toBeVisible();

  await addSofa(page);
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

for (const width of [320, 1280]) {
  test(`브랜드와 품목으로 검색해 고른 규격이 크기와 출처를 보여주고 부피에 들어간다 (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await openCalculator(page);

    await page.getByLabel('전체 검색').fill('삼성 냉장고 640L');
    const option = page
      .getByRole('region', { name: '짐 고르기' })
      .getByRole('listitem')
      .filter({ hasText: '삼성 RM70F63R2Z' });
    await expect(option).toContainText('91.2 × 69.7 × 185.3cm');
    await expect(
      option.getByRole('link', { name: /삼성 RM70F63R2Z 제품 페이지/ })
    ).toHaveAttribute('href', /^https:\/\/www\.samsung\.com\//);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    await option.getByRole('button', { name: /담기$/ }).click();
    await expect(option).toContainText('1개 담음');
    expect(new URL(page.url()).search).toBe('');

    const showResult = page.getByRole('button', { name: /결과 보기$/ });
    if (await showResult.isVisible()) await showResult.click();
    // 0.912 × 0.697 × 1.853m
    await expect(
      page
        .getByRole('region', { name: '적재 결과' })
        .getByText('1.18㎥')
        .first()
    ).toBeVisible();
  });
}

test('붙박이장을 고르면 통으로 나눠 싣고, 세워서는 실을 차량이 없다고 알린다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);

  await page.getByLabel('전체 검색').fill('한샘 붙박이장 여닫이 10자');
  await page
    .getByRole('region', { name: '짐 고르기' })
    .getByRole('button', { name: /여닫이 10자.*담기$/ })
    .click();

  await expect(
    page
      .getByRole('region', { name: '적재함 보기' })
      .getByRole('img', { name: /적재 장면. 실은 짐 3개/ })
  ).toBeVisible();
  await expect(page.getByTestId('recommendation')).toContainText('톤');
  await expect(page.getByRole('region', { name: '적재 결과' })).toContainText(
    '자세를 추정한 짐은 기본 자세로만 싣고'
  );
});
