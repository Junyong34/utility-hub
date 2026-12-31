import { expect, test, type Page } from '@playwright/test';
import {
  mockApartmentLiveData,
  openSection,
  readDistrictCounts,
} from './live-data';
import { openMoreInputs } from './report-sections';

function attachZeroExternalRequestGuard(page: Page): string[] {
  const externalRequests: string[] = [];
  page.on('request', request => {
    const url = request.url();
    if (
      !url.startsWith('http://127.0.0.1:') &&
      !url.startsWith('http://localhost:') &&
      !url.startsWith('data:') &&
      !url.startsWith('blob:')
    ) {
      externalRequests.push(url);
    }
  });
  return externalRequests;
}

test.describe('A02 마곡나루역 주변 실데이터 탐색 및 매매 화면 지도 장애 시 검색', () => {
  test('매매 화면 지도 장애 시 검색 클릭 → 마곡권 검색·단지 선택 → 리포트 → 뒤로가기 복원', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/maps.js?*', route => route.abort());
    const liveRequests = await mockApartmentLiveData(page);
    const { total } = await readDistrictCounts('11500');

    await page.goto('/home-buying');

    const previewSection = page.getByTestId('home-apartment-map-preview');
    await expect(previewSection).toBeVisible();
    await expect(previewSection).toContainText(
      '살고 싶은 지역을 고르고 예산에 맞는 아파트 찾기'
    );
    await expect(previewSection).toContainText(
      /서울·경기 57개 시·군·구\s*단지 7,384곳/
    );
    await expect(
      page.getByTestId('home-apartment-map-preview-card')
    ).toBeVisible();
    await expect(page.getByTestId('home-live-map')).toHaveCount(0);

    await page.getByTestId('home-apartment-map-search-link').click();
    await page.waitForURL('**/home-buying/apartments');

    const externalExploreRequests = attachZeroExternalRequestGuard(page);

    await expect(
      page.getByRole('button', { name: '지역 선택 서울 강서구' })
    ).toBeVisible();
    await expect(page.getByText(`검색 결과 ${total}곳`)).toBeVisible();

    const searchInput = page.getByRole('searchbox');

    // 법정동 초성·한글 검색 확인 (ㅂㅎㄷ → 방화동 39 + 공항동 방화대로 1 + 마곡동 방화대로 1 = 41곳, 방화동 → 39곳)
    await searchInput.fill('ㅂㅎㄷ');
    await expect(page.getByText('검색 결과 41곳')).toBeVisible();

    await searchInput.fill('방화동');
    await expect(page.getByText('검색 결과 39곳')).toBeVisible();

    // 초성 검색 확인 (ㅁㄱㅇㅂㄹ / ㅁㄱ ㅇㅂㄹ → 마곡엠밸리 15곳)
    await searchInput.fill('ㅁㄱㅇㅂㄹ');
    await expect(page.getByText('검색 결과 15곳')).toBeVisible();
    await expect(
      page
        .locator('[data-complex-id]')
        .filter({ hasText: '마곡엠밸리' })
        .first()
    ).toBeVisible();

    await searchInput.fill('ㅁㄱ ㅇㅂㄹ');
    await expect(page.getByText('검색 결과 15곳')).toBeVisible();

    // 띄어쓰기 무시 단지명 검색 확인 (마곡엠밸리)
    await searchInput.fill('마곡 엠밸리');

    // 1) 거래 없는 단지(마곡엠밸리10단지 아파트) 선택 시 0원이 아닌 수동 입력 전환 확인
    const emptyComplexCard = page.locator('[data-complex-id="kapt-A10027452"]');
    await expect(emptyComplexCard).toBeVisible();
    await emptyComplexCard.click();
    // 단지를 고르는 것만으로는 공공데이터를 조회하지 않는다.
    await expect(page.getByTestId('detail-sales-deferred')).toBeVisible();
    expect(liveRequests).toEqual([]);
    await openSection(page, '실거래가');
    await expect(
      page.getByText('최근 12개월 신고 거래가 없습니다.').last()
    ).toBeVisible();
    await expect(page.getByText(/거래 공백은 0원이 아닙니다/)).toBeVisible();
    const priceInput = page.locator('#explore-purchase-price');
    await expect(priceInput).toHaveValue('');
    await expect(
      page.getByRole('button', { name: '전용면적 입력하기' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '내 자금으로 분석하기' })
    ).toHaveCount(0);

    // 2) 실거래·해제 제외 건수가 있는 마곡엠밸리6단지(kapt-A15721006) 선택 확인
    const salesComplexCard = page.locator('[data-complex-id="kapt-A15721006"]');
    await expect(salesComplexCard).toBeVisible();
    const selectedComplexId = 'kapt-A15721006';
    await salesComplexCard.click();
    await openSection(page, '실거래가');

    // 상세 정보(준공·세대수·난방·주차·해제 제외·관리비 참고·주변시설) 확인
    await expect(page.getByText('준공', { exact: true })).toBeVisible();
    await expect(page.getByText('세대수', { exact: true })).toBeVisible();
    await expect(page.getByText(/해제 계약 \d+건 제외/)).toBeVisible();
    await expect(page.getByText('관리비 참고', { exact: true })).toBeVisible();
    await expect(
      page.getByText('주변 교통·생활시설', { exact: true })
    ).toBeVisible();

    // 전용면적 선택 버튼 그룹 및 최근 실거래가 자동 반영 확인
    const areaGroup = page.getByRole('group', { name: '전용면적 선택' });
    await expect(areaGroup).toBeVisible();
    const areaButtons = areaGroup.getByRole('button');
    expect(await areaButtons.count()).toBeGreaterThanOrEqual(2);
    await expect(page.getByText(/최근 실거래가/).first()).toBeVisible();
    const initialAutoPrice = await priceInput.inputValue();
    expect(initialAutoPrice).not.toBe('');
    expect(initialAutoPrice).not.toBe('0');

    // 3) 가격 수정 보호: 수정 후 같은 단지 재클릭·다른 전용면적 전환에도 수정값 유지
    await priceInput.fill('950000000');
    await expect(page.getByText(/직접 수정함/).first()).toBeVisible();
    await expect(priceInput).toHaveValue('950,000,000');

    await salesComplexCard.click();
    await expect(priceInput).toHaveValue('950,000,000');

    await areaButtons.nth(1).click();
    await expect(priceInput).toHaveValue('950,000,000');

    // 4) 다른 거래 버튼 클릭 시에만 해당 실거래가로 갱신되고 수정 보호 해제
    const applySaleButton = page
      .getByRole('button', { name: '이 가격으로 계산' })
      .first();
    if ((await applySaleButton.count()) > 0) {
      await applySaleButton.click();
      await expect(page.getByText(/선택한 실거래/).first()).toBeVisible();
      const appliedPrice = await priceInput.inputValue();
      expect(appliedPrice).not.toBe('950,000,000');
      expect(appliedPrice).not.toBe('');
    }

    // 다시 가격 수정 상태로 리포트 전달 검증
    await priceInput.fill('950000000');
    await expect(page.getByText(/직접 수정함/).first()).toBeVisible();

    const confirmBarBtn = page.getByRole('button', {
      name: '필요 현금 확인하기',
    });
    if (await confirmBarBtn.isVisible()) {
      await confirmBarBtn.click();
    }

    // URL에는 검색어·단지ID·금액이 노출되지 않음
    expect(new URL(page.url()).search).toBe('');

    await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
    await page.waitForURL('**/home-buying/apartments/report');
    expect(new URL(page.url()).search).toBe('');

    await expect(page.getByText('탐색 조건 이어받음')).toBeVisible();
    const stepProgress = page.getByTestId('financial-step-progress');
    await expect(stepProgress).toBeVisible();
    await expect(stepProgress).toContainText('STEP 2 / 5');

    // 숫자 입력(WonInput) 연속 타이핑 시 포커스 이탈 없이 콤마 포맷팅 유지 확인
    const heldCashInput = page.locator('#report-held-cash');
    await heldCashInput.click();
    await heldCashInput.pressSequentially('230000000');
    await expect(heldCashInput).toBeFocused();
    await expect(heldCashInput).toHaveValue('230,000,000');

    // 5단계 프로세스 스테퍼로 생활·입주 이동 및 고지서 중복 합산 방지 안내 확인
    await page.getByRole('tab', { name: '5. 생활·입주' }).click();
    await expect(stepProgress).toContainText('STEP 5 / 5');
    await openMoreInputs(page);
    await expect(
      page.getByText(
        /고지서 총액을 입력하면 공용관리비·개별사용료·장기수선충당금을 다시 합산하지 않습니다/
      )
    ).toBeVisible();

    await expect(page.locator('script[src*="googlesyndication"]')).toHaveCount(
      0
    );
    await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(
      0
    );

    // 뒤로 가기 시 검색어·선택 단지 복원
    await page.goBack();
    await page.waitForURL('**/home-buying/apartments');
    await expect(page.getByRole('searchbox')).toHaveValue('마곡 엠밸리');
    await expect(
      page.locator(`[data-complex-id="${selectedComplexId}"]`)
    ).toHaveAttribute('aria-pressed', 'true');

    expect(externalExploreRequests).toEqual([]);
  });
});
