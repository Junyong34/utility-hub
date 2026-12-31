import { expect, test, type Page } from '@playwright/test';

const PLANNER_STORAGE_KEY = 'zento:move-in-planner';

test.use({ viewport: { width: 390, height: 844 } });

async function clearPlannerStorage(page: Page) {
  await page.goto('/');
  await page.evaluate(
    key => window.localStorage.removeItem(key),
    PLANNER_STORAGE_KEY
  );
}

async function selectHeroRegion(
  page: Page,
  sidoName: string,
  districtName: string
) {
  await page.locator('#home-hero-region-sido').click();
  await page.getByRole('option', { name: sidoName, exact: true }).click();
  await page.locator('#home-hero-region-district').click();
  await page.getByRole('option', { name: districtName, exact: true }).click();
}

// 시장 지표를 수집하기 전에는 은행 공시 범위를 보여준다.
const RATE_SUMMARY_NAME = /오늘의 금리 지표|은행 공시 금리/;

test.describe('주거·생활비 홈', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/maps.js?*', route => route.abort());
  });
  test('H1 매매가 히어로는 초기에 비어 있고, 입력 시 3줄 결과와 가정을 표시한다', async ({
    page,
  }) => {
    await page.goto('/');

    const salePriceInput = page.locator('#home-hero-sale-price');
    await expect(salePriceInput).toBeVisible();
    await expect(salePriceInput).toHaveValue('');
    await expect(page.getByTestId('home-hero-empty')).toBeVisible();
    await expect(page.getByTestId('home-hero-result')).toHaveCount(0);

    await selectHeroRegion(page, '서울특별시', '강남구');
    await salePriceInput.fill('500000000');

    const resultBox = page.getByTestId('home-hero-result');
    await expect(resultBox).toBeVisible();
    await expect(resultBox).toContainText(
      '무주택→1주택, 85㎡ 이하, 감면 미적용'
    );
    await expect(resultBox).toContainText('취득세·지방교육세 등 세금');
    await expect(resultBox).toContainText('5,650,000원');
    // 소계에 들어간 항목을 빠짐없이 보여 준다.
    await expect(resultBox).toContainText('인지세(매매계약서) 150,000원');
    await expect(resultBox).toContainText('중개보수·채권 등 기타 부대비용');
    await expect(resultBox).toContainText('예상 부대비용 합계');
  });

  test('모바일에서 매매가를 넣으면 화면을 내리지 않아도 합계가 보인다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#home-hero-sale-price').fill('500000000');

    const summary = page.getByTestId('home-hero-summary');
    const total = page
      .getByTestId('home-hero-result')
      .getByText('예상 부대비용 합계', { exact: true })
      .locator('..')
      .locator('dd');
    await expect(summary).toBeInViewport();
    await expect(summary).toContainText(await total.innerText());
  });

  test('H1에서 필요한 현금 전체 보기와 대출 한도 보기 링크로 이동하면 매매가가 반영된다', async ({
    page,
  }) => {
    await page.goto('/');

    await selectHeroRegion(page, '서울특별시', '강남구');
    await page.locator('#home-hero-sale-price').fill('500000000');

    const resultBox = page.getByTestId('home-hero-result');
    await resultBox
      .getByRole('link', { name: '필요한 현금 전체 보기' })
      .click();
    await expect(page).toHaveURL(/\/tools\/home-buying-funds-calculator/);
    await expect(page.locator('#salePrice')).toHaveValue('500,000,000');

    await page.goto('/');
    await selectHeroRegion(page, '서울특별시', '강남구');
    await page.locator('#home-hero-sale-price').fill('500000000');
    await page
      .getByTestId('home-hero-result')
      .getByRole('link', { name: '대출 한도 보기' })
      .click();
    await expect(page).toHaveURL(/\/tools\/mortgage-limit-calculator/);
    await expect(page.locator('#mortgage-sale-price')).toHaveValue(
      '500,000,000'
    );
  });

  test('H2 매수 단계를 고르면 질문과 대표 계산기가 바뀌고 전체 과정도 같은 단계로 열린다', async ({
    page,
  }) => {
    await page.goto('/');
    const journey = page.getByRole('region', { name: '아파트 매수 과정' });
    const stages = journey.getByRole('navigation', { name: '매수 단계' });

    await expect(stages.getByRole('button')).toHaveText([
      '예산',
      '대출',
      '계약',
      '잔금·등기',
      '이사',
      '보유·대환',
    ]);
    await expect(stages.getByRole('button', { name: '예산' })).toHaveAttribute(
      'aria-current',
      'step'
    );
    await expect(
      journey.getByRole('heading', { name: '내 예산으로 살 수 있는 집은?' })
    ).toBeVisible();
    await expect(
      journey.getByRole('link', { name: '살 수 있는 집값 계산하기' })
    ).toHaveAttribute('href', '/tools/affordable-home-price-calculator');

    await stages.getByRole('button', { name: '대출' }).click();
    await expect(
      journey.getByRole('link', { name: '주담대 한도 계산하기' })
    ).toBeVisible();
    await expect(
      journey.getByRole('link', { name: '은행별 공시 금리' })
    ).toHaveAttribute('href', '/mortgage-rates');

    await journey.getByRole('link', { name: '전체 과정 보기' }).click();
    await expect(page).toHaveURL('/home-buying/guide#loan');
    await expect(
      page
        .getByRole('navigation', { name: '매수 단계' })
        .getByRole('button', { name: /^대출/ })
    ).toHaveAttribute('aria-current', 'step');
  });

  test('H2 계산기에 다녀와도 홈에서 고른 매수 단계가 그대로다', async ({
    page,
  }) => {
    await page.goto('/');
    const journey = page.getByRole('region', { name: '아파트 매수 과정' });
    await journey.getByRole('button', { name: '이사' }).click();
    await journey.getByRole('link', { name: '이삿짐 톤수 계산하기' }).click();
    await expect(page).toHaveURL('/tools/moving-truck-calculator');

    await page.goBack();

    await expect(journey.getByRole('button', { name: '이사' })).toHaveAttribute(
      'aria-current',
      'step'
    );
    await expect(
      journey.getByRole('link', { name: '이삿짐 톤수 계산하기' })
    ).toBeVisible();
  });

  test('단계별 대표 도구에서 매매 비용·대출·전세·월세 계산과 이사 허브로 이동할 수 있다', async ({
    page,
  }) => {
    await page.goto('/');

    const stageToolsSection = page.getByRole('region', {
      name: '단계별 대표 도구',
    });
    await expect(stageToolsSection).toBeVisible();
    await expect(
      stageToolsSection.getByTestId('stage-tool-group-purchase-costs')
    ).toBeVisible();
    await expect(
      stageToolsSection.getByTestId('stage-tool-group-loans-rates')
    ).toBeVisible();
    const renting = stageToolsSection.getByTestId('stage-tool-group-renting');
    await expect(
      renting.getByRole('link', { name: '이사 준비 보기' })
    ).toHaveAttribute('href', '/moving');
    await expect(
      renting.locator('a[href="/tools/rent-conversion-calculator"]')
    ).toBeVisible();
  });

  test('금리 요약은 예시 숫자 없이 출처와 함께 보인다', async ({ page }) => {
    await page.goto('/');

    const rateSummary = page.getByRole('region', { name: RATE_SUMMARY_NAME });
    await expect(rateSummary).toBeVisible();
    await expect(rateSummary.getByText('예시 데이터')).toHaveCount(0);
    await expect(rateSummary).toContainText(/금융감독원|한국은행/);
  });

  test('플래너 요약 행은 저장 시에만 보이고 잔금일·할일 진행률·높이·간격 규칙을 지킨다', async ({
    page,
  }) => {
    await clearPlannerStorage(page);
    const resumeCard = page.getByRole('region', {
      name: '내 입주·이사 플래너 이어서 하기',
    });

    await page.goto('/');
    await expect(
      page.getByRole('region', { name: RATE_SUMMARY_NAME })
    ).toBeVisible();
    await expect(resumeCard).toHaveCount(0);

    // 플래너를 열기만 하고 입력하지 않으면 여전히 카드가 없다.
    await page.goto('/tools/move-in-planner');
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.goto('/');
    await expect(
      page.getByRole('region', { name: RATE_SUMMARY_NAME })
    ).toBeVisible();
    await expect(resumeCard).toHaveCount(0);

    // 잔금일 없이 동·호만 입력한 경우: 할 일 진행률로 대체 표시
    await page.goto('/tools/move-in-planner');
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.getByLabel('동·호 (선택)').fill('101동 1001호');
    await expect
      .poll(() =>
        page.evaluate(
          key => window.localStorage.getItem(key) ?? '',
          PLANNER_STORAGE_KEY
        )
      )
      .toContain('101동 1001호');

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(resumeCard).toBeVisible();
    await expect(resumeCard).toContainText('내 플래너');
    await expect(resumeCard).toContainText(/할 일 \d+\/\d+/);
    await expect(resumeCard).not.toContainText('필요한 현금');
    await expect(resumeCard).not.toContainText(
      '이 브라우저에 기록한 잔금과 할 일을 바로 이어서 정리합니다.'
    );

    const mobileMetricsNoDate = await page.evaluate(() => {
      const card = document.querySelector(
        '[data-testid="planner-resume-card"]'
      );
      const h1 = document.querySelector('h1');
      if (!card || !h1) return null;
      const cardRect = card.getBoundingClientRect();
      const h1Rect = h1.getBoundingClientRect();
      return {
        height: cardRect.height,
        gapToNext: h1Rect.top - cardRect.bottom,
      };
    });
    expect(mobileMetricsNoDate).not.toBeNull();
    expect(mobileMetricsNoDate!.height).toBeLessThanOrEqual(64);
    expect(mobileMetricsNoDate!.gapToNext).toBeGreaterThanOrEqual(10);
    expect(mobileMetricsNoDate!.gapToNext).toBeLessThanOrEqual(20);

    // 잔금일 설정 시 D-day 표기 + 데스크톱 높이 <= 56px 확인
    await page.evaluate(key => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const future = new Date(Date.now() + 12 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      parsed.basics.balanceDate = future;
      window.localStorage.setItem(key, JSON.stringify(parsed));
    }, PLANNER_STORAGE_KEY);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(resumeCard).toBeVisible();
    await expect(resumeCard).toContainText(/잔금 D-/);

    const desktopMetrics = await page.evaluate(() => {
      const card = document.querySelector(
        '[data-testid="planner-resume-card"]'
      );
      const h1 = document.querySelector('h1');
      if (!card || !h1) return null;
      const cardRect = card.getBoundingClientRect();
      const h1Rect = h1.getBoundingClientRect();
      return {
        height: cardRect.height,
        gapToNext: h1Rect.top - cardRect.bottom,
      };
    });
    expect(desktopMetrics).not.toBeNull();
    expect(desktopMetrics!.height).toBeLessThanOrEqual(56);
    expect(desktopMetrics!.gapToNext).toBeGreaterThanOrEqual(10);
    expect(desktopMetrics!.gapToNext).toBeLessThanOrEqual(20);

    await resumeCard.getByRole('link', { name: '이어서 하기' }).click();
    await expect(page).toHaveURL('/tools/move-in-planner');
  });

  test('375x812 첫 화면에서 플래너가 있어도 단지 검색과 매매가 입력이 스크롤 전에 보인다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/tools/move-in-planner');
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.getByLabel('동·호 (선택)').fill('101동 1001호');
    await expect
      .poll(() =>
        page.evaluate(
          key => window.localStorage.getItem(key) ?? '',
          PLANNER_STORAGE_KEY
        )
      )
      .toContain('101동 1001호');
    await page.evaluate(key => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      parsed.basics.balanceDate = new Date(Date.now() + 12 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      window.localStorage.setItem(key, JSON.stringify(parsed));
    }, PLANNER_STORAGE_KEY);

    for (const path of ['/', '/home-buying']) {
      await page.goto(path);
      if (path === '/') {
        await expect(page.getByTestId('planner-resume-card')).toBeVisible();
        await expect(
          page.getByRole('link', { name: '살 수 있는 집값 계산하기' })
        ).toBeInViewport({ ratio: 1 });
      }
      await expect(
        page.getByTestId('home-apartment-map-preview-card')
      ).not.toBeVisible();

      const searchLink = page.getByTestId('home-apartment-map-search-link');
      const priceInput = page.locator('#home-hero-sale-price');
      await expect(searchLink).toBeVisible();
      await expect(priceInput).toBeVisible();

      const foldMetrics = await page.evaluate(() => {
        const searchEl = document.querySelector(
          '[data-testid="home-apartment-map-search-link"]'
        );
        const inputEl = document.querySelector('#home-hero-sale-price');
        const bottomNav = document.querySelector('[data-site-bottom-nav]');
        if (!searchEl || !inputEl || !bottomNav) return null;
        return {
          scrollY: window.scrollY,
          visibleBottom: bottomNav.getBoundingClientRect().top,
          searchBottom: searchEl.getBoundingClientRect().bottom,
          inputBottom: inputEl.getBoundingClientRect().bottom,
        };
      });
      expect(foldMetrics).not.toBeNull();
      expect(foldMetrics!.scrollY).toBe(0);
      // 하단 메뉴에 가린 자리는 보이는 것으로 치지 않는다.
      expect(foldMetrics!.searchBottom).toBeLessThanOrEqual(
        foldMetrics!.visibleBottom
      );
      expect(foldMetrics!.inputBottom).toBeLessThanOrEqual(
        foldMetrics!.visibleBottom
      );
    }
  });

  test('자료 상태(collected·sample·unavailable)에 따라 홈과 매매의 안내와 우선순위가 바뀐다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1) collected 홈은 지도 없이 검색 링크만, 매매는 도식 표시(동의 전) -> 동의 후 지도 전환
    await page.goto('/');
    const apartmentSearch = page.getByTestId('home-apartment-map-search-link');
    await expect(apartmentSearch).toContainText(/단지 [\d,]+곳/);
    await expect(page.getByTestId('home-apartment-map-preview')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: '동의하고 지도 보기' })
    ).toHaveCount(0);

    await page.goto('/home-buying');
    await expect(apartmentSearch).toContainText('아파트 단지 검색');
    await expect(page.getByTestId('home-apartment-map-preview')).toContainText(
      '살고 싶은 지역을 고르고 예산에 맞는 아파트 찾기'
    );
    await expect(
      page.getByTestId('home-apartment-map-preview-card')
    ).toBeVisible();
    await expect(page.getByTestId('home-live-map')).toHaveCount(0);

    await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
    await expect(page.getByTestId('home-live-map')).toBeVisible();

    // 다시 열어도 같은 동의로 도식 대신 실제 지도를 보여준다
    await page.reload();
    await expect(page.getByTestId('home-live-map')).toBeVisible();
    await expect(
      page.getByTestId('home-apartment-map-preview-card')
    ).toHaveCount(0);

    // 2) sample 모드: 예시 구분 표시
    await page.goto('/?dataset=sample');
    await expect(apartmentSearch).toContainText('예시 데이터');
    await page.goto('/home-buying?dataset=sample');
    await expect(page.getByTestId('home-apartment-map-preview')).toContainText(
      '예시 데이터'
    );

    // 3) unavailable 모드: 빈 검색 대신 계산기가 먼저 배치됨
    for (const path of [
      '/?dataset=unavailable',
      '/home-buying?dataset=unavailable',
    ]) {
      await page.goto(path);
      const calcFirst = await page.evaluate(() => {
        const calc = document.querySelector('#home-hero-sale-price');
        const manualEntry = [
          ...document.querySelectorAll(
            'main a[href="/home-buying/apartments"]'
          ),
        ].find(link => link.textContent?.includes('직접 입력하기'));
        if (!calc || !manualEntry) return false;
        return Boolean(
          calc.compareDocumentPosition(manualEntry) &
          Node.DOCUMENT_POSITION_FOLLOWING
        );
      });
      expect(calcFirst).toBe(true);
    }
  });

  test('매매 페이지는 단지 검색·매매가 바로가기·순서·앵커를 제공하고 홈과 동일한 부대비용을 계산한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/home-buying');

    await expect(
      page.getByRole('heading', { name: '계약 전에 확인할 세 가지' })
    ).toHaveCount(0);

    // 모바일 검색 행 옆 매매가 입력 바로가기 → #price 이동 및 입력 초점
    const priceJump = page.getByRole('button', { name: '매매가 입력' });
    await expect(priceJump).toBeVisible();
    await priceJump.click();
    await expect(page.locator('#home-hero-sale-price')).toBeFocused();

    // 기존 앵커 존재 및 순서 (#cash → #repayment → #area)
    const anchorOrderValid = await page.evaluate(() => {
      const cash = document.getElementById('cash');
      const repayment = document.getElementById('repayment');
      const area = document.getElementById('area');
      if (!cash || !repayment || !area) return false;
      return (
        Boolean(
          cash.compareDocumentPosition(repayment) &
          Node.DOCUMENT_POSITION_FOLLOWING
        ) &&
        Boolean(
          repayment.compareDocumentPosition(area) &
          Node.DOCUMENT_POSITION_FOLLOWING
        )
      );
    });
    expect(anchorOrderValid).toBe(true);

    // 홈과 매매에서 같은 입력으로 같은 부대비용 합계를 계산하고 URL에 금액을 남기지 않음
    await selectHeroRegion(page, '서울특별시', '강남구');
    await page.locator('#home-hero-sale-price').fill('500000000');
    const homeBuyingResultText = await page
      .getByTestId('home-hero-result')
      .innerText();
    expect(new URL(page.url()).search).toBe('');

    await page.goto('/');
    await selectHeroRegion(page, '서울특별시', '강남구');
    await page.locator('#home-hero-sale-price').fill('500000000');
    const homeResultText = await page
      .getByTestId('home-hero-result')
      .innerText();
    expect(homeResultText).toBe(homeBuyingResultText);
    expect(new URL(page.url()).search).toBe('');
  });
});
