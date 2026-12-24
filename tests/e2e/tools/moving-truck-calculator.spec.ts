import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/moving-truck-calculator';

async function openCalculator(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

/** 규격이 여럿인 품목은 규격까지 골라 담고 품목 목록으로 돌아온다. */
async function addVariant(page: Page, item: string, variant: RegExp) {
  await page
    .getByRole('button', { name: `${item} 규격 고르기`, exact: true })
    .click();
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

    const search = page.getByLabel('전체 검색');
    await search.fill('유모차');
    await search.focus();

    const strollerCard = page.getByRole('button', { name: '유모차 담기' });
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

    // 바로 담는 거실장은 첫 탭에 한 개만 담긴다.
    await search.fill('거실장');
    await search.focus();
    const standCard = page.getByRole('button', { name: '거실장 담기' });
    const standBox = await standCard.boundingBox();
    expect(standBox).not.toBeNull();
    await page.touchscreen.tap(
      standBox!.x + standBox!.width / 2,
      standBox!.y + standBox!.height - 6
    );
    await expect(standCard).toContainText('1개 담음');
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

  const search = page.getByLabel('전체 검색');
  const pickRegion = page.getByRole('region', { name: '짐 고르기' });

  // 건조대 검색에서 세탁건조기가 나오지 않는다.
  await search.fill('건조대');
  await expect(
    pickRegion.getByRole('button', { name: '건조대 담기' })
  ).toBeVisible();
  await expect(pickRegion).not.toContainText('세탁건조기');

  // 헹거 별칭, 게이밍 의자 대안, 옷박스 안내
  await search.fill('헹거');
  await expect(
    pickRegion.getByRole('button', { name: '행거 담기' })
  ).toBeVisible();
  await search.fill('게이밍 의자');
  await expect(
    pickRegion.getByRole('heading', { name: '비슷한 품목' })
  ).toBeVisible();
  await expect(
    pickRegion.getByRole('button', { name: '사무용 의자 담기' })
  ).toBeVisible();
  await search.fill('옷박스');
  await expect(
    pickRegion.getByRole('button', { name: '잔짐 박스 입력으로 이동' })
  ).toBeVisible();

  // 전자렌지 23L, 책상, 모니터, 슈퍼싱글 매트리스 + 중형 박스 8개
  await search.fill('전자렌지');
  await pickRegion.getByRole('button', { name: /23L.*담기$/ }).click();
  await search.fill('책상');
  await pickRegion
    .getByRole('button', { name: '책상 담기', exact: true })
    .click();
  await search.fill('모니터');
  await pickRegion.getByRole('button', { name: '모니터 담기' }).click();
  const dialog = page.getByRole('dialog', { name: '모니터 담기' });
  await dialog.getByLabel(/^가로 \(/).fill('61');
  await dialog.getByLabel(/^깊이 \(/).fill('20');
  await dialog.getByLabel(/^높이 \(/).fill('46');
  await dialog.getByRole('button', { name: '목록에 담기' }).click();
  await search.fill('슈퍼싱글');
  await pickRegion.getByRole('button', { name: /슈퍼싱글.*담기$/ }).click();

  await page.getByRole('radio', { name: '박스 입력' }).click();
  await page.getByRole('button', { name: /^중형 박스.*담기$/ }).click();
  const boxDialog = page.getByRole('dialog', { name: '박스 담기' });
  await boxDialog.getByLabel(/수량/).fill('8');
  await boxDialog.getByRole('button', { name: '목록에 담기' }).click();

  // 다른 짐 검색 버튼이 검색창으로 이동하고 기존 검색어를 선택한다.
  await page.getByRole('button', { name: '다른 짐 검색' }).last().click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('슈퍼싱글');

  // 결과 탭 진입 직후 스크롤 없이 모바일 요약에서 후보와 보수 조건을 읽는다.
  await page.getByRole('button', { name: /결과 보기$/ }).click();
  const summary = page.getByTestId('mobile-result-summary');
  await expect(summary).toContainText('1톤 후보 · 무게 미확인 4개');
  await expect(summary).toContainText('보수적으로 계산하면 1톤 2대');
  await expect(summary).toBeInViewport();
  await summary.getByRole('button', { name: '조건 보기' }).click();
  await expect(page.getByTestId('recommendation')).toBeInViewport();
});

test('가족 흐름에서 1톤 선택 사유 배너와 소파 제외 인라인 비교가 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);

  await addSofa(page);
  await page.getByRole('button', { name: '거실장 담기' }).click();
  await page.getByRole('button', { name: '안방' }).click();
  await addVariant(page, '매트리스', /^더블 .* 담기$/);
  await page.getByRole('button', { name: '서랍장 담기' }).click();
  await page.getByRole('button', { name: '주방' }).click();
  await addVariant(page, '냉장고', /^4도어 871L .* 담기$/);
  await page.getByRole('button', { name: '세탁실' }).click();
  await addVariant(page, '세탁기', /^드럼 25kg \(예시: 삼성.* 담기$/);
  await page.getByRole('button', { name: '아이방' }).click();
  await page.getByRole('button', { name: '유모차 담기' }).click();
  const strollerDialog = page.getByRole('dialog', { name: '유모차 담기' });
  await strollerDialog.getByLabel(/^가로 \(/).fill('60');
  await strollerDialog.getByLabel(/^깊이 \(/).fill('35');
  await strollerDialog.getByLabel(/^높이 \(/).fill('85');
  await strollerDialog.getByRole('button', { name: '목록에 담기' }).click();

  const stage = page.getByRole('region', { name: '적재함 보기' });
  await expect(page.getByTestId('recommendation')).toContainText('2.5톤');
  await expect(stage.getByTestId('stage-plan-badge')).toHaveText(
    '원래 목록 7개'
  );

  // 1톤 선택 시 배너가 자동 추천과 초과 사유를 바로 보여준다.
  await stage.getByRole('combobox', { name: '비교할 차량' }).click();
  await page.getByRole('option', { name: '1톤', exact: true }).click();
  const banner = stage.getByTestId('pinned-stage-banner');
  await expect(banner).toContainText('자동 추천 2.5톤');
  await expect(banner).toContainText(
    '선택한 1톤은 냉장고가 후문보다 32cm 높아요'
  );
  await banner.getByRole('button', { name: '이유 보기' }).click();
  const shown = page.getByTestId('shown-combination');
  await expect(shown).toContainText('186cm');
  await expect(shown).toContainText('32cm 초과');
  await expect(shown).toContainText('22cm 초과');

  // 자동 추천으로 돌아온 뒤 소파 1개 제외 시 인라인 비교와 목록 전환이 동작한다.
  await stage.getByRole('combobox', { name: '비교할 차량' }).click();
  await page.getByRole('option', { name: '자동 추천' }).click();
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

test('재택근무자 흐름에서 검색어 직접 추가, 미측정 보관·복원, 견적 문의용 목록 복사가 동작한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openCalculator(page);

  const search = page.getByLabel('전체 검색');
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
  await page.getByRole('button', { name: '모니터 담기' }).click();
  const monitorDialog = page.getByRole('dialog', { name: '모니터 담기' });
  await monitorDialog.getByLabel(/^가로 \(/).fill('61');
  await monitorDialog.getByRole('button', { name: '나중에 측정' }).click();
  await expect(
    page.getByRole('alertdialog', { name: '이름·공간·수량만 보관할까요?' })
  ).toBeVisible();
  await page.getByRole('button', { name: '나중에 측정으로 보관' }).click();

  await search.fill('유모차');
  await page.getByRole('button', { name: '유모차 담기' }).click();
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

  // 상단 공유 메뉴는 '계산기 링크 복사'로 구분된다.
  await page.getByRole('button', { name: '공유 메뉴 열기' }).click();
  await expect(
    page.getByRole('menuitem', { name: '계산기 링크 복사' })
  ).toBeVisible();
  await page.keyboard.press('Escape');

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
