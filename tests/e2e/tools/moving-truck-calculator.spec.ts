import { expect, test, type Page } from '@playwright/test';
import {
  addDrawers,
  addSofa,
  addTvStand,
  addVariant,
  openCalculator,
  openRow,
  pickTruck,
} from './moving-truck-actions';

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
    await addTvStand(page);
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

  const search = page.getByRole('searchbox', { name: '짐 검색' });
  const before = await search.boundingBox();
  await expect(page.getByRole('region', { name: '적재 결과' })).toBeHidden();
  await page.getByRole('button', { name: '짐 검색하기' }).click();
  await expect(search).toBeFocused();
  await addSofa(page);
  // 아래쪽 규격을 누르며 스크롤한 만큼은 빼고 자리가 그대로인지 본다.
  await page
    .getByRole('group', { name: '우리 집 짐' })
    .evaluate(panel => panel.scrollTo({ top: 0 }));
  expect(await search.boundingBox()).toEqual(before);
  await addVariant(page, 'TV', /^65형, 스탠드 제외 .*LG.* 담기$/);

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

test('큰 화면에서는 적재함 폭을 유지하며 짐과 결과 패널이 함께 넓어진다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1080 });
  await openCalculator(page);
  const inventory = page.getByRole('group', { name: '우리 집 짐' });
  const stage = page.getByRole('region', { name: '적재함 보기' });
  const result = page.getByRole('region', { name: '적재 결과' });
  await addTvStand(page);
  const widths = () =>
    Promise.all(
      [inventory, stage, result].map(panel =>
        panel.evaluate(element => element.getBoundingClientRect().width)
      )
    );
  const [left, center, right] = await widths();
  await page.setViewportSize({ width: 1920, height: 1080 });
  const expanded = await widths();
  expect(expanded[0]).toBeGreaterThan(left);
  expect(expanded[1]).toBe(center);
  expect(expanded[2]).toBeGreaterThan(right);

  await page.setViewportSize({ width: 2560, height: 1080 });
  expect(await widths()).toEqual(expanded);
});

test('제목과 설명은 계산기 양쪽에 맞고 전체 보기를 종료해도 담은 짐이 유지된다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2048, height: 1000 });
  await openCalculator(page);
  const title = page.getByRole('heading', { level: 1 });
  const description = page.getByText(/^큰 짐부터 골라 보세요/);
  const inventory = page.getByRole('group', { name: '우리 집 짐' });
  const result = page.getByRole('region', { name: '적재 결과' });
  const stage = page.getByRole('region', { name: '적재함 보기' });
  const expand = page.getByRole('button', { name: '전체 보기', exact: true });
  const close = page.getByRole('button', { name: '전체 보기 종료' });
  const left = (await inventory.boundingBox())!.x;
  await addTvStand(page);
  const normal = (await stage.boundingBox())!;
  expect((await title.boundingBox())!.x).toBe(left);
  expect((await description.boundingBox())!.x).toBe(left);
  const right = (await result.boundingBox())!;
  const button = (await expand.boundingBox())!;
  expect(button.x + button.width).toBe(right.x + right.width);

  await expand.click();
  await expect(description).toBeHidden();
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.getByRole('heading', { name: '사용 방법' })).toBeHidden();
  await expect
    .poll(async () => (await stage.boundingBox())!.height)
    .toBeGreaterThan(normal.height);
  expect((await inventory.boundingBox())!.x).toBeLessThan(left);
  await openRow(page, '거실 거실장');
  await inventory.getByRole('button', { name: /거실장 수정$/ }).click();
  const dialog = page.getByRole('dialog', { name: '거실장 수정' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(close).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(expand).toBeFocused();
  await expect(description).toBeVisible();
  await expect(
    inventory.getByRole('button', { name: /거실장 수정$/ })
  ).toBeVisible();
  await expect
    .poll(async () => (await stage.boundingBox())!.height)
    .toBe(normal.height);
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

    await page
      .getByRole('searchbox', { name: '짐 검색' })
      .fill('삼성 냉장고 640L');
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

  await page
    .getByRole('searchbox', { name: '짐 검색' })
    .fill('한샘 붙박이장 여닫이 10자');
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

test('첫 화면에서 검색창과 첫 품목을 스크롤 없이 바로 누를 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openCalculator(page);
  const search = page.getByRole('searchbox');
  const unobstructed = (element: HTMLElement | SVGElement) => {
    const rect = element.getBoundingClientRect();
    return [rect.top + 4, rect.top + rect.height / 2, rect.bottom - 4].every(
      y =>
        element.contains(
          document.elementFromPoint(rect.left + rect.width / 2, y)
        )
    );
  };
  expect(await search.evaluate(unobstructed)).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  const sofa = page.getByRole('button', {
    name: '소파 규격 고르기',
    exact: true,
  });
  expect(await sofa.evaluate(unobstructed)).toBe(true);
  await expect(page.getByRole('button', { name: /결과 보기$/ })).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('잔짐을 모를 때는 결과에서 박스를 추가하고 없음으로 바꿨다가 되돌릴 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCalculator(page);
  await addTvStand(page);
  const result = page.getByRole('button', { name: /결과 보기$/ });
  await expect(result).toContainText('박스 미정');
  await result.click();
  const summary = page.getByTestId('mobile-result-summary');
  await expect(summary).toContainText('무게 미확인 1개');
  await expect(summary).toContainText('박스 수를 몰라 큰 짐만 계산했어요.');
  await page
    .getByRole('button', { name: '잔짐 박스 입력', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: '박스 고르기' })
  ).toBeFocused();
  await page
    .getByRole('button', { name: /^중형 박스.*박스 정보 입력$/ })
    .click();
  await page.getByRole('button', { name: '목록에 담기' }).click();
  await expect(result).toContainText('박스 1개');
  const boxes = page.getByRole('region', { name: '잔짐 박스' });
  await boxes.getByRole('button', { name: /자세히$/ }).click();
  await boxes.getByRole('button', { name: /삭제$/ }).click();
  await expect(result).toContainText('박스 미정');
  await page.getByRole('button', { name: '실행 취소' }).click();
  await expect(result).toContainText('박스 1개');
  await boxes.getByRole('button', { name: /삭제$/ }).click();
  await boxes.getByRole('radio', { name: '잔짐 없음' }).click();
  await expect(result).toContainText('잔짐 없음');
});

test('박스만 옮길 때는 바로 박스를 담고 수량을 다시 수정할 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openCalculator(page);
  await page.getByRole('button', { name: '박스', exact: true }).click();
  const title = page.getByRole('heading', { name: '잔짐 박스' });
  await expect(
    page.getByRole('heading', { name: '박스 고르기' })
  ).toBeVisible();
  await page
    .getByRole('button', { name: /^중형 박스.*박스 정보 입력$/ })
    .click();
  await page.getByRole('button', { name: '목록에 담기' }).click();
  const result = page.getByRole('button', { name: /결과 보기$/ });
  await expect(result).toHaveAccessibleName('박스 1개 결과 보기');
  await page.getByRole('button', { name: '담은 짐 보기' }).click();
  await expect(title).toBeFocused();
  const boxes = page.getByRole('region', { name: '잔짐 박스' });
  await boxes.getByRole('button', { name: /수량 늘리기$/ }).click();
  await expect(result).toHaveAccessibleName('박스 2개 결과 보기');
  await result.click();
  await expect(page.getByText(/^큰 짐부터 골라 보세요/)).not.toBeInViewport();
  await expect(page.getByTestId('mobile-result-summary')).toContainText('톤');
  await expect(page.getByTestId('mobile-result-summary')).not.toContainText(
    '큰 짐만'
  );
});

