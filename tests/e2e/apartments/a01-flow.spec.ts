import { expect, test, type Page } from '@playwright/test';
import { openMoreInputs, openReportSection } from './report-sections';

function attachDocumentScopedExternalRequestGuard(page: Page) {
  const exploreExternal: string[] = [];
  const reportExternal: string[] = [];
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

    let docPath = '';
    try {
      docPath = new URL(request.frame()?.url() || page.url()).pathname;
    } catch {
      docPath = '';
    }

    if (docPath.startsWith('/home-buying/apartments/report')) {
      reportExternal.push(url);
    } else if (docPath.startsWith('/home-buying/apartments')) {
      exploreExternal.push(url);
    }
  });
  return { exploreExternal, reportExternal };
}

test.describe('A01 아파트 지도 검색 및 개인 맞춤 매수 자금 리포트', () => {
  test('PC(1280x800): 검색·동명단지·예외상태·간편계산·개인리포트·보수적비교·2027정책보류·뒤로가기 복원', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const { exploreExternal, reportExternal } =
      attachDocumentScopedExternalRequestGuard(page);

    await page.goto('/home-buying/apartments?dataset=sample');
    await expect(
      page.getByRole('heading', { name: '아파트 찾아 자금 계산하기' })
    ).toBeVisible();
    await expect(page.getByText('가상 예시 데이터').first()).toBeVisible();

    // 좌표 누락 단지(송도 자이 리버뷰)는 목록에는 보이지만 지도 핀은 생략됨
    await expect(
      page.locator('[data-complex-id="apt-songdo-riverview"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-map-marker="apt-songdo-riverview"]')
    ).toHaveCount(0);

    // 1. 공백 무시 검색 + 동명 단지 3곳 구분
    const searchInput = page.getByRole('searchbox');
    await searchInput.fill('센트럴 파크');
    await expect(page.getByText('검색 결과 3곳')).toBeVisible();
    await expect(page.getByText('송도동 컨벤시아대로 160')).toBeVisible();
    await expect(page.getByText('송도동 아트센터대로 131')).toBeVisible();
    await expect(page.getByText('옥련동 청능대로 44')).toBeVisible();

    // 2. 검색 결과 없음 → 직접 입력 전환 가능
    await searchInput.fill('존재하지않는아파트xyz');
    await expect(page.getByText('일치하는 단지를 찾지 못했어요')).toBeVisible();
    await expect(
      page
        .getByTestId('explore-list-scroll')
        .getByRole('button', { name: '지역·면적·가격 직접 입력하기' })
    ).toBeVisible();

    // 3. 신축 거래 없음(0원 미표시), 관리비 누락, 해제 거래 제외 확인
    await searchInput.fill('신축');
    await page.locator('[data-complex-id="apt-songdo-newbuild"]').click();
    await expect(
      page.getByText('최근 12개월 신고 거래가 없습니다.')
    ).toBeVisible();

    await searchInput.fill('힐스테이트');
    await page.locator('[data-complex-id="apt-yeonsu-hillstate"]').click();
    await expect(page.getByText(/관리비 자료 없음/)).toBeVisible();

    await searchInput.fill('청라');
    await page.locator('[data-complex-id="apt-cheongna-lake"]').click();
    await expect(page.getByText('해제 계약 1건 제외')).toBeVisible();

    // 4. 송도 센트럴파크 1차 선택 → 실거래 선택 → 가격 수정 보호 → 사전 안내 → 내 자금으로 분석하기
    await searchInput.fill('센트럴 파크');
    await page.locator('[data-complex-id="apt-songdo-central-1"]').click();
    await expect(
      page.getByText('최근 실거래가 (2026-11-28, 전용 84㎡)')
    ).toBeVisible();
    await expect(
      page.getByText(/전용 84㎡ \(약 25\.4평\)/).first()
    ).toBeVisible();

    const priceInput = page.locator('#explore-purchase-price');
    await priceInput.fill('610000000');
    await expect(page.getByText(/직접 수정함/).first()).toBeVisible();
    const confirmBarBtn = page.getByRole('button', {
      name: '필요 현금 확인하기',
    });
    if (await confirmBarBtn.isVisible()) {
      await confirmBarBtn.click();
    }
    await expect(page.getByLabel('계산 전 확인 안내')).toBeVisible();
    await expect(page.getByText('입력 조건 기준 실시간 계산')).toBeVisible();

    // URL에는 검색어·단지ID·금액이 노출되지 않는다 (?dataset=sample 외 파라미터 없음)
    expect([...new URL(page.url()).searchParams.keys()]).toEqual(['dataset']);

    await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
    await page.waitForURL('**/home-buying/apartments/report');
    expect(new URL(page.url()).search).toBe('');

    // 5. 개인 리포트 화면: 이어받은 값 확인 + 가상 6억 사례 대조
    await expect(page.getByText('탐색 조건 이어받음')).toBeVisible();
    await page.getByRole('button', { name: /가상 사례로 체험하기/ }).click();

    await expect(page.getByTestId('summary-cash-gap')).toContainText(
      '-544만 8,840원'
    );
    await expect(page.getByTestId('summary-monthly-surplus')).toContainText(
      '+29만 339원'
    );
    await expect(page.getByTestId('summary-mortgage-limit')).toContainText(
      '4억 2,000만원'
    );

    // 보수적 비교 + 위기 조건 토글
    await openReportSection(page, '기본 조건 vs 보수적 비교');
    await expect(page.getByText('보수적 비교', { exact: true })).toBeVisible();
    await page
      .getByRole('button', { name: '위기 조건(+2%p) 함께 보기' })
      .click();
    await expect(page.getByText('위기 조건', { exact: true })).toBeVisible();

    // 6. 2027-01-01 신청일 입력 시 한도·충족 판정 보류 + 월 상환액 유지
    await page.getByRole('tab', { name: '1. 집·계약' }).click();
    await openMoreInputs(page);
    await page.locator('#report-application-date').fill('2027-01-01');
    await expect(page.getByTestId('summary-mortgage-limit-held')).toBeVisible();
    await openReportSection(page, '대출 한도 판단');
    await expect(page.getByTestId('policy-hold-box')).toBeVisible();
    await openReportSection(page, '희망 대출 상환 요약');

    // 7. 결과에서 입력 수정 후 재계산
    await page.getByRole('button', { name: '대출 조건 수정하기' }).click();
    await page.locator('#report-loan-rate').fill('3.5');
    await expect(page.getByText('희망 대출 상환 요약 (3.5%)')).toBeVisible();

    // 8. 뒤로 가기 시 검색어·선택 단지·URL 비노출 복원
    await page.goBack();
    await page.waitForURL(/\/home-buying\/apartments/);
    expect([...new URL(page.url()).searchParams.keys()]).toEqual(['dataset']);
    await expect(page.getByRole('searchbox')).toHaveValue('센트럴 파크');
    await expect(
      page.locator('[data-complex-id="apt-songdo-central-1"]')
    ).toHaveAttribute('aria-pressed', 'true');

    // 스크립트 격리 및 탐색·리포트 외부 요청 각각 0건 검증
    expect(exploreExternal).toEqual([]);
    expect(reportExternal).toEqual([]);
  });

  test('Mobile(390x844): 지도·목록·상세 전환, 뒤로가기 포커스 복원 및 스크립트 격리 확인', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { exploreExternal, reportExternal } =
      attachDocumentScopedExternalRequestGuard(page);

    // 홈(/)에서 진입하는 경우에도 스크립트 잔존이 없는지 확인
    await page.goto('/');
    await page.goto('/home-buying/apartments?dataset=sample');

    await expect(page.locator('script[src*="googlesyndication"]')).toHaveCount(
      0
    );

    // 모바일 지도/목록 전환 (tablist가 아닌 버튼 그룹)
    await expect(page.getByRole('tablist')).toHaveCount(0);
    await page.getByRole('button', { name: '지도 보기' }).click();
    await expect(
      page.locator('[data-map-marker="apt-songdo-central-1"]')
    ).toBeVisible();

    await page.getByRole('button', { name: /목록 \(/ }).click();
    const firstCard = page.locator('[data-complex-id="apt-songdo-central-1"]');
    await firstCard.click();

    // 모바일 상세 화면 + 뒤로 가기 복원
    await expect(
      page.getByRole('button', { name: '검색 목록으로' })
    ).toBeVisible();
    await page.goBack();
    await expect(firstCard).toBeVisible();

    // 개인 리포트 직접 진입 시 AdSense/GA/지도 SDK 없음 확인
    await page.goto('/home-buying/apartments/report');
    await expect(page.locator('script[src*="googlesyndication"]')).toHaveCount(
      0
    );
    await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(
      0
    );
    await expect(page.locator('script[src*="map.naver.com"]')).toHaveCount(0);
    const hasGtag = await page.evaluate(
      () => typeof (window as Window & { gtag?: unknown }).gtag !== 'undefined'
    );
    expect(hasGtag).toBe(false);

    expect(exploreExternal).toEqual([]);
    expect(reportExternal).toEqual([]);
  });
});
