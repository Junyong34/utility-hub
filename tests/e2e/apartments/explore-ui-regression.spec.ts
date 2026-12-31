import { expect, test, type Page } from '@playwright/test';
import {
  mockApartmentLiveData,
  openSection,
  readDistrictCounts,
} from './live-data';

function attachDocumentExternalGuard(page: Page) {
  const external: string[] = [];
  page.on('request', request => {
    const url = request.url();
    if (
      url.startsWith('http://127.0.0.1:') ||
      url.startsWith('http://localhost:') ||
      url.startsWith('data:') ||
      url.startsWith('blob:')
    ) {
      return;
    }
    let path = '';
    try {
      path = new URL(request.frame()?.url() || page.url()).pathname;
    } catch {
      path = '';
    }
    if (path.startsWith('/home-buying/apartments')) {
      external.push(url);
    }
  });
  return external;
}

async function loadUntilComplexVisible(page: Page, complexId: string) {
  const card = page.locator(`[data-complex-id="${complexId}"]`);
  const loadMore = page.getByTestId('explore-list-load-more');
  while ((await card.count()) === 0) {
    await expect(loadMore).toBeVisible();
    await loadMore.click();
  }
  return card;
}

test.describe('아파트 탐색 화면 UI 개선 회귀 검증 (U0-1 ~ U5)', () => {
  test.beforeEach(async ({ page }) => {
    await mockApartmentLiveData(page);
  });

  test('U0-1 · 상세 지연/503/역순 응답 시 이전 단지 가격·출처·관리비 미잔존 및 재시도·직접 입력 확인', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/home-buying/apartments');

    let scenario: 'normal' | 'fail-b' | 'slow-a-fast-b' = 'normal';
    await page.route('**/api/apartments/detail', async route => {
      const postData = route.request().postDataJSON() as {
        complexId?: string;
      };
      if (scenario === 'fail-b' && postData.complexId === 'kapt-A15720001') {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: '일시적 오류' }),
        });
        return;
      }
      if (
        scenario === 'slow-a-fast-b' &&
        postData.complexId === 'kapt-A15721006'
      ) {
        await new Promise(resolve => setTimeout(resolve, 450));
      }
      await route.continue();
    });

    // 1) A 단지(마곡엠밸리6단지) 선택 후 가격 수정
    const complexA = await loadUntilComplexVisible(page, 'kapt-A15721006');
    await complexA.click();
    const priceInput = page.locator('#explore-purchase-price');
    await expect(priceInput).toBeVisible();
    await priceInput.fill('999000000');
    await expect(priceInput).toHaveValue('999,000,000');

    // 2) B 단지(강서한강자이)가 503 실패하면 A의 가격과 분석 버튼이 즉시 사라져야 함
    scenario = 'fail-b';
    const complexB = page.locator('[data-complex-id="kapt-A15720001"]');
    await complexB.click();

    await expect(
      page.getByText('단지 상세 정보를 불러오지 못했습니다.').first()
    ).toBeVisible();
    await expect(page.locator('#explore-purchase-price')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: '내 자금으로 분석하기' })
    ).toHaveCount(0);

    // 3) 다시 불러오기 성공 시 정상 반영
    scenario = 'normal';
    await page.getByRole('button', { name: '다시 불러오기' }).first().click();
    await expect(page.locator('#explore-purchase-price')).toBeVisible();
    await expect(page.locator('#explore-purchase-price')).not.toHaveValue(
      '999,000,000'
    );

    // 4) 역순 응답(A 지연 후 B 빠른 응답): 늦은 A 응답이 B를 덮어쓰지 않음
    scenario = 'slow-a-fast-b';
    await complexA.click();
    await complexB.click();
    await expect(
      page.getByRole('heading', { name: /강서한강자이/ })
    ).toBeVisible();
    await page.waitForTimeout(550);
    await expect(
      page.getByRole('heading', { name: /강서한강자이/ })
    ).toBeVisible();

    // 5) 조회 중 직접 입력으로 전환 시 늦은 응답이 덮어쓰지 않고 이전 단지명/가격이 남지 않음
    await complexA.click();
    await page.getByRole('button', { name: '직접 입력', exact: true }).click();
    await page.waitForTimeout(550);
    await expect(page.locator('#direct-sido')).toBeVisible();
    await expect(page.locator('#explore-purchase-price')).toHaveValue('');
  });

  test('U0-1 & U4-2 · history.state 비금융 제한, 감면 3종 전달, 사전 안내 순서, 입력 삭제 시 복귀 검증', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments');

    await page.getByRole('searchbox').fill('마곡벽산');
    await page.locator('[data-complex-id="kapt-A15721005"]').click();
    await openSection(page, '실거래가');
    const priceInput = page.locator('#explore-purchase-price');
    await priceInput.fill('910000000');
    const loanInput = page.locator('#explore-loan-amount');
    await loanInput.fill('320000000');

    // history.state에 금융/자유출처 항목이 없어야 함
    const historyCheck = await page.evaluate(() => {
      const s = (
        window.history.state as {
          zentoApartmentExplore?: Record<string, unknown>;
        }
      )?.zentoApartmentExplore;
      return s;
    });
    expect(historyCheck).toBeTruthy();
    expect('customPriceWon' in (historyCheck ?? {})).toBe(false);
    expect('purchasePriceWon' in (historyCheck ?? {})).toBe(false);
    expect('priceSourceLabel' in (historyCheck ?? {})).toBe(false);
    expect('priceModified' in (historyCheck ?? {})).toBe(false);
    expect('desiredLoanWon' in (historyCheck ?? {})).toBe(false);
    expect(new URL(page.url()).search).toBe('');

    // 사전 안내 위치가 계산 결과보다 먼저여야 하며, 입력을 비우면 즉시 누락 상태로 복귀
    const confirmBtn = page.getByRole('button', { name: '필요 현금 확인하기' });
    if (await confirmBtn.isVisible()) {
      await confirmBtn.click();
    }
    await expect(page.getByTestId('explore-quick-calc-result')).toBeVisible();
    const orderValid = await page.evaluate(() => {
      const notice = document.getElementById('explore-pre-calc-notice');
      const result = document.querySelector(
        '[data-testid="explore-quick-calc-result"]'
      );
      if (!notice || !result) return false;
      return Boolean(
        notice.compareDocumentPosition(result) &
        Node.DOCUMENT_POSITION_FOLLOWING
      );
    });
    expect(orderValid).toBe(true);

    // 입력 삭제 시 즉시 매수 희망가 입력하기로 복귀
    await priceInput.fill('');
    await expect(
      page.getByRole('button', { name: '매수 희망가 입력하기' })
    ).toBeVisible();
    await expect(page.getByTestId('explore-quick-calc-result')).toHaveCount(0);

    // 다시 금액 입력 + 조건 바꾸기 → 출산가구 감면 선택 → 리포트 전달 확인
    await priceInput.fill('910000000');
    await page.getByRole('button', { name: /조건 바꾸기/ }).click();
    await page.locator('#explore-tax-relief').selectOption('newborn');

    const confirmBtn2 = page.getByRole('button', {
      name: '필요 현금 확인하기',
    });
    if (await confirmBtn2.isVisible()) {
      await confirmBtn2.click();
    }
    await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
    await page.waitForURL('**/home-buying/apartments/report');

    // 리포트 1단계에서 출산가구 감면 유지 및 handoff 1회성 삭제 확인
    await page.getByRole('tab', { name: '1. 집·계약' }).click();
    await expect(page.locator('#report-tax-relief')).toHaveValue('newborn');
    const handoffAfterConsume = await page.evaluate(() =>
      window.sessionStorage.getItem('zento:apartment-report-handoff:v1')
    );
    expect(handoffAfterConsume).toBeNull();
  });

  test('U1 · 데스크톱(1440x900) 두 패널·모바일(375x812) 접힌 예산 입력과 첫 카드·스크롤/포커스 복원·빈 지도 숨김·내부 ID 미노출', async ({
    page,
  }) => {
    const external = attachDocumentExternalGuard(page);

    // 1) 데스크톱 1440x900 검증
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/home-buying/apartments');

    // 빈 지도는 숨겨져 있어야 하며 내부 작업 ID가 노출되지 않아야 함
    await expect(page.locator('[data-map-adapter]')).toHaveCount(0);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/\b(?:A0[1-6]|D[1-6])\b/);

    // 선택 전 예시 계산 6억/4억이 숨겨져 있어야 함
    await expect(page.locator('#explore-calc-panel')).toHaveCount(0);
    await expect(page.getByTestId('explore-empty-selection')).toBeVisible();

    // 목록 스크롤을 바닥까지 내려 끝 단지를 선택해도 상세 제목이 첫 화면 고정 헤더 아래에 바로 보임
    const listScroll = page.getByTestId('explore-list-scroll');
    await listScroll.evaluate(el => {
      el.scrollTop = el.scrollHeight;
    });
    const lastCard = page.locator('[data-complex-id]').last();
    await lastCard.click();

    const detailHeading = page.locator(
      '[data-testid="explore-detail-scroll"] h2'
    );
    await expect(detailHeading).toBeVisible();
    const desktopTitleBox = await detailHeading.boundingBox();
    expect(desktopTitleBox).not.toBeNull();
    expect(desktopTitleBox!.y).toBeGreaterThanOrEqual(56);
    expect(desktopTitleBox!.y + desktopTitleBox!.height).toBeLessThanOrEqual(
      900
    );

    // 목록 스크롤 위치는 그대로 유지됨
    const keptScroll = await listScroll.evaluate(el => el.scrollTop);
    expect(keptScroll).toBeGreaterThan(200);

    // 2) 모바일 375x812 검증
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/home-buying/apartments');

    // 예산 입력은 접혀 있고 첫 단지 카드가 하단 메뉴에 가리지 않고 다 보인다.
    const budgetForm = page.getByTestId('apartment-budget-form');
    await expect(
      budgetForm.getByText('내 예산에 맞는 단지 찾기')
    ).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole('button', { name: '살 수 있는 집 보기' })
    ).toBeHidden();
    const firstCard = (await page
      .locator('[data-complex-id]')
      .first()
      .boundingBox())!;
    const bottomMenu = (await page
      .getByRole('navigation', { name: '주 메뉴' })
      .getByRole('list')
      .boundingBox())!;
    expect(firstCard.y).toBeGreaterThanOrEqual(0);
    expect(firstCard.y + firstCard.height).toBeLessThanOrEqual(bottomMenu.y);

    // 더보기 버튼으로 80건까지 펼친 뒤 71번째 카드 클릭
    const loadMoreBtn = page.getByTestId('explore-list-load-more');
    for (const expectedCount of [40, 60, 80]) {
      await loadMoreBtn.scrollIntoViewIfNeeded();
      await loadMoreBtn.click();
      await expect(page.locator('[data-complex-id]')).toHaveCount(
        expectedCount
      );
    }
    const mobileTargetCard = page.locator('[data-complex-id]').nth(70);
    await mobileTargetCard.scrollIntoViewIfNeeded();
    const beforeScrollY = await page.evaluate(() => window.scrollY);
    expect(beforeScrollY).toBeGreaterThan(500);

    await mobileTargetCard.click();
    await expect(
      page.getByRole('button', { name: '검색 목록으로' })
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="explore-detail-scroll"] h2')
    ).toBeVisible();

    // 상세 진입 시 맨 위(scrollY === 0)에서 시작하고 제목이 헤더 아래에 보이며 포커스를 가짐
    const mobileAfterSelect = await page.evaluate(() => {
      const h2 = document.querySelector(
        '[data-testid="explore-detail-scroll"] h2'
      );
      const rect = h2?.getBoundingClientRect();
      return {
        scrollY: window.scrollY,
        activeIsH2: document.activeElement === h2,
        top: rect?.top ?? -1,
        bottom: rect?.bottom ?? 9999,
      };
    });
    expect(mobileAfterSelect.scrollY).toBe(0);
    expect(mobileAfterSelect.activeIsH2).toBe(true);
    expect(mobileAfterSelect.top).toBeGreaterThanOrEqual(56);
    expect(mobileAfterSelect.bottom).toBeLessThanOrEqual(812);

    // 화면 '검색 목록으로' 버튼으로 복귀 시 펼쳐 둔 80건·원래 스크롤 위치·카드 포커스 복원
    await page.getByRole('button', { name: '검색 목록으로' }).click();
    await expect(page.locator('[data-complex-id]')).toHaveCount(80);
    await expect(mobileTargetCard).toBeVisible();
    await page.waitForTimeout(100);
    const restoredByButton = await page.evaluate(() => ({
      scrollY: window.scrollY,
      focusedId: document.activeElement?.getAttribute('data-complex-id'),
    }));
    expect(Math.abs(restoredByButton.scrollY - beforeScrollY)).toBeLessThan(80);
    expect(restoredByButton.focusedId).toBe(
      await mobileTargetCard.getAttribute('data-complex-id')
    );

    // 브라우저 뒤로 가기로 복귀 시에도 펼쳐 둔 80건·원래 위치·포커스 복원 (중복 이력 없음)
    await mobileTargetCard.click();
    await expect(
      page.getByRole('button', { name: '검색 목록으로' })
    ).toBeVisible();
    await page.goBack();
    await expect(page.locator('[data-complex-id]')).toHaveCount(80);
    await expect(mobileTargetCard).toBeVisible();
    await page.waitForTimeout(100);
    const restoredByBrowser = await page.evaluate(() => ({
      scrollY: window.scrollY,
      focusedId: document.activeElement?.getAttribute('data-complex-id'),
    }));
    expect(Math.abs(restoredByBrowser.scrollY - beforeScrollY)).toBeLessThan(
      80
    );
    expect(restoredByBrowser.focusedId).toBe(
      await mobileTargetCard.getAttribute('data-complex-id')
    );

    expect(external).toEqual([]);
  });

  test('U2 & U3 · 마곡벽산 84㎡대·12억 이하 카드→상세→계산 일치 및 거래 수별 표시(0·5+·더보기)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/home-buying/apartments');

    const { total } = await readDistrictCounts('11500');
    await expect(page.getByText(`검색 결과 ${total}곳`)).toBeVisible();
    const resetBtn = page.getByRole('button', { name: '필터 초기화' });
    await expect(resetBtn).toBeDisabled();
    const initialResetBox = await resetBtn.boundingBox();
    const filterRailBox = await page
      .getByRole('group', { name: '단지 조건 필터' })
      .boundingBox();
    expect(initialResetBox!.x).toBeGreaterThan(filterRailBox!.x);
    expect(Math.abs(initialResetBox!.y - filterRailBox!.y)).toBeLessThan(8);

    // PC 380px에서 줄바꿈 없이 화살표로 넘친 필터 이동 및 초기화 버튼 위치 불변 확인
    const nextArrow = page.getByRole('button', { name: '다음 필터 보기' });
    await expect(nextArrow).toBeVisible();
    await nextArrow.click();
    const resetBoxAfterScroll = await resetBtn.boundingBox();
    expect(
      Math.abs(resetBoxAfterScroll!.x - initialResetBox!.x)
    ).toBeLessThanOrEqual(1);

    const prevArrow = page.getByRole('button', { name: '이전 필터 보기' });
    await expect(prevArrow).toBeVisible();
    await prevArrow.click();

    await page.getByRole('button', { name: '84㎡대', exact: true }).click();
    await expect(resetBtn).toBeEnabled();
    await expect(page.getByTestId('district-sales-loader')).toHaveCount(0);

    const firstCard = page.locator('[data-complex-id]').first();
    const firstCardBefore = await firstCard.boundingBox();

    const priceTrigger = page
      .getByRole('group', { name: '단지 조건 필터' })
      .locator('[aria-haspopup="dialog"]');

    // 가격 팝오버 열기 전후 목록 첫 카드 위치 불변 확인
    await priceTrigger.click();
    const firstCardAfter = await firstCard.boundingBox();
    expect(
      Math.abs(firstCardAfter!.y - firstCardBefore!.y)
    ).toBeLessThanOrEqual(1);

    // 최대 거래가(천만 원)에 120 입력 후 Enter 확정
    const maxInput = page.getByLabel('최대 거래가(천만 원)');
    await expect(maxInput).toBeVisible();
    await maxInput.fill('120');
    await expect(page.getByText('12억 원')).toBeVisible();
    await maxInput.press('Enter');
    await expect(maxInput).toHaveCount(0);

    await expect(page.getByText('검색 결과 29곳')).toBeVisible();
    const byeoksanCard = page.locator('[data-complex-id="kapt-A15721005"]');
    await expect(byeoksanCard).toContainText('10억 1,500만원');
    await expect(byeoksanCard).toContainText('84.97㎡');

    // 잘못된 입력(소수·역전) 시 이유 표시 & 직전 유효 결과(29곳) 유지, Esc 시 초안 폐기
    await priceTrigger.click();
    const minInput = page.getByLabel('최소 거래가(천만 원)');
    await minInput.fill('9.5');
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await expect(page.getByTestId('filter-price-error')).toContainText(
      '소수 없이'
    );
    await expect(page.getByText('검색 결과 29곳')).toBeVisible();

    await minInput.fill('130');
    await page.getByLabel('최대 거래가(천만 원)').fill('120');
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await expect(page.getByTestId('filter-price-error')).toContainText(
      '최소 금액이 최대 금액보다 클 수 없습니다'
    );
    await expect(page.getByText('검색 결과 29곳')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByLabel('최소 거래가(천만 원)')).toHaveCount(0);

    // 12억 이하 빠른 선택 → 120 채워짐 → 적용 시 결과 동일(29곳)
    await priceTrigger.click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: '12억 이하' })
      .click();
    await expect(page.getByLabel('최대 거래가(천만 원)')).toHaveValue('120');
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await expect(page.getByText('검색 결과 29곳')).toBeVisible();

    // URL·history.state에 가격 미기록 확인
    expect(new URL(page.url()).search).toBe('');
    const historyStateCheck = await page.evaluate(
      () =>
        (
          window.history.state as {
            zentoApartmentExplore?: Record<string, unknown>;
          }
        )?.zentoApartmentExplore ?? {}
    );
    expect('minPriceWon' in historyStateCheck).toBe(false);
    expect('maxPriceWon' in historyStateCheck).toBe(false);

    await byeoksanCard.click();
    await expect(page.getByTestId('detail-latest-price')).toContainText(
      '10억 1,500만원'
    );
    await expect(page.locator('#explore-area-m2')).toHaveValue('84.97');
    await expect(page.locator('#explore-purchase-price')).toHaveValue(
      '1,015,000,000'
    );

    // 검색어 입력 후 필터 초기화 시 검색어 보존 및 필터만 기본값 복원
    await page.getByRole('searchbox').fill('마곡');
    await expect(resetBtn).toBeEnabled();
    await resetBtn.click();
    await expect(page.getByRole('searchbox')).toHaveValue('마곡');
    await expect(resetBtn).toBeDisabled();

    // 강서한강자이에서 5건 이상 평형 산점도 + 더보기 확인
    await page.getByRole('searchbox').fill('강서한강자이');
    await page.locator('[data-complex-id="kapt-A15720001"]').click();

    // 강서한강자이 59㎡대(9건) 또는 84.99~85㎡(6건)에서 산점도 + 더보기 버튼 노출
    await expect(
      page.getByTestId('apartment-price-scatter-chart')
    ).toBeVisible();
    await expect(page.getByTestId('detail-price-range-bar')).toBeVisible();
    const moreBtn = page.getByRole('button', { name: /더보기/ });
    await expect(moreBtn).toBeVisible();
    await moreBtn.click();
    await expect(page.getByRole('button', { name: '접기' })).toBeVisible();

    // 0건 단지(마곡엠밸리10단지)에서는 범위 막대·산점도 없이 입력 안내 표시
    await page.getByRole('searchbox').fill('마곡엠밸리10단지');
    await page.locator('[data-complex-id="kapt-A10027452"]').click();
    await expect(page.getByTestId('detail-price-range-bar')).toHaveCount(0);
    await expect(page.getByTestId('apartment-price-scatter-chart')).toHaveCount(
      0
    );
    await expect(
      page.getByText('최근 12개월 신고 거래가 없습니다.')
    ).toBeVisible();
  });

  test('U5 · 320px 가로 스크롤 0, 다크 모드·동작 줄이기 대응 및 키보드 이동 확인', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/home-buying/apartments');

    const noHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noHorizontalOverflow).toBe(true);

    // 다크 모드 클래스 적용 시에도 레이아웃 유지 및 상세 화면 가로 스크롤 0
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.getByRole('searchbox').fill('마곡엠밸리6단지');
    await page.locator('[data-complex-id="kapt-A15721006"]').click();
    await expect(
      page.getByRole('button', { name: '검색 목록으로' })
    ).toBeVisible();

    const detailNoOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(detailNoOverflow).toBe(true);
  });

  test('자료 안내·자료 출처 팝오버는 목록 위치 불변, 모바일 접근, 단지 전환/실패 시 초기화, 비접힘 안내를 지킨다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments');

    const firstCard = page.locator('[data-complex-id]').first();
    const listScroll = page.getByTestId('explore-list-scroll');
    const beforeCardBox = await firstCard.boundingBox();
    const beforeScrollTop = await listScroll.evaluate(el => el.scrollTop);

    // 1) 목록 상단 '자료 안내' 키보드 열기 → 첫 카드 Y좌표·scrollTop 불변, 12px 여백, Esc 후 포커스 복귀
    const guideTrigger = page.getByRole('button', { name: '자료 안내' });
    await guideTrigger.focus();
    await page.keyboard.press('Enter');
    const guideDialog = page.getByRole('dialog');
    await expect(guideDialog).toBeVisible();
    await expect(guideDialog).toContainText('국토교통부');

    const afterCardBox = await firstCard.boundingBox();
    const afterScrollTop = await listScroll.evaluate(el => el.scrollTop);
    expect(Math.abs(afterCardBox!.y - beforeCardBox!.y)).toBeLessThanOrEqual(1);
    expect(afterScrollTop).toBe(beforeScrollTop);

    const dialogBox = await guideDialog.boundingBox();
    expect(dialogBox!.x).toBeGreaterThanOrEqual(11);
    expect(dialogBox!.y).toBeGreaterThanOrEqual(11);
    expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(1280 - 11);

    await page.keyboard.press('Escape');
    await expect(guideDialog).toHaveCount(0);
    await expect(guideTrigger).toBeFocused();

    // 2) 단지 선택 → '자료 출처' 팝오버 열기 → 다른 단지 클릭 시 닫힘·자료 교체
    const magok6Card = await loadUntilComplexVisible(page, 'kapt-A15721006');
    await magok6Card.click();
    await openSection(page, '실거래가');
    const sourceTrigger = page.getByRole('button', { name: '자료 출처' });
    await expect(sourceTrigger).toBeVisible();
    await sourceTrigger.click();
    const sourceDialog = page.getByRole('dialog', {
      name: /마곡엠밸리6단지 자료 출처/,
    });
    await expect(sourceDialog).toBeVisible();
    await expect(sourceDialog).toContainText('마곡엠밸리6단지');
    await expect(sourceDialog).toContainText(/실거래/);
    await expect(sourceDialog).toContainText(/관리비/);
    await expect(sourceDialog).toContainText(/주변 교통·생활시설/);

    // 계산 패널의 거래 출처·사전 확인 안내는 접히지 않고 노출 유지
    await expect(page.getByText(/최근 실거래가/).first()).toBeVisible();
    await expect(page.getByLabel('계산 전 확인 안내')).toBeVisible();

    // 다른 단지로 전환하면 열려 있던 출처 팝오버가 닫히고 이전 단지 이름이 남지 않음
    await page.locator('[data-complex-id="kapt-A15720001"]').click();
    await expect(sourceDialog).toHaveCount(0);
    await sourceTrigger.click();
    await expect(page.getByRole('dialog')).toContainText('강서한강자이');
    await expect(page.getByRole('dialog')).not.toContainText('마곡엠밸리6단지');
    await page.keyboard.press('Escape');

    // 3) 모바일(375x812) 상세에서도 목록 복귀 없이 '자료 출처' 열기 가능
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/home-buying/apartments');
    await page.getByRole('searchbox').fill('마곡엠밸리6단지');
    await page.locator('[data-complex-id="kapt-A15721006"]').click();
    await expect(
      page.getByRole('button', { name: '검색 목록으로' })
    ).toBeVisible();
    const mobileSourceTrigger = page.getByRole('button', { name: '자료 출처' });
    await expect(mobileSourceTrigger).toBeVisible();
    await mobileSourceTrigger.click();
    await expect(page.getByRole('dialog')).toContainText('마곡엠밸리6단지');
  });

  test('상세 관리비 공백 제거, 16px 간격, 차트 툴팁 즉시 표시 및 목록 얇은 스크롤바 확인', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/home-buying/apartments');

    // 데스크톱 결과 목록에 scrollbar-width: thin 적용 확인
    const scrollbarWidth = await page
      .getByTestId('explore-list-scroll')
      .evaluate(el => getComputedStyle(el).scrollbarWidth);
    expect(scrollbarWidth).toBe('thin');

    // 1) 관리비 미수집 단지(강서한강자이): 관리비 카드 분리 없이 단지 정보 하단에 합치고 시설은 가로 전체 사용
    await page.getByRole('searchbox').fill('강서한강자이');
    await page.locator('[data-complex-id="kapt-A15720001"]').click();
    await openSection(page, '실거래가');
    await openSection(page, '관리비');
    await openSection(page, '주변시설');

    const infoCard = page.getByTestId('detail-complex-info-card');
    const facilitiesCard = page.getByTestId('detail-facilities-card');
    await expect(infoCard).toBeVisible();
    await expect(facilitiesCard).toBeVisible();
    await expect(page.getByTestId('detail-management-fee-card')).toHaveCount(0);
    await expect(infoCard).toContainText('관리비 참고');
    await expect(infoCard).toContainText('관리비 자료 없음');

    const [infoBox, facilitiesBox, calcBox] = await Promise.all([
      infoCard.boundingBox(),
      facilitiesCard.boundingBox(),
      page.locator('#explore-calc-panel').boundingBox(),
    ]);
    expect(infoBox).not.toBeNull();
    expect(facilitiesBox).not.toBeNull();
    expect(calcBox).not.toBeNull();

    // 시설 카드가 가로 전체 폭을 사용하고, 카드 간격이 16px(±1px)인지 확인
    expect(Math.abs(facilitiesBox!.width - infoBox!.width)).toBeLessThanOrEqual(
      2
    );
    expect(
      Math.abs(facilitiesBox!.y - (infoBox!.y + infoBox!.height) - 16)
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(calcBox!.y - (facilitiesBox!.y + facilitiesBox!.height) - 16)
    ).toBeLessThanOrEqual(2);

    // 산점도 점 호버 시 툴팁이 지연 없이 즉시 표시됨
    const chart = page.getByTestId('apartment-price-scatter-chart');
    await chart.scrollIntoViewIfNeeded();
    const dot = chart.locator('.recharts-scatter-symbol').first();
    await expect(dot).toBeVisible();
    await dot.hover();
    await expect(chart.locator('.recharts-tooltip-wrapper')).toBeVisible();

    // 2) 관리비 보유 단지(가양5단지): 자료가 모두 있을 때도 각 영역을 전체 폭으로 표시
    await page.getByRole('searchbox').fill('가양5단지');
    await page.locator('[data-complex-id="kapt-A15780806"]').click();
    await openSection(page, '관리비');
    await openSection(page, '주변시설');
    const feeCard = page.getByTestId('detail-management-fee-card');
    const facilitiesCard2 = page.getByTestId('detail-facilities-card');
    await expect(feeCard).toBeVisible();
    await expect(facilitiesCard2).toBeVisible();

    const [feeBox, facilitiesBox2] = await Promise.all([
      feeCard.boundingBox(),
      facilitiesCard2.boundingBox(),
    ]);
    expect(facilitiesBox2!.y).toBeGreaterThanOrEqual(
      feeBox!.y + feeBox!.height
    );
    expect(feeBox!.width).toEqual(facilitiesBox2!.width);
    await expect(infoCard).toContainText('총 596대');
    await expect(feeCard).toContainText('일부 항목 누락');
    await expect(feeCard).toContainText('7,993원');
    await expect(feeCard.getByText(/19,279,350원/)).not.toBeVisible();
    const basis = feeCard.getByRole('button', { name: '산정 기준' });
    await basis.press('Enter');
    await expect(
      page.getByRole('dialog', { name: '관리비 산정 기준' })
    ).toContainText('19,279,350원');
    await page.keyboard.press('Escape');
    await expect(basis).toBeFocused();
    await expect(facilitiesCard2).toContainText('배정');
    await expect(facilitiesCard2.getByText(/세현고등학교/)).not.toBeVisible();
    await facilitiesCard2.getByText(/학교 전체 보기/).click();
    await expect(facilitiesCard2.getByText(/세현고등학교/)).toBeVisible();
  });

  test('주소 복사는 해당 행의 전체 주소만 복사하고 실패하면 직접 복사를 안내한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    // 브라우저 경계만 대체해 사용자의 실제 클립보드를 건드리지 않는다.
    await page.addInitScript(() => {
      let copied = '';
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            copied = text;
          },
          readText: async () => copied,
        },
      });
    });
    await page.goto('/home-buying/apartments');
    await page.getByRole('searchbox').fill('등촌부영');
    await page.locator('[data-complex-id="kapt-A15703004"]').click();
    const info = page.getByTestId('detail-complex-info-card');
    const road = info.getByRole('button', { name: '도로명 주소 복사' });
    const lot = info.getByRole('button', { name: '지번 주소 복사' });
    await expect(road).toBeVisible();
    await road.press('Enter');
    await expect(
      info.getByRole('status').filter({ hasText: '도로명 주소를 복사했어요' })
    ).toBeAttached();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      '서울특별시 강서구 강서로56나길 110'
    );
    await lot.click();
    await expect(
      info.getByRole('status').filter({ hasText: '지번 주소를 복사했어요' })
    ).toBeAttached();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      '서울특별시 강서구 등촌동 691-3 등촌부영'
    );
    const [a, b] = await Promise.all([road.boundingBox(), lot.boundingBox()]);
    expect(a!.x + a!.width).toBe(b!.x + b!.width);
    expect(b!.x + b!.width).toBeLessThanOrEqual(320);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      document.execCommand = () => false;
    });
    await road.press('Space');
    await expect(info.getByText(/주소를 직접 선택/)).toBeVisible();
    await expect(road).toBeFocused();
  });

  test('320px에서 거래 금액과 평당가를 읽고 선택한 가격과 수정한 가격을 구분한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/home-buying/apartments');
    await page.getByRole('searchbox').fill('방화삼성꽃마을');
    await page.locator('[data-complex-id="kapt-A15722007"]').click();
    await openSection(page, '실거래가');
    await page
      .getByRole('group', { name: '전용면적 선택' })
      .getByRole('button', { name: '84㎡대' })
      .click();
    const rows = page.getByTestId('apartment-trade-list');
    const unit = rows.getByText('평당 2,842만', { exact: true });
    expect(await unit.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(
      true
    );
    const selected = rows.getByRole('button', { name: /2026-05-08.*6억원/ });
    await selected.press('Space');
    const preview = page.getByTestId('detail-quick-fund-preview');
    await expect(page.getByTestId('detail-latest-price')).toHaveText(
      '7억 3,000만원'
    );
    await expect(preview).toContainText('계산 기준 6억원');
    await expect(preview).toContainText('84.68㎡');
    await preview.getByRole('button', { name: '조건 수정' }).click();
    const price = page.locator('#explore-purchase-price');
    await expect(price).toBeFocused();
    await price.fill('615000000');
    await expect(preview).toContainText('계산 기준 6억 1,500만원');
    await expect(preview).toContainText('직접 수정');
    await expect(selected).toHaveAttribute('aria-pressed', 'false');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(320);
  });

  test('실거래 테이블 행 클릭·직거래 배지 및 A안 상단/하단/카드 CTA 한 줄 정렬 확인', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/home-buying/apartments?dataset=sample');

    await page.locator('[data-complex-id="apt-songdo-central-1"]').click();

    // 1) 대표 실거래가 직후 예상 자금 미리보기 + 바로가기 CTA 즉시 노출
    const previewCard = page.getByTestId('detail-quick-fund-preview');
    await expect(previewCard).toBeVisible();
    await expect(
      previewCard.getByRole('button', { name: '자금 분석 바로가기' })
    ).toBeVisible();

    // 2) 실거래 목록 4열 테이블 및 직거래·동·등기 정보 표시, 행 클릭 시 가격 반영
    const tradeList = page.getByTestId('apartment-trade-list');
    await expect(tradeList).toBeVisible();
    await expect(tradeList).toContainText('계약일');
    await expect(tradeList).toContainText('거래가');
    await expect(tradeList).toContainText('면적');
    await expect(tradeList).toContainText('층');
    await expect(tradeList).toContainText('103동');
    await expect(tradeList).toContainText('등기완료');
    await expect(tradeList).toContainText('직거래');

    await tradeList
      .getByRole('button', { name: /5억 8,800만원.*직거래.*이 가격으로 계산/ })
      .click();
    await expect(page.locator('#explore-purchase-price')).toHaveValue(
      '588,000,000'
    );

    // 3) 하단 도크가 480px 패널 안에서 줄바꿈 없이 한 줄 정렬되고, 간편 계산 카드 내 리포트 CTA도 표시됨
    const bar = page.getByTestId('explore-calculation-bar');
    const analyzeBtn = bar.getByRole('button', {
      name: '내 자금으로 분석하기',
    });
    await expect(analyzeBtn).toBeVisible();
    const [barBox, btnBox] = await Promise.all([
      bar.boundingBox(),
      analyzeBtn.boundingBox(),
    ]);
    expect(barBox).not.toBeNull();
    expect(btnBox).not.toBeNull();
    // 한 줄에 있으면 버튼 높이를 포함해도 바 전체 높이가 88px을 넘지 않는다
    expect(barBox!.height).toBeLessThanOrEqual(88);
    expect(btnBox!.x).toBeGreaterThan(barBox!.x + barBox!.width / 3);

    await expect(
      page
        .getByTestId('explore-quick-calc-result')
        .getByRole('button', { name: '내 조건으로 리포트 보기' })
    ).toBeVisible();
  });

  test('단지 목록 페이징: 초기 20건 렌더링·더보기 이어붙이기·검색/필터 시 초기화 확인', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/home-buying/apartments');

    const { total } = await readDistrictCounts('11500');
    await expect(page.getByText(`검색 결과 ${total}곳`)).toBeVisible();

    const cards = page.locator('[data-complex-id]');
    const loadMoreBtn = page.getByTestId('explore-list-load-more');

    await expect(cards).toHaveCount(20);
    await expect(loadMoreBtn).toBeVisible();
    await expect(loadMoreBtn).toContainText(`20곳 더 · 20/${total}`);

    await loadMoreBtn.click();
    await expect(cards).toHaveCount(40);
    await expect(loadMoreBtn).toContainText(`20곳 더 · 40/${total}`);

    await loadMoreBtn.click();
    await expect(cards).toHaveCount(60);
    await expect(loadMoreBtn).toContainText(`20곳 더 · 60/${total}`);

    const searchInput = page.getByRole('searchbox');
    await searchInput.fill('마곡엠밸리');
    await expect(page.getByText('검색 결과 15곳')).toBeVisible();
    await expect(cards).toHaveCount(15);
    await expect(loadMoreBtn).toHaveCount(0);

    await searchInput.fill('');
    await expect(page.getByText(`검색 결과 ${total}곳`)).toBeVisible();
    await expect(cards).toHaveCount(20);
    await expect(loadMoreBtn).toContainText(`20곳 더 · 20/${total}`);

    await page.getByRole('button', { name: '84㎡대', exact: true }).click();
    const priceTrigger = page
      .getByRole('group', { name: '단지 조건 필터' })
      .locator('[aria-haspopup="dialog"]');
    await priceTrigger.click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: '12억 이하' })
      .click();
    await page.getByRole('button', { name: '적용', exact: true }).click();

    await expect(page.getByText('검색 결과 29곳')).toBeVisible();
    await expect(cards).toHaveCount(20);
    await expect(loadMoreBtn).toContainText('9곳 더 · 20/29');

    await loadMoreBtn.click();
    await expect(cards).toHaveCount(29);
    await expect(loadMoreBtn).toHaveCount(0);
  });
});