test('미측정 짐과 별도 운송만 남으면 결과 대신 수정할 목록을 안내한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openCalculator(page);
  const search = page.getByRole('searchbox');
  await search.fill('유모차');
  await page
    .getByRole('button', { name: '유모차 크기 입력', exact: true })
    .click();
  await page.getByRole('button', { name: '나중에 측정', exact: true }).click();
  const result = page.getByRole('button', { name: /결과 보기$/ });
  await expect(result).toBeHidden();
  await page.getByRole('button', { name: '미측정 짐 보기' }).click();
  await expect(
    page.getByRole('heading', { name: '나중에 측정할 짐' })
  ).toBeFocused();
  await search.fill('거실장');
  await addTvStand(page);
  await expect(result).toContainText('미측정 1개 제외');
  await page.getByRole('button', { name: '담은 짐 보기' }).click();
  await expect(
    page.getByRole('heading', { name: '담은 짐', exact: true })
  ).toBeFocused();
  await openRow(page, '거실 거실장');
  const separate = page.getByRole('button', { name: '거실 거실장 별도 운송' });
  await separate.click();
  await expect(result).toBeHidden();
  await expect(
    page.getByRole('button', { name: '미측정 짐 보기' })
  ).toBeVisible();
  await separate.click();
  await result.click();
  await page
    .getByTestId('mobile-result-summary')
    .getByRole('button', { name: '짐 선택으로 돌아가기' })
    .click();
  await expect(separate).toBeFocused();
  await expect(search).toHaveValue('거실장');
});

test('모바일 터치에서 검색 직후 첫 탭으로 품목이 한 번만 열리고 초기화 버튼은 44px 이상이다', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  try {
    await openCalculator(page);

    const resetBox = await page
      .getByRole('button', { name: '초기화 메뉴' })
      .boundingBox();
    expect(resetBox).not.toBeNull();
    expect(resetBox!.height).toBeGreaterThanOrEqual(44);

    const search = page.getByRole('searchbox', { name: '짐 검색' });
    await search.fill('유모차');
    await search.focus();

    const strollerCard = page.getByRole('button', { name: '유모차 크기 입력' });
    const box = await strollerCard.boundingBox();
    expect(box).not.toBeNull();

    // 카드 중앙을 한 번 탭하면 결과 탭으로 넘어가지 않고 입력창이 한 번 열린다.
    await page.touchscreen.tap(
      box!.x + box!.width / 2,
      box!.y + box!.height / 2
    );
    await expect(
      page.getByRole('dialog', { name: '유모차 담기' })
    ).toBeVisible();
    await expect(page.getByRole('region', { name: '적재 결과' })).toBeHidden();
    await page.getByRole('button', { name: '취소' }).click();

    // 카드 하단도 첫 탭에 열린다.
    await search.focus();
    const box2 = await strollerCard.boundingBox();
    expect(box2).not.toBeNull();
    await page.touchscreen.tap(
      box2!.x + box2!.width / 2,
      box2!.y + box2!.height - 6
    );
    await expect(
      page.getByRole('dialog', { name: '유모차 담기' })
    ).toBeVisible();
    await page.getByRole('button', { name: '취소' }).click();

    // 규격이 하나라 바로 담는 전자레인지는 첫 탭에 한 개만 담긴다.
    await search.fill('전자레인지');
    await search.focus();
    const directCard = page.getByRole('button', {
      name: '전자레인지 담기',
      exact: true,
    });
    const directBox = await directCard.boundingBox();
    expect(directBox).not.toBeNull();
    await page.touchscreen.tap(
      directBox!.x + directBox!.width / 2,
      directBox!.y + directBox!.height - 6
    );
    await expect(directCard).toContainText('1개 담음');
    await expect(page.getByRole('region', { name: '적재 결과' })).toBeHidden();
  } finally {
    await context.close();
  }
});

