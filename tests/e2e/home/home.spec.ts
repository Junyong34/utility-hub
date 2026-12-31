import { expect, test, type Page } from '@playwright/test';
import { mockApartmentLiveData } from '../apartments/live-data';

const PLANNER_STORAGE_KEY = 'zento:move-in-planner';
const CALCULATOR_SESSION_KEY = 'zento:calculator-session:v1';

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

const RATE_SUMMARY_NAME = /오늘의 금리 지표|은행 공시 금리/;

test.describe('주거·생활비 홈', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/maps.js?*', route => route.abort());
  });

  test('초기 로드 시 지도 SDK·실거래 API·Three.js를 자동으로 요청하지 않는다', async ({
    page,
  }) => {
    const requestedUrls: string[] = [];
    page.on('request', req => {
      requestedUrls.push(req.url());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /집 살 때 드는 돈/ })
    ).toBeVisible();
    await page.waitForTimeout(300);

    expect(requestedUrls.some(url => url.includes('maps.js'))).toBe(false);
    expect(
      requestedUrls.some(url => url.includes('/api/apartments/section'))
    ).toBe(false);
    expect(
      requestedUrls.some(url => /packing\.worker|TruckScene/i.test(url))
    ).toBe(false);
  });

  test('매매가 부대비용은 초기에 비어 있고, 입력 시 3항목 비중·가정·합계를 표시한다', async ({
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
    await expect(resultBox).toContainText('취득세 등 세금');
    await expect(resultBox).toContainText('5,650,000원');
    await expect(resultBox).toContainText('중개보수');
    await expect(resultBox).toContainText('등기·이사비 등');

    // 세부 항목 펼치기
    await resultBox.getByText('세부 항목과 계산 가정 보기').click();
    await expect(resultBox).toContainText('인지세(매매계약서) 150,000원');

    // 85㎡ 초과 선택 시 세금 증가 확인
    const underText = await resultBox.innerText();
    await page.getByRole('button', { name: '85㎡ 초과' }).click();
    await expect(resultBox).toContainText('85㎡ 초과');
    expect(await resultBox.innerText()).not.toBe(underText);
  });

  test('모바일에서 매매가를 넣으면 화면을 내리지 않아도 합계가 보인다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const salePriceInput = page.locator('#home-hero-sale-price');
    await salePriceInput.scrollIntoViewIfNeeded();
    await salePriceInput.fill('500000000');

    const summary = page.getByTestId('home-hero-summary');
    await expect(summary).toBeInViewport();
    await expect(summary).toContainText('예상 부대비용 합계');
  });

  test('필요한 현금 전체 보기와 대출 한도 보기 이동 시 매매가·확인된 면적이 전달된다', async ({
    page,
  }) => {
    await page.goto('/');

    await selectHeroRegion(page, '서울특별시', '강남구');
    await page.locator('#home-hero-sale-price').fill('700000000');
    await page.getByRole('button', { name: '85㎡ 초과' }).click();

    await page
      .getByTestId('home-hero-result')
      .getByRole('link', { name: '필요한 현금 전체 보기' })
      .click();
    await expect(page).toHaveURL(/\/tools\/home-buying-funds-calculator/);
    await expect(page.locator('#salePrice')).toHaveValue('700,000,000');
    await expect(
      page.getByRole('button', { name: '85㎡ 초과', exact: true })
    ).toHaveAttribute('aria-pressed', 'true');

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

  test('매수 단계 선택 → 매매가 입력 이동 → 계산기 방문 후 복귀해도 고른 단계가 유지된다', async ({
    page,
  }) => {
    await page.goto('/');
    const journey = page.getByRole('region', { name: '아파트 매수 과정' });
    const stages = journey.getByRole('navigation', { name: '매수 단계' });

    await expect(stages.getByRole('button')).toHaveCount(6);
    await expect(stages.getByRole('button', { name: '예산' })).toHaveAttribute(
      'aria-current',
      'step'
    );
    await expect(
      journey.getByRole('heading', { name: '내 예산으로 살 수 있는 집은?' })
    ).toBeVisible();

    await stages.getByRole('button', { name: '대출' }).click();
    await expect(
      journey.getByRole('link', { name: '주담대 한도 계산하기' })
    ).toBeVisible();
    await expect(
      journey.getByRole('link', { name: '은행별 공시 금리' })
    ).toHaveAttribute('href', '/mortgage-rates');

    await journey.getByRole('link', { name: '매수 과정 전체 보기' }).click();
    await expect(page).toHaveURL('/home-buying/guide#loan');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /큰돈은 보통 잔금일에 나가요/,
      })
    ).toBeInViewport();

    // 이사 선택 후 매매가 입력 바로가기 → 해시는 #move 유지, 포커스는 입력칸
    await page.goto('/');
    await stages.getByRole('button', { name: '이사' }).click();
    await page.getByRole('button', { name: '매매가 입력' }).click();
    await expect(page.locator('#home-hero-sale-price')).toBeFocused();
    expect(new URL(page.url()).hash).toBe('#move');

    // 계산기 방문 후 복귀해도 이사 유지
    await journey.getByRole('link', { name: '이삿짐 톤수 계산하기' }).click();
    await expect(page).toHaveURL('/tools/moving-truck-calculator');
    await page.goBack();
    await expect(stages.getByRole('button', { name: '이사' })).toHaveAttribute(
      'aria-current',
      'step'
    );

    // 가이드 단독 진입은 기존 기본값(잔금·등기)
    await page.goto('/home-buying/guide');
    await expect(
      page
        .getByRole('navigation', { name: '매수 단계' })
        .getByRole('button', { name: /^잔금·등기/ })
    ).toHaveAttribute('aria-current', 'step');
  });

  test('아파트 찾기에서 실거래를 온디맨드로 조회하고 비용 구간에 기존 입력을 보호하며 적용한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const liveRequests = await mockApartmentLiveData(page);
    await page.goto('/');

    const finder = page.getByTestId('home-apartment-finder');
    await expect(finder).toBeVisible();
    await expect(
      page.getByTestId('home-apartment-map-preview-card')
    ).toBeVisible();
    expect(liveRequests).toEqual([]);

    // 미리보기 검색으로 마곡엠밸리6단지 선택
    await finder
      .getByRole('searchbox', { name: '미리보기 단지 찾기' })
      .fill('마곡엠밸리6단지');
    await finder.locator('[data-home-complex-id="kapt-A15721006"]').click();
    await expect(
      page.getByTestId('home-apartment-selected-card')
    ).toBeVisible();
    // 단지 선택만으로는 실거래를 조회하지 않는다.
    expect(liveRequests).toEqual([]);

    // 수동 매매가 먼저 입력해 보호 동작 확인
    await page.locator('#home-hero-sale-price').fill('500000000');

    await page.getByRole('button', { name: '실거래 보기' }).click();
    const salesPanel = page.getByTestId('home-apartment-sales-panel');
    await expect(salesPanel).toBeVisible();
    await expect(salesPanel.getByRole('radio').first()).toBeVisible();
    expect(liveRequests.length).toBeGreaterThan(0);

    await page.getByRole('button', { name: '이 가격으로 비용 보기' }).click();
    const conflict = page.getByTestId('home-hero-sale-conflict');
    await expect(conflict).toBeVisible();
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '500,000,000'
    );

    // 기존 입력 유지 선택
    await conflict.getByRole('button', { name: '기존 입력 유지' }).click();
    await expect(conflict).toHaveCount(0);
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '500,000,000'
    );

    // 다시 적용 선택
    await page.getByRole('button', { name: '이 가격으로 비용 보기' }).click();
    await page
      .getByTestId('home-hero-sale-conflict')
      .getByRole('button', { name: '선택한 거래 적용' })
      .click();
    await expect(page.getByTestId('home-hero-sale-source')).toContainText(
      '실거래 적용'
    );

    // 가격 직접 수정 시 출처 변경
    await page.locator('#home-hero-sale-price').fill('650000000');
    await expect(page.getByTestId('home-hero-sale-source')).toContainText(
      '직접 수정한 가격'
    );
  });

  test('대출·금리 구간은 공시 출처, 0% 입력, 상환표 핸드오프 확인 배너를 제공한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const rateRegion = page.getByRole('region', { name: RATE_SUMMARY_NAME });
    await expect(rateRegion).toBeVisible();
    await expect(rateRegion.getByText('예시 데이터')).toHaveCount(0);
    await expect(rateRegion).toContainText(/금융감독원|한국은행/);

    // 빈 상태
    await expect(page.getByTestId('home-loan-empty')).toBeVisible();

    // 0% 무이자 유효 입력 확인
    await page.locator('#home-loan-principal').fill('300000000');
    await page.locator('#home-loan-rate').fill('0');
    await expect(page.getByTestId('home-loan-result')).toBeVisible();
    await expect(page.getByTestId('home-loan-total-interest')).toHaveText(
      '0원'
    );

    // 일반 금리로 변경 후 상환표 이동 -> 확인 배너 확인
    await page.locator('#home-loan-rate').fill('4.0');
    const monthlyDigits = (
      await page.getByTestId('home-loan-monthly').innerText()
    ).replace(/[^\d,]/g, '');
    await page.getByRole('button', { name: '이 조건으로 상환표 보기' }).click();
    await expect(page).toHaveURL('/tools/loan-calculator');

    const banner = page.getByTestId('loan-schedule-handoff-banner');
    await expect(banner).toBeVisible();
    await banner.getByRole('button', { name: '조건 적용' }).click();
    await expect(banner).toHaveCount(0);
    await expect(
      page.getByRole('region', { name: '대출 계산 결과' })
    ).toContainText(monthlyDigits);
  });

  test('입주·이사 구간은 대표 품목 선택 후 추천 결과를 보여주고 저장 거절 시 기존 짐을 지킨다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await expect(page.getByTestId('home-truck-empty')).toBeVisible();
    await page.getByRole('button', { name: '소파 추가' }).click();
    await expect(page.getByTestId('home-truck-result')).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole('button', { name: '이 짐으로 계속하기' }).click();
    await expect(page).toHaveURL('/tools/moving-truck-calculator');

    // 다시 홈으로 돌아와 품목을 더 추가한 뒤 저장 거절(기존 짐 유지)
    await page.goto('/');
    await page.getByRole('button', { name: '냉장고 추가' }).click();
    await expect(page.getByTestId('home-truck-result')).toBeVisible({
      timeout: 10_000,
    });
    const beforeStorage = await page.evaluate(
      key => window.sessionStorage.getItem(key),
      CALCULATOR_SESSION_KEY
    );
    await page.getByRole('button', { name: '이 짐으로 계속하기' }).click();
    const confirm = page.getByTestId('home-truck-overwrite-confirm');
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: '기존 짐 유지' }).click();
    await expect(confirm).toHaveCount(0);

    const afterStorage = await page.evaluate(
      key => window.sessionStorage.getItem(key),
      CALCULATOR_SESSION_KEY
    );
    expect(afterStorage).toBe(beforeStorage);
  });

  test('더 많은 계산기 4종과 읽어볼 가이드 2건, 상단 도구 모아보기가 연결된다', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: '더 많은 계산기' })
    ).toBeVisible();
    await expect(
      page.locator('#home-section-tools a[href^="/tools/"]')
    ).toHaveCount(4);
    await expect(
      page.getByRole('heading', { name: '읽어볼 가이드' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '도구 모아보기' })
    ).toBeVisible();
  });

  test('플래너 요약 행은 저장 시에만 보이고 320px·375px·720x406에서 가로 넘침과 가림이 없다', async ({
    page,
  }) => {
    await clearPlannerStorage(page);
    const resumeCard = page.getByRole('region', {
      name: '내 입주·이사 플래너 이어서 하기',
    });

    await page.goto('/');
    await expect(resumeCard).toHaveCount(0);

    // 320x568 가로 넘침 없음 + 6단계/대표 버튼 가시성
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    const hasOverflow320 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow320).toBe(false);
    await expect(
      page.getByRole('link', { name: '살 수 있는 집값 계산하기' })
    ).toBeInViewport();

    // 720x406 짧은 화면에서 홈 하단 메뉴가 고정되지 않음
    await page.setViewportSize({ width: 720, height: 406 });
    await page.goto('/');
    const bottomNavPosition = await page.evaluate(() => {
      const nav = document.querySelector('[data-site-bottom-nav]');
      return nav ? getComputedStyle(nav).position : null;
    });
    expect(bottomNavPosition).toBe('relative');

    // 플래너 저장 후 375x812 확인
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
    await expect(
      page.getByRole('link', { name: '살 수 있는 집값 계산하기' })
    ).toBeInViewport({ ratio: 1 });
  });

  test('자료 상태(collected·sample·unavailable)에 따라 홈과 매매의 안내와 우선순위가 바뀐다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1) sample 모드: 예시 데이터 표시 및 비용 적용 차단
    await page.goto('/?dataset=sample');
    await expect(page.getByTestId('home-apartment-finder')).toContainText(
      '예시 데이터'
    );

    // 2) unavailable 모드: 매매가 계산기가 아파트 안내보다 먼저 나옴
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

    // 3) /home-buying 기존 동의 전 도식 → 동의 후 지도 계약 유지
    await page.goto('/home-buying');
    await expect(
      page.getByTestId('home-apartment-map-preview-card')
    ).toBeVisible();
    await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
    await expect(page.getByTestId('home-live-map')).toBeVisible();
  });

  test('매매 페이지는 단지 검색·매매가 바로가기·순서·앵커를 제공하고 홈과 동일한 부대비용을 계산한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/home-buying');

    const priceJump = page.getByRole('button', { name: '매매가 입력' });
    await expect(priceJump).toBeVisible();
    await priceJump.click();
    await expect(page.locator('#home-hero-sale-price')).toBeFocused();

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

    await selectHeroRegion(page, '서울특별시', '강남구');
    await page.locator('#home-hero-sale-price').fill('500000000');
    const homeBuyingTotal = await page
      .getByTestId('home-hero-result')
      .getByText('예상 부대비용 합계', { exact: true })
      .locator('..')
      .locator('dd')
      .innerText();

    await page.goto('/');
    await selectHeroRegion(page, '서울특별시', '강남구');
    await page.locator('#home-hero-sale-price').fill('500000000');
    await expect(page.getByTestId('home-hero-result')).toContainText(
      homeBuyingTotal
    );
    expect(new URL(page.url()).search).toBe('');
  });

  test('홈 매수 단계는 자동으로 순서대로 전환되고 중지·이전·다음 버튼으로 제어할 수 있다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const journey = page.getByRole('region', { name: '아파트 매수 과정' });
    const stages = journey.getByRole('navigation', { name: '매수 단계' });
    const controls = journey.getByRole('group', { name: '매수 단계 전환' });

    await expect(stages.getByRole('button', { name: '예산' })).toHaveAttribute(
      'aria-current',
      'step'
    );
    await expect(
      controls.getByRole('button', { name: '자동 전환 중지' })
    ).toBeVisible();

    // 호버 일시정지가 걸리지 않게 히어로 바깥으로 마우스를 옮긴다.
    await page.mouse.move(0, 0);
    await expect(stages.getByRole('button', { name: '대출' })).toHaveAttribute(
      'aria-current',
      'step',
      { timeout: 7500 }
    );
    expect(new URL(page.url()).hash).toBe('');

    await controls.getByRole('button', { name: '자동 전환 중지' }).click();
    await expect(
      controls.getByRole('button', { name: '자동 전환 재생' })
    ).toBeVisible();

    await page.mouse.move(0, 0);
    await page.waitForTimeout(5500);
    await expect(stages.getByRole('button', { name: '대출' })).toHaveAttribute(
      'aria-current',
      'step'
    );

    await controls.getByRole('button', { name: '다음 단계' }).click();
    await expect(stages.getByRole('button', { name: '계약' })).toHaveAttribute(
      'aria-current',
      'step'
    );
    expect(new URL(page.url()).hash).toBe('#contract');

    await controls.getByRole('button', { name: '이전 단계' }).click();
    await expect(stages.getByRole('button', { name: '대출' })).toHaveAttribute(
      'aria-current',
      'step'
    );
    expect(new URL(page.url()).hash).toBe('#loan');
  });

  test('움직임 줄이기 설정에서는 홈 매수 단계가 자동 전환되지 않는다', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const journey = page.getByRole('region', { name: '아파트 매수 과정' });
    const controls = journey.getByRole('group', { name: '매수 단계 전환' });

    await expect(
      controls.getByRole('button', { name: '자동 전환 재생' })
    ).toBeVisible();
    await expect(
      controls.getByRole('button', { name: '자동 전환 중지' })
    ).toHaveCount(0);
  });
});