test('원룸 모바일 흐름에서 별칭·건조대·박스·모바일 요약이 의도대로 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCalculator(page);

  const search = page.getByRole('searchbox', { name: '짐 검색' });
  const pickRegion = page.getByRole('region', { name: '짐 고르기' });

  // 건조대 검색에서 세탁건조기가 나오지 않는다.
  await search.fill('건조대');
  await expect(
    pickRegion.getByRole('button', { name: '건조대 크기 입력' })
  ).toBeVisible();
  await expect(pickRegion).not.toContainText('세탁건조기');

  // 헹거 별칭, 게이밍 의자 대안, 옷박스 안내
  await search.fill('헹거');
  await expect(
    pickRegion.getByRole('button', { name: '행거 크기 입력' })
  ).toBeVisible();
  await search.fill('게이밍 의자');
  await expect(
    pickRegion.getByRole('heading', { name: '비슷한 품목' })
  ).toBeVisible();
  await expect(
    pickRegion.getByRole('button', { name: '사무용 의자 규격 고르기' })
  ).toBeVisible();
  await search.fill('옷박스');
  await expect(
    pickRegion.getByRole('button', { name: '박스 고르기' })
  ).toBeVisible();

  // 전자렌지 23L, 책상, 모니터, 슈퍼싱글 매트리스 + 중형 박스 8개
  await search.fill('전자렌지');
  await pickRegion.getByRole('button', { name: /23L.*담기$/ }).click();
  await search.fill('책상');
  await addVariant(page, '책상', /MICKE.* 담기$/);
  await search.fill('모니터');
  await pickRegion.getByRole('button', { name: '모니터 크기 입력' }).click();
  const dialog = page.getByRole('dialog', { name: '모니터 담기' });
  await dialog.getByLabel(/^가로 \(/).fill('61');
  await dialog.getByLabel(/^깊이 \(/).fill('20');
  await dialog.getByLabel(/^높이 \(/).fill('46');
  await dialog.getByRole('button', { name: '목록에 담기' }).click();
  await search.fill('슈퍼싱글');
  await pickRegion
    .getByRole('button', { name: /^매트리스 슈퍼싱글.*담기$/ })
    .click();

  await page.getByRole('button', { name: '박스 담기', exact: true }).click();
  await page
    .getByRole('button', { name: /^중형 박스.*박스 정보 입력$/ })
    .click();
  const boxDialog = page.getByRole('dialog', { name: '박스 담기' });
  await boxDialog.getByLabel(/수량/).fill('8');
  await boxDialog.getByRole('button', { name: '목록에 담기' }).click();

  // 다른 짐 검색 버튼이 검색창으로 이동한다.
  await page.getByRole('button', { name: '다른 짐 검색' }).click();
  await expect(search).toBeFocused();

  // 결과 탭 진입 직후 스크롤 없이 모바일 요약에서 후보와 보수 조건을 읽는다.
  await page.getByRole('button', { name: /결과 보기$/ }).click();
  const summary = page.getByTestId('mobile-result-summary');
  await expect(summary).toContainText('1톤 후보 · 무게 미확인 4개');
  await expect(summary).toContainText('보수적으로 계산하면 1톤 2대');
  await expect(summary).toBeInViewport();
  await summary.getByRole('button', { name: '조건 보기' }).click();
  await expect(page.getByTestId('recommendation')).toBeInViewport();
});

test('줄인 목록을 비교하는 중에도 ‘조건 보기’는 추천 제목으로 이동한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCalculator(page);
  await addSofa(page);
  await addTvStand(page);
  await page.getByRole('button', { name: /결과 보기$/ }).click();
  const result = page.getByRole('region', { name: '적재 결과' });
  await result
    .getByRole('button', { name: '거실 거실장 제외 수량 늘리기' })
    .click();
  await expect(result.getByRole('table').first()).toBeVisible();

  await page
    .getByTestId('mobile-result-summary')
    .getByRole('button', { name: '조건 보기' })
    .click();

  const heading = page.getByTestId('recommendation').getByRole('heading');
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
});

test('가족 흐름에서 1톤 선택 사유 배너와 소파 제외 인라인 비교가 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);

  await addSofa(page);
  await addTvStand(page);
  await page.getByRole('button', { name: '안방' }).click();
  await addVariant(page, '매트리스', /^더블 .* 담기$/);
  await addDrawers(page);
  await page.getByRole('button', { name: '주방' }).click();
  await addVariant(page, '냉장고', /^4도어 871L .* 담기$/);
  await page.getByRole('button', { name: '세탁실' }).click();
  await addVariant(page, '세탁기', /^드럼 25kg \(예시: 삼성.* 담기$/);
  await page.getByRole('button', { name: '아이방' }).click();
  await page.getByRole('button', { name: '유모차 크기 입력' }).click();
  const strollerDialog = page.getByRole('dialog', { name: '유모차 담기' });
  await strollerDialog.getByLabel(/^가로 \(/).fill('60');
  await strollerDialog.getByLabel(/^깊이 \(/).fill('35');
  await strollerDialog.getByLabel(/^높이 \(/).fill('85');
  await strollerDialog.getByRole('button', { name: '목록에 담기' }).click();

  const stage = page.getByRole('region', { name: '적재함 보기' });
  const recommendation = page.getByTestId('recommendation');
  await expect(recommendation).toContainText('2.5톤');
  // 다른 차량을 누르지 않아도 1톤이 안 되는 이유를 읽는다.
  await expect(recommendation).toContainText(
    '냉장고(높이 186cm)가 1톤 뒷문보다 32cm 높아요'
  );
  await expect(stage.getByTestId('stage-plan-badge')).toHaveCount(0);

  // 1톤 선택 시 배너가 자동 추천과 초과 사유를 바로 보여준다.
  await pickTruck(page, '1톤');
  const banner = stage.getByTestId('pinned-stage-banner');
  await expect(banner).toContainText('자동 추천 2.5톤');
  await expect(banner).toContainText(
    '선택한 1톤은 냉장고가 뒷문보다 32cm 높아요'
  );
  await banner.getByRole('button', { name: '이유 보기' }).click();
  const shown = page.getByTestId('shown-combination');
  await expect(shown).toContainText('186cm');
  await expect(shown).toContainText('32cm 초과');
  await expect(shown).toContainText('22cm 초과');

  // 자동 추천으로 돌아온 뒤 소파 1개 제외 시 인라인 비교와 목록 전환이 동작한다.
  await pickTruck(page, '자동 추천');
  const result = page.getByRole('region', { name: '적재 결과' });
  await result
    .getByRole('button', { name: '거실 소파 제외 수량 늘리기' })
    .click();
  const inlineSummary = result.getByTestId('reduce-inline-summary');
  await expect(inlineSummary).toContainText('5.98㎥ → 4.18㎥');
  await expect(inlineSummary).toContainText('1.8㎥');
  await expect(inlineSummary).toContainText('두 경우 모두 2.5톤이에요');
  // 수량을 바꾼 것만으로는 중앙 목록이 자동 전환되지 않는다.
  await expect(stage.getByTestId('stage-plan-badge')).toHaveText(
    '원래 목록 7개'
  );
  await inlineSummary.getByRole('button', { name: '줄인 목록 보기' }).click();
  await expect(stage.getByTestId('stage-plan-badge')).toHaveText(
    '줄인 목록 6개'
  );

  // 새로고침 후 제외 수량은 유지되고 보는 안은 원래 목록으로 초기화된다.
  await page.reload();
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  await expect(stage.getByTestId('stage-plan-badge')).toHaveText(
    '원래 목록 7개'
  );
  await expect(result.getByTestId('reduce-inline-summary')).toContainText(
    '두 경우 모두 2.5톤이에요'
  );
  await result.getByRole('button', { name: '원래대로' }).click();
  await expect(result.getByTestId('reduce-inline-summary')).toHaveCount(0);
});

test('추천 이유에서 걸린 짐을 빼고 비교해도 원래 목록은 그대로다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);
  await addSofa(page);
  await page.getByRole('button', { name: '주방' }).click();
  await addVariant(page, '냉장고', /^4도어 871L .* 담기$/);
  const reason = page.getByTestId('recommendation-reason');
  await expect(reason).toContainText(
    '냉장고(높이 186cm)가 1톤 뒷문보다 32cm 높아요'
  );

  await reason.getByRole('button', { name: '빼고 비교하기' }).click();

  const reduce = page.getByRole('region', { name: '짐 줄여 보기' });
  await expect(
    reduce.getByRole('heading', { name: '짐 줄여 보기' })
  ).toBeFocused();
  await expect(reduce.getByTestId('reduce-inline-summary')).toContainText(
    '2.5톤 → 1톤'
  );
  await expect(
    page.getByRole('textbox', { name: '주방 냉장고 수량' })
  ).toHaveValue('1');
});

test('재택근무자 흐름에서 검색어 직접 추가, 미측정 보관·복원, 견적 문의용 목록 복사가 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openCalculator(page);

  // 공유 메뉴는 스크롤 시 닫히므로 입력을 시작하기 전 페이지 상단에서 확인한다.
  await page.getByRole('button', { name: '공유 메뉴 열기' }).click();
  await expect(
    page.getByRole('menuitem', { name: '계산기 링크 복사' })
  ).toBeVisible();
  await page.keyboard.press('Escape');

  const search = page.getByRole('searchbox', { name: '짐 검색' });
  await search.fill('플로터');
  await page.getByRole('button', { name: '플로터 직접 추가' }).click();
  // 취소하면 검색어를 유지한다.
  await page.getByRole('button', { name: '취소' }).click();
  await expect(search).toHaveValue('플로터');

  await page.getByRole('button', { name: '플로터 직접 추가' }).click();
  const dialog = page.getByRole('dialog', { name: '플로터 담기' });
  await dialog.getByRole('radio', { name: 'mm' }).click();
  await dialog.getByLabel(/^가로 \(/).fill('1450');
  await dialog.getByLabel(/^깊이 \(/).fill('650');
  await dialog.getByLabel(/^높이 \(/).fill('1050');
  await dialog.getByRole('radio', { name: '포장한 크기' }).click();
  await dialog.getByLabel(/한 개 무게/).fill('72');
  await dialog.getByRole('button', { name: '목록에 담기' }).click();
  // 저장 성공 시 검색어가 해제되어 0건 안내가 함께 남지 않는다.
  await expect(search).toHaveValue('');

  // cm로 바꿔 0 차단 후 150cm로 수정한다.
  await openRow(page, '거실 플로터');
  await page.getByRole('button', { name: /플로터 수정$/ }).click();
  const editDialog = page.getByRole('dialog', { name: '플로터 수정' });
  await expect(editDialog.getByLabel(/^가로 \(/)).toHaveValue('145');
  await editDialog.getByLabel(/^가로 \(/).fill('0');
  await editDialog.getByRole('button', { name: '저장' }).click();
  await expect(editDialog).toContainText('0.1cm(1mm)부터 1,000cm');
  await editDialog.getByLabel(/^가로 \(/).fill('150');
  await editDialog.getByRole('button', { name: '저장' }).click();

  // 모니터와 유모차를 나중에 측정으로 보관한다(치수 일부 입력 시 확인 경고).
  await search.fill('모니터');
  await page.getByRole('button', { name: '모니터 크기 입력' }).click();
  const monitorDialog = page.getByRole('dialog', { name: '모니터 담기' });
  await monitorDialog.getByLabel(/^가로 \(/).fill('61');
  await monitorDialog.getByRole('button', { name: '나중에 측정' }).click();
  await expect(
    page.getByRole('alertdialog', { name: '이름·공간·수량만 보관할까요?' })
  ).toBeVisible();
  await page.getByRole('button', { name: '나중에 측정으로 보관' }).click();

  await search.fill('유모차');
  await page.getByRole('button', { name: '유모차 크기 입력' }).click();
  await page
    .getByRole('dialog', { name: '유모차 담기' })
    .getByRole('button', { name: '나중에 측정' })
    .click();

  // 새로고침 후 미측정 2개가 유지된다.
  await page.reload();
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  await expect(page.getByTestId('unmeasured-notice')).toContainText(
    '미측정 2개는 계산에서 빠졌어요'
  );

  // 모니터만 실측하면 1개만 계산에 반영되고 유모차 1개만 남는다.
  await page
    .getByTestId('unmeasured-notice')
    .getByRole('button', { name: /모니터 크기 입력$/ })
    .click();
  const measureDialog = page.getByRole('dialog', { name: '모니터 크기 입력' });
  await measureDialog.getByLabel(/^가로 \(/).fill('61');
  await measureDialog.getByLabel(/^깊이 \(/).fill('20');
  await measureDialog.getByLabel(/^높이 \(/).fill('46');
  await measureDialog.getByRole('button', { name: '목록에 담기' }).click();
  await expect(page.getByTestId('unmeasured-notice')).toContainText(
    '미측정 1개는 계산에서 빠졌어요'
  );

  // 견적 문의용 목록 복사 미리보기 내용 확인 + 클립보드 거부 폴백 확인
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
    document.execCommand = () => false;
  });
  await page.getByRole('button', { name: '견적 문의용 목록 복사' }).click();
  const quoteDialog = page.getByRole('dialog', {
    name: /견적 문의용 목록/,
  });
  const preview = quoteDialog.getByLabel('견적 문의용 목록 미리보기');
  await expect(preview).toHaveValue(/포장 후 150 × 65 × 105cm/);
  await expect(preview).toHaveValue(/72kg/);
  await expect(preview).toHaveValue(/미정/);
  await expect(preview).toHaveValue(/1톤 후보/);
  await expect(preview).toHaveValue(/유모차 1개/);
  await expect(preview).toHaveValue(/적재함 안쪽 길이·폭·높이/);
  await quoteDialog.getByRole('button', { name: '복사하기' }).click();
  await expect(quoteDialog).toContainText('자동 복사가 막혔어요');
});

/** 잘림(overflow)을 반영한 실제 보이는 3D 장면 높이를 잰다. */
async function measureVisibleSceneHeight(page: Page): Promise<number> {
  return page.evaluate(() => {
    const target = document.querySelector<HTMLElement>(
      '[data-testid="truck-scene"] [role="img"]'
    );
    if (!target) return 0;
    const rect = target.getBoundingClientRect();
    let top = rect.top;
    let bottom = rect.bottom;
    let current: HTMLElement | null = target.parentElement;
    while (current) {
      const style = window.getComputedStyle(current);
      const overflowY = style.overflowY;
      const overflow = style.overflow;
      const clips =
        overflowY === 'hidden' ||
        overflowY === 'clip' ||
        overflowY === 'auto' ||
        overflowY === 'scroll' ||
        overflow === 'hidden' ||
        overflow === 'clip' ||
        overflow === 'auto' ||
        overflow === 'scroll';
      if (clips) {
        const parentRect = current.getBoundingClientRect();
        top = Math.max(top, parentRect.top);
        bottom = Math.min(bottom, parentRect.bottom);
      }
      current = current.parentElement;
    }
    return Math.max(0, Math.round(bottom - top));
  });
}

for (const viewport of [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
]) {
  test(`모바일에서 두 차량을 비교하고 짐을 선택해도 3D 장면 높이가 240px 이상 유지된다 (${viewport.width}x${viewport.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openCalculator(page);

    await addTvStand(page);
    await page.getByRole('button', { name: /결과 보기$/ }).click();

    const stage = page.getByRole('region', { name: '적재함 보기' });
    await pickTruck(page, '2.5톤+1톤');

    await stage.getByRole('radio', { name: '목록' }).click();
    await stage.getByRole('button', { name: /거실장 1개/ }).click();
    await stage.getByRole('radio', { name: '3D' }).click();

    await expect(stage.getByRole('img', { name: /적재 장면/ })).toBeVisible();
    const visibleHeight = await measureVisibleSceneHeight(page);
    expect(visibleHeight).toBeGreaterThanOrEqual(240);

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);

    const rotateLeft = stage.getByRole('button', { name: '왼쪽으로 회전' });
    await rotateLeft.scrollIntoViewIfNeeded();
    await expect(rotateLeft).toBeVisible();

    const editButton = stage.getByRole('button', { name: '수정', exact: true });
    await editButton.scrollIntoViewIfNeeded();
    await expect(editButton).toBeVisible();
    await editButton.click();
    const dialog = page.getByRole('dialog', { name: '거실장 수정' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: '취소' }).click();
    await expect(editButton).toBeFocused();
  });
}

test('PC에서 입력 패널을 접고 펼치며 휠 확대·축소와 단일 선택 카드가 동작한다 (1280px)', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);

  const search = page.getByRole('searchbox', { name: '짐 검색' });
  await search.fill('거실장');
  await addTvStand(page);

  const stage = page.getByRole('region', { name: '적재함 보기' });
  const result = page.getByRole('region', { name: '적재 결과' });
  await expect(stage.getByRole('img', { name: /적재 장면/ })).toBeVisible();

  // 목록에서 짐을 선택하면 PC 우측 적재 결과에만 단일 선택 카드가 뜬다.
  await stage.getByRole('radio', { name: '목록' }).click();
  await stage.getByRole('button', { name: /거실장 1개/ }).click();
  await stage.getByRole('radio', { name: '3D' }).click();

  await expect(page.getByTestId('selected-unit-card')).toHaveCount(1);
  await expect(result.getByTestId('selected-unit-card')).toBeVisible();

  // 입력 접기 시 입력 패널이 숨겨지고 적재함 폭이 300px 이상 넓어진다.
  const stageBefore = await stage.boundingBox();
  expect(stageBefore).not.toBeNull();
  const collapseButton = stage.getByRole('button', { name: '짐 접기' });
  await expect(collapseButton).toHaveAttribute('aria-expanded', 'true');
  await collapseButton.click();

  const expandButton = stage.getByRole('button', { name: '짐 펼치기' });
  await expect(expandButton).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('group', { name: '우리 집 짐' })).toBeHidden();
  const stageAfter = await stage.boundingBox();
  expect(stageAfter).not.toBeNull();
  expect(stageAfter!.width - stageBefore!.width).toBeGreaterThanOrEqual(300);
  await expect(result.getByTestId('selected-unit-card')).toBeVisible();

  // 3D 캔버스 위 마우스 휠 시 페이지 스크롤 대신 줌으로 처리된다.
  const canvasBox = await stage
    .getByRole('img', { name: /적재 장면/ })
    .boundingBox();
  expect(canvasBox).not.toBeNull();
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.mouse.move(
    canvasBox!.x + canvasBox!.width / 2,
    canvasBox!.y + canvasBox!.height / 2
  );
  await page.mouse.wheel(0, -120);
  await page.waitForTimeout(150);
  const scrollAfter = await page.evaluate(() => window.scrollY);
  expect(scrollAfter).toBe(scrollBefore);

  // 다시 펼치면 검색어와 입력 상태가 그대로 보존된다.
  await expandButton.click();
  await expect(search).toBeVisible();
  await expect(search).toHaveValue('거실장');
  expect(errors).toEqual([]);
});

test('1024px 중간 폭에서 장면 위 요약과 입력 접기가 동작하고 가로 넘침이 없다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openCalculator(page);

  await addTvStand(page);
  const summary = page.getByTestId('mobile-result-summary');
  await expect(summary).toBeVisible();
  await expect(summary).toContainText('1톤');

  const stage = page.getByRole('region', { name: '적재함 보기' });
  await stage.getByRole('button', { name: '짐 접기' }).click();
  await expect(stage.getByRole('button', { name: '짐 펼치기' })).toBeVisible();
  await expect(page.getByRole('group', { name: '우리 집 짐' })).toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true);
});

test('다중 차량 조합에서 전체 보기와 개별 차량(1번·2번) 전환이 3D·목록에 모두 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);

  await addSofa(page);
  await addTvStand(page);

  const stage = page.getByRole('region', { name: '적재함 보기' });
  await pickTruck(page, '5톤+2.5톤');

  const slotControl = stage.getByRole('group', { name: '볼 차량' });
  await expect(
    slotControl.getByRole('radio', { name: '전체 (2대)' })
  ).toBeChecked();
  await expect(
    slotControl.getByRole('radio', { name: '1번 차 · 5톤 탑차' })
  ).toBeVisible();
  await expect(
    slotControl.getByRole('radio', { name: '2번 차 · 2.5톤 탑차' })
  ).toBeVisible();
  await expect(
    stage.getByRole('img', { name: /^차량 2대 전체 적재 장면/ })
  ).toBeVisible();

  // 목록 모드에서도 전체 보기(차량별 구역)와 개별 차량 전환이 연동된다.
  await stage.getByRole('radio', { name: '목록' }).click();
  await expect(
    stage.getByRole('heading', { name: '1번 차 · 5톤 탑차' })
  ).toBeVisible();
  await expect(
    stage.getByRole('heading', { name: '2번 차 · 2.5톤 탑차' })
  ).toBeVisible();
  // 짐마다 그림이 있고, 남는 폭에는 옆으로 이어서 놓는다.
  const cards = stage.getByRole('list').first().getByRole('listitem');
  await expect(cards.first().locator('img')).toBeVisible();
  const [firstCard, secondCard] = await Promise.all([
    cards.nth(0).boundingBox(),
    cards.nth(1).boundingBox(),
  ]);
  expect(secondCard!.y).toBe(firstCard!.y);

  await slotControl.getByRole('radio', { name: '2번 차 · 2.5톤 탑차' }).click();
  await expect(
    stage.getByRole('heading', { name: '1번 차 · 5톤 탑차' })
  ).toHaveCount(0);

  // 3D 모드에서 1번 차 → 2번 차 → 전체 (2대) 전환 검증
  await stage.getByRole('radio', { name: '3D' }).click();
  await expect(
    stage.getByRole('img', { name: /^2번째 차량 · 2.5톤 탑차 적재 장면/ })
  ).toBeVisible();
  await slotControl.getByRole('radio', { name: '1번 차 · 5톤 탑차' }).click();
  await expect(
    stage.getByRole('img', { name: /^1번째 차량 · 5톤 탑차 적재 장면/ })
  ).toBeVisible();
  await slotControl.getByRole('radio', { name: '전체 (2대)' }).click();
  await expect(
    stage.getByRole('img', { name: /^차량 2대 전체 적재 장면/ })
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true);
});

test('5톤 2대를 넘는 대량 짐을 넣으면 3대 이상으로 자동 확장하고 1·2·3번 차량을 전환할 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);

  await addSofa(page);
  const qtyInput = page.getByRole('textbox', { name: '거실 소파 수량' });
  await qtyInput.fill('10');
  await qtyInput.press('Enter');

  const recommendation = page.getByTestId('recommendation');
  await expect(recommendation).toContainText(/5톤 (?:2대\+|3대)/);

  const stage = page.getByRole('region', { name: '적재함 보기' });
  const slotGroup = stage.getByRole('group', { name: '볼 차량' });
  await expect(
    slotGroup.getByRole('button', { name: '전체 (3대)' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(slotGroup.getByRole('button', { name: /1번 차/ })).toBeVisible();
  await expect(slotGroup.getByRole('button', { name: /2번 차/ })).toBeVisible();
  await expect(slotGroup.getByRole('button', { name: /3번 차/ })).toBeVisible();

  await expect(
    stage.getByRole('img', { name: /^차량 3대 전체 적재 장면/ })
  ).toBeVisible();

  await slotGroup.getByRole('button', { name: /3번 차/ }).click();
  await expect(
    stage.getByRole('img', { name: /^3번째 차량 · / })
  ).toBeVisible();
  await slotGroup.getByRole('button', { name: '전체 (3대)' }).click();
  await expect(
    stage.getByRole('img', { name: /^차량 3대 전체 적재 장면/ })
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true);
});

async function expectInsideStageAndUnclipped(
  stage: ReturnType<Page['getByRole']>,
  button: ReturnType<Page['getByRole']>
) {
  await expect(button).toBeVisible();
  const stageBox = await stage.boundingBox();
  const btnBox = await button.boundingBox();
  expect(stageBox).not.toBeNull();
  expect(btnBox).not.toBeNull();
  expect(btnBox!.x).toBeGreaterThanOrEqual(stageBox!.x - 1);
  expect(btnBox!.y).toBeGreaterThanOrEqual(stageBox!.y - 1);
  expect(btnBox!.x + btnBox!.width).toBeLessThanOrEqual(
    stageBox!.x + stageBox!.width + 1
  );
  expect(btnBox!.y + btnBox!.height).toBeLessThanOrEqual(
    stageBox!.y + stageBox!.height + 1
  );
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
]) {
  test(`데스크톱 첫 화면에서 작업 영역 시작점과 카메라 조작부가 보인다 (${viewport.width}x${viewport.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openCalculator(page);

    await addTvStand(page);
    const stage = page.getByRole('region', { name: '적재함 보기' });
    await expect(stage.getByRole('img', { name: /적재 장면/ })).toBeVisible();

    const stageBox = await stage.boundingBox();
    expect(stageBox).not.toBeNull();
    expect(stageBox!.y).toBeLessThanOrEqual(245);

    const rotateLeft = stage.getByRole('button', { name: '왼쪽으로 회전' });
    const resetCamera = stage.getByRole('button', { name: '원위치' });
    await expectInsideStageAndUnclipped(stage, rotateLeft);
    await expectInsideStageAndUnclipped(stage, resetCamera);
    await expect(rotateLeft).toBeInViewport();
    await expect(resetCamera).toBeInViewport();

    if (viewport.width === 1366) {
      await pickTruck(page, '2.5톤+1톤');
      await expect(stage.getByTestId('pinned-stage-banner')).toBeVisible();
      await expectInsideStageAndUnclipped(stage, rotateLeft);
      await expectInsideStageAndUnclipped(stage, resetCamera);
    }
  });
}

test('다중 차량 3·9·10대에서 입력을 펼친 채로 모든 차량과 조작부에 접근할 수 있다 (1280x800)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);

  await addSofa(page);
  const qtyInput = page.getByRole('textbox', { name: '거실 소파 수량' });
  const stage = page.getByRole('region', { name: '적재함 보기' });
  const resetCamera = stage.getByRole('button', { name: '원위치' });
  const wallsButton = stage.getByRole('button', { name: '외벽 표시' });

  // 3대: 버튼 그룹 유지, 3번 차 선택 및 조작부 노출 확인
  await qtyInput.fill('12');
  await qtyInput.press('Enter');
  const slotGroup = stage.getByRole('group', { name: '볼 차량' });
  await expect(
    slotGroup.getByRole('button', { name: '전체 (3대)' })
  ).toBeVisible();
  await slotGroup.getByRole('button', { name: /3번 차/ }).click();
  await expect(
    stage.getByRole('img', { name: /^3번째 차량 · / })
  ).toBeVisible();
  await expectInsideStageAndUnclipped(stage, resetCamera);
  await expectInsideStageAndUnclipped(stage, wallsButton);

  // 9대: 2줄을 넘으므로 combobox 전환, 기존 선택(3번 차) 보존 후 9번 차 선택 및 조작부 노출 확인
  await qtyInput.fill('35');
  await qtyInput.press('Enter');
  const slotSelect = stage.getByRole('combobox', { name: '볼 차량' });
  await expect(slotSelect).toBeVisible();
  await expect(slotSelect).toContainText('3번 차');
  await slotSelect.click();
  await expect(page.getByRole('option', { name: '전체 (9대)' })).toBeVisible();
  await page.getByRole('option', { name: /9번 차/ }).click();
  await expect(
    stage.getByRole('img', { name: /^9번째 차량 · / })
  ).toBeVisible();
  await expectInsideStageAndUnclipped(stage, resetCamera);
  await expectInsideStageAndUnclipped(stage, wallsButton);

  // 입력 접기 시에도 선택한 9번 차 유지 및 조작부 잘림 없음
  await stage.getByRole('button', { name: '짐 접기' }).click();
  await expect(
    stage.getByRole('img', { name: /^9번째 차량 · / })
  ).toBeVisible();
  await expectInsideStageAndUnclipped(stage, resetCamera);
  await stage.getByRole('button', { name: '짐 펼치기' }).click();

  // 10대: combobox 유지, 10번 차 선택 및 조작부 노출 확인
  await qtyInput.fill('150');
  await qtyInput.press('Enter');
  await expect(slotSelect).toBeVisible();
  await expect(slotSelect).toContainText('9번 차');
  await slotSelect.click();
  await expect(page.getByRole('option', { name: '전체 (10대)' })).toBeVisible();
  await page.getByRole('option', { name: /10번 차/ }).click();
  await expect(
    stage.getByRole('img', { name: /^10번째 차량 · / })
  ).toBeVisible();
  await expectInsideStageAndUnclipped(stage, resetCamera);
});

for (const width of [320, 1280]) {
  test(`소파 테이블·소파 흔한 크기 프리셋 선택 후 수정과 연결된 카테고리·박스 UI가 동작한다 (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await openCalculator(page);

    // 소파 테이블: 100~260cm 기본 프리셋이 미리 채워져 열리고, 180cm 선택 후 깊이 수정해 담기
    await page.getByRole('button', { name: '소파 테이블 크기 입력' }).click();
    const tableDialog = page.getByRole('dialog', { name: '소파 테이블 담기' });
    await expect(tableDialog.getByLabel(/^가로 \(/)).toHaveValue('120');
    const presetGroup = tableDialog.getByRole('group', {
      name: '흔한 크기 선택',
    });
    await presetGroup.getByRole('button', { name: /180cm 대형/ }).click();
    await expect(tableDialog.getByLabel(/^가로 \(/)).toHaveValue('180');
    await expect(tableDialog.getByLabel(/^깊이 \(/)).toHaveValue('75');
    await expect(tableDialog.getByLabel(/^높이 \(/)).toHaveValue('40');
    await tableDialog.getByLabel(/^깊이 \(/).fill('80');
    await tableDialog.getByRole('button', { name: '목록에 담기' }).click();

    // 소파: 50~400cm 흔한 크기와 제조사 예시가 함께 보이고, 300cm 4인용 선택 시 수정 창이 채워진다
    await page
      .getByRole('button', { name: '소파 규격 고르기', exact: true })
      .click();
    const sofaPresets = page.getByRole('group', { name: '소파 흔한 크기' });
    await expect(
      sofaPresets.getByRole('button', { name: /50cm 스툴/ })
    ).toBeVisible();
    await expect(
      sofaPresets.getByRole('button', { name: /400cm 초대형/ })
    ).toBeVisible();
    await sofaPresets.getByRole('button', { name: /300cm 4인용/ }).click();
    const sofaDialog = page.getByRole('dialog', { name: '소파 담기' });
    await expect(sofaDialog.getByLabel(/^가로 \(/)).toHaveValue('300');
    await expect(sofaDialog.getByLabel(/^깊이 \(/)).toHaveValue('98');
    await expect(sofaDialog.getByLabel(/^높이 \(/)).toHaveValue('84');
    await sofaDialog.getByRole('button', { name: '목록에 담기' }).click();

    // 거실 공간 탭에 담은 수량(2개)이 표시되고, 박스 카테고리에서 이사업체 크기를 먼저 보여준다
    await expect(
      page.getByRole('button', { name: '거실 (2개 담음)' })
    ).toBeVisible();

    await page.getByRole('button', { name: '박스', exact: true }).click();
    const movers = page.getByRole('region', {
      name: '이사업체에서 많이 쓰는 크기',
    });
    await expect(
      movers.getByRole('button', { name: /^단프라 중형 박스.*박스 정보 입력$/ })
    ).toContainText('60 × 41 × 47cm');
    await page
      .getByRole('button', { name: '다른 플라스틱 박스 8종 더 보기' })
      .click();
    await expect(
      page.getByRole('button', { name: /^리빙박스 65L.*박스 정보 입력$/ })
    ).toBeVisible();

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);

    const showResult = page.getByRole('button', { name: /결과 보기$/ });
    if (await showResult.isVisible()) await showResult.click();
    // 소파 테이블 1.8×0.8×0.4=0.576㎥ + 소파 3.0×0.98×0.84=2.4696㎥ => 3.05㎥
    await expect(
      page
        .getByRole('region', { name: '적재 결과' })
        .getByText('3.05㎥')
        .first()
    ).toBeVisible();
  });
}

test('폐기 예정·별도 운송 원클릭 토글과 짐 줄여 보기 필터·일괄 빼 보기·트럭 포함이 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);

  await addSofa(page);
  await addTvStand(page);

  // 담은 짐 카드에서 원클릭으로 소파는 폐기 예정, 거실장은 별도 운송으로 표시한다.
  await openRow(page, '거실 소파');
  await page.getByRole('button', { name: '거실 소파 폐기 예정' }).click();
  await expect(
    page.getByRole('button', { name: '거실 소파 폐기 예정' })
  ).toHaveAttribute('aria-pressed', 'true');
  await openRow(page, '거실 거실장');
  await page.getByRole('button', { name: '거실 거실장 별도 운송' }).click();
  await expect(
    page.getByRole('button', { name: '거실 거실장 별도 운송' })
  ).toHaveAttribute('aria-pressed', 'true');

  const reduce = page.getByRole('region', { name: '짐 줄여 보기' });
  const filterGroup = reduce.getByRole('group', {
    name: '짐 줄여 보기 필터',
  });
  // 기본은 전체 표시 (일반 + 폐기 예정 + 별도 운송)
  await expect(
    filterGroup.getByRole('button', { name: '전체 (2)' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(reduce).toContainText('거실 소파');
  await expect(reduce).toContainText('거실 거실장');

  // 폐기 예정 필터로 소파만 보고 일괄 빼 보기로 비교한다.
  await filterGroup.getByRole('button', { name: '폐기 예정 (1)' }).click();
  await expect(reduce).toContainText('거실 소파');
  await expect(reduce).not.toContainText('거실 거실장');
  await reduce.getByRole('button', { name: '폐기 예정 모두 빼 보기' }).click();
  await expect(reduce.getByTestId('reduce-inline-summary')).toBeVisible();
  await reduce.getByRole('button', { name: '줄인 목록 보기' }).click();
  await expect(page.getByRole('region', { name: '적재함 보기' })).toContainText(
    '이 목록에는 트럭에 실을 짐이 없어요'
  );

  // 별도 운송 필터로 거실장만 보고 트럭에 다시 포함한다.
  await filterGroup.getByRole('button', { name: '별도 운송 (1)' }).click();
  await expect(reduce).toContainText('거실 거실장');
  await expect(reduce).not.toContainText('거실 소파');
  await reduce.getByRole('button', { name: '거실 거실장 트럭에 포함' }).click();
  await expect(
    filterGroup.getByRole('button', { name: '별도 운송 (0)' })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: '거실 거실장 별도 운송' })
  ).toHaveAttribute('aria-pressed', 'false');

  // 새로고침 후에도 폐기 예정 표시가 유지된다.
  await page.reload();
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  await openRow(page, '거실 소파');
  await expect(
    page.getByRole('button', { name: '거실 소파 폐기 예정' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page
      .getByRole('region', { name: '짐 줄여 보기' })
      .getByRole('button', { name: '폐기 예정 (1)' })
  ).toBeVisible();
});

test('담은 짐이 많아지면 마지막 공간만 펼치고 잔짐 박스는 따로 보여준다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCalculator(page);
  const spaces = page.getByRole('group', { name: '공간과 박스' });
  await addSofa(page);
  await addTvStand(page);
  await spaces.getByRole('button', { name: '안방' }).click();
  await addDrawers(page);
  await addVariant(page, '매트리스', /^퀸 .*VESTERÖY.* 담기$/);
  await addVariant(page, '매트리스', /^더블 .* 담기$/);
  await spaces.getByRole('button', { name: '주방' }).click();
  await addVariant(page, '냉장고', /^4도어 871L .* 담기$/);
  const living = page.getByRole('button', { name: '거실 짐 2개' });
  await expect(living).toHaveAttribute('aria-expanded', 'true');

  await spaces.getByRole('button', { name: '세탁실' }).click();
  await addVariant(page, '세탁기', /^드럼 25kg \(예시: 삼성.* 담기$/);
  await expect(living).toHaveAttribute('aria-expanded', 'false');
  await expect(
    page.getByRole('button', { name: '세탁실 짐 1개' })
  ).toHaveAttribute('aria-expanded', 'true');

  await living.click();
  await expect(
    page.getByRole('textbox', { name: '거실 소파 수량' })
  ).toBeVisible();

  await spaces.getByRole('button', { name: '박스', exact: true }).click();
  await page
    .getByRole('button', { name: /^단프라 중형 박스.*박스 정보 입력$/ })
    .click();
  await page.getByRole('button', { name: '목록에 담기' }).click();
  await expect(
    page.getByRole('region', { name: '잔짐 박스' }).getByRole('listitem')
  ).toHaveCount(1);
  await expect(
    spaces.getByRole('button', { name: '박스 (1개 담음)' })
  ).toBeVisible();
});
