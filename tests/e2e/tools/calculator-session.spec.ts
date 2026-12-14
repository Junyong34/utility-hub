import { expect, test } from '@playwright/test';

const PLANNER_STORAGE_KEY = 'zento:move-in-planner';

test.describe('계산기 간 입력값 공유와 전체 초기화 (홈·필요자금·취득세)', () => {
  test('홈 → 필요자금 → 취득세 → 필요자금 흐름에서 자동 입력, 기존값 보호, 제안 적용이 동작한다', async ({
    page,
  }) => {
    // 1. 홈 간편 계산에서 6억 원 입력 및 서울 강남구 선택
    await page.goto('/');
    await page.locator('#home-hero-sale-price').fill('600000000');
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '600,000,000'
    );
    await page.locator('#home-hero-region-sido').click();
    await page.getByRole('option', { name: '서울특별시', exact: true }).click();
    await page.locator('#home-hero-region-district').click();
    await page.getByRole('option', { name: '강남구', exact: true }).click();

    // 2. 일반 이동으로 주택 구입 비용 계산기 진입 -> 6억 자동 입력 및 출처 표시
    await page.goto('/tools/home-buying-funds-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );
    await expect(
      page.getByTestId('auto-fill-provenance').first()
    ).toContainText('홈 간편 계산');

    // 3. 취득세 계산기 진입 -> 6억 자동 입력, 주소창에 salePrice 미노출
    await page.goto('/tools/acquisition-tax-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );
    await expect(page).toHaveURL(url => !url.searchParams.has('salePrice'));

    // 4. 취득세 계산기에서 7억 원으로 수정
    await page.getByLabel('매매가', { exact: true }).fill('700000000');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '700,000,000'
    );
    await expect(page).toHaveURL(url => !url.searchParams.has('salePrice'));

    // 5. 필요자금 계산기로 복귀 -> 기존 6억 보호 + 7억 제안 표시 -> 적용 시 7억 반영
    await page.goto('/tools/home-buying-funds-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );
    const suggestionBanner = page.getByTestId('shared-suggestion-banner');
    await expect(suggestionBanner).toBeVisible();
    await expect(suggestionBanner).toContainText('취득세 계산기');
    await expect(suggestionBanner).toContainText('7억원');

    await suggestionBanner.getByRole('button', { name: '적용' }).click();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '700,000,000'
    );
    await expect(suggestionBanner).toHaveCount(0);
  });

  test('취득세 기본값 6억 원은 사용자 수정 없이 다른 계산기로 전파되지 않고, 필요자금 분양 모드도 매매가로 전파되지 않는다', async ({
    page,
  }) => {
    // 취득세만 방문하고 편집하지 않음
    await page.goto('/tools/acquisition-tax-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );

    // 필요자금 이동 시 기본 0원 유지
    await page.goto('/tools/home-buying-funds-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue('0');

    // 분양 모드에서 8억 입력해도 취득세로 전파되지 않음
    await page.getByRole('button', { name: '분양 아파트' }).click();
    await page
      .getByLabel('주택가격 (분양가)', { exact: true })
      .fill('800000000');
    await expect(
      page.getByLabel('주택가격 (분양가)', { exact: true })
    ).toHaveValue('800,000,000');

    await page.goto('/tools/acquisition-tax-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );
    await expect(page.getByTestId('auto-fill-provenance')).toHaveCount(0);
  });

  test('공유 링크 미리보기에서 내 조건으로 돌아가기와 내 계산에 적용을 구분한다', async ({
    page,
  }) => {
    await page.goto('/tools/acquisition-tax-calculator');
    await page.getByLabel('매매가', { exact: true }).fill('650000000');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '650,000,000'
    );

    // 다른 조건(9억) 공유 링크 열기
    await page.goto(
      '/tools/acquisition-tax-calculator?salePrice=900000000&share=1'
    );
    await expect(page.getByTestId('share-preview-banner')).toBeVisible();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '900,000,000'
    );

    // 내 조건으로 돌아가기 -> 기존 6.5억 복원
    await page.getByRole('button', { name: '내 조건으로 돌아가기' }).click();
    await expect(page.getByTestId('share-preview-banner')).toHaveCount(0);
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '650,000,000'
    );

    // 다시 공유 링크 열어서 '내 계산에 적용' 선택
    await page.goto(
      '/tools/acquisition-tax-calculator?salePrice=900000000&share=1'
    );
    await page.getByRole('button', { name: '내 계산에 적용' }).click();
    await expect(page.getByTestId('share-preview-banner')).toHaveCount(0);
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '900,000,000'
    );

    // 새로고침해도 적용된 9억 유지
    await page.reload();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '900,000,000'
    );
  });

  test('개별 초기화와 전체 초기화(취소·확인·플래너 보존·뒤로 가기 차단)가 동작한다', async ({
    page,
  }) => {
    // 플래너 localStorage에 사용자 일정 저장
    await page.goto('/');
    await page.evaluate(key => {
      window.localStorage.setItem(
        key,
        JSON.stringify({ unitLabel: '101동 1001호', costs: [] })
      );
    }, PLANNER_STORAGE_KEY);

    // 홈에서 5억 입력
    await page.locator('#home-hero-sale-price').fill('500000000');
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '500,000,000'
    );

    // 필요자금 방문(5억 자동 입력) 후 개별 초기화 테스트
    await page.goto('/tools/home-buying-funds-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '500,000,000'
    );

    await page.getByRole('button', { name: '초기화 메뉴' }).click();
    await page.getByRole('menuitem', { name: '이 계산기만 초기화' }).click();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue('0');

    // 새로고침해도 이전 5억이 자동 복원되지 않고 불러오기 제안만 허용
    await page.reload();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue('0');
    await expect(page.getByTestId('shared-suggestion-banner')).toContainText(
      '불러오기'
    );

    // 홈의 5억은 그대로 유지됨
    await page.goto('/');
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '500,000,000'
    );

    // 전체 초기화 -> 취소 시 값 유지
    await page.getByRole('button', { name: '초기화 메뉴' }).click();
    await page.getByRole('menuitem', { name: '모든 계산기 초기화' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText(
      '입주·이사 플래너에 저장한 일정과 비용은 그대로 남아요.'
    );
    await expect(dialog.getByRole('button', { name: '취소' })).toBeFocused();
    await dialog.getByRole('button', { name: '취소' }).click();
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '500,000,000'
    );

    // 취득세에서 7억 원으로 변경 후 전체 초기화 확인
    await page.goto('/tools/acquisition-tax-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '500,000,000'
    );
    await page.getByLabel('매매가', { exact: true }).fill('700000000');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '700,000,000'
    );

    await page.getByRole('button', { name: '초기화 메뉴' }).click();
    await page.getByRole('menuitem', { name: '모든 계산기 초기화' }).click();
    await page.getByRole('button', { name: '모두 지우기' }).click();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );

    // 뒤로 가기로 홈에 돌아가도 이전 5억이 복원되지 않는다.
    await page.goBack();
    await expect(page.locator('#home-hero-sale-price')).toHaveValue('');

    // 플래너 localStorage는 그대로 보존된다.
    const plannerStored = await page.evaluate(
      key => window.localStorage.getItem(key),
      PLANNER_STORAGE_KEY
    );
    expect(plannerStored).toContain('101동 1001호');
  });
});

test.describe('모바일 375px 초기화 메뉴 오버플로 점검', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('375px 모바일에서 초기화 메뉴가 가로 오버플로 없이 열린다', async ({
    page,
  }) => {
    await page.goto('/tools/home-buying-funds-calculator');
    await page.getByRole('button', { name: '초기화 메뉴' }).click();
    await expect(
      page.getByRole('menuitem', { name: '이 계산기만 초기화' })
    ).toBeVisible();
    await expect(
      page.getByRole('menuitem', { name: '모든 계산기 초기화' })
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});

test.describe('Phase 3 확장 흐름 (중개보수·평수·임대수익률)', () => {
  test('중개보수는 매매가를 자동 입력받고, 기본 5억 미전파와 전세 전환 시 매매가 미재사용을 지킨다', async ({
    page,
  }) => {
    // 기본 5억 상태에서는 다른 계산기로 전파되지 않음
    await page.goto('/tools/brokerage-fee-calculator');
    await expect(
      page.getByRole('textbox', { name: '매매가', exact: true })
    ).toHaveValue('500,000,000');

    await page.goto('/tools/home-buying-funds-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue('0');

    // 필요자금에서 6억 입력 후 중개보수 이동 -> 6억 자동 입력
    await page.getByLabel('매매가', { exact: true }).fill('600000000');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );

    await page.goto('/tools/brokerage-fee-calculator');
    await expect(
      page.getByRole('textbox', { name: '매매가', exact: true })
    ).toHaveValue('600,000,000');
    await expect(page.getByTestId('auto-fill-provenance')).toContainText(
      '주택 구입 비용 계산기'
    );

    // 전세로 전환 시 매매가 6억을 재사용하지 않는다.
    await page.getByRole('radio', { name: '전세', exact: true }).click();
    await expect(
      page.getByRole('textbox', { name: '전세 보증금', exact: true })
    ).toHaveValue('');
  });

  test('평수 계산기는 일반 진입 시 매매가를 제안으로 표시하고 평당가 역산 총액을 전파하지 않는다', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('#home-hero-sale-price').fill('600000000');
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '600,000,000'
    );

    await page.goto('/tools/pyeong-calculator');
    const suggestion = page.getByTestId('shared-suggestion-banner');
    await expect(suggestion).toBeVisible();
    await expect(suggestion).toContainText('매매가 6억원');
    await suggestion.getByRole('button', { name: '불러오기' }).click();

    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );

    // 평단가 -> 매매가 역산으로 바꿔도 다른 계산기 공통값(6억)을 덮지 않는다.
    await page.getByRole('radio', { name: '평단가 → 매매가' }).click();
    await page.getByLabel('평당 가격', { exact: true }).fill('40000000');

    await page.goto('/tools/acquisition-tax-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );
  });

  test('임대수익률은 일반 진입 시 매매가 불러오기를 제안하고 세입자 조건을 전파하지 않는다', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('#home-hero-sale-price').fill('600000000');
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '600,000,000'
    );

    await page.goto('/tools/rental-yield-calculator');
    await expect(page.getByLabel('매매가 (원)', { exact: true })).toHaveValue(
      ''
    );

    const suggestion = page.getByTestId('shared-suggestion-banner');
    await expect(suggestion).toBeVisible();
    await expect(suggestion).toContainText('매매가 6억원');
    await suggestion.getByRole('button', { name: '불러오기' }).click();

    await expect(page.getByLabel('매매가 (원)', { exact: true })).toHaveValue(
      '600,000,000'
    );

    await page
      .getByLabel('세입자 보증금 (원)', { exact: true })
      .fill('50000000');
    await page.getByLabel('월세 (원)', { exact: true }).fill('2000000');

    // 세입자 월세·보증금은 중개보수 월세 모드로 전파되지 않는다.
    await page.goto('/tools/brokerage-fee-calculator');
    await page.getByRole('radio', { name: '월세', exact: true }).click();
    await expect(
      page.getByRole('textbox', { name: '보증금', exact: true })
    ).toHaveValue('50,000,000');
    await expect(
      page.getByRole('textbox', { name: '월세', exact: true })
    ).toHaveValue('500,000');
    await expect(page.getByTestId('auto-fill-provenance')).toHaveCount(0);
  });
});

test.describe('Phase 4 대출 흐름 (DSR·주담대 한도·대출 계산기)', () => {
  test('DSR 신규 주담대 조건은 주담대 한도로 자동 연결되고, 연소득은 직접 방문 시 제안되며, 사용자 담보 시가는 매매가로 덮이지 않는다', async ({
    page,
  }) => {
    await page.goto('/tools/dsr-calculator');

    await page.getByPlaceholder('연소득을 입력하세요').fill('80000000');
    await expect(page.getByPlaceholder('연소득을 입력하세요')).toHaveValue(
      '80,000,000'
    );

    await page.getByLabel('실제 금리', { exact: true }).fill('3.9');
    await expect(page.getByLabel('실제 금리', { exact: true })).toHaveValue(
      '3.9'
    );

    await page.getByLabel('남은 만기', { exact: true }).fill('359');
    await expect(page.getByLabel('남은 만기', { exact: true })).toHaveValue(
      '359'
    );

    // 주담대 한도 계산기 직접 방문 -> 금리/만기 자동 적용, 연소득 제안
    await page.goto('/tools/mortgage-limit-calculator');
    await expect(page.locator('#mortgage-new-rate')).toHaveValue('3.9');
    await expect(page.locator('#mortgage-term-months')).toHaveValue('359');

    const suggestion = page.getByTestId('shared-suggestion-banner');
    await expect(suggestion).toBeVisible();
    await expect(suggestion).toContainText('연소득 8,000만원');
    await suggestion.getByRole('button', { name: '연소득 적용' }).click();
    await expect(
      page.getByLabel('연소득 (세전 · 부부 합산 시 합산액)', { exact: true })
    ).toHaveValue('80,000,000');

    // 사용자가 담보 시가를 직접 수정한 후 매매가를 바꿔도 담보 시가는 유지된다.
    await page
      .getByLabel('담보 시가 (KB 시세 등)', { exact: true })
      .fill('800000000');
    await expect(
      page.getByLabel('담보 시가 (KB 시세 등)', { exact: true })
    ).toHaveValue('800,000,000');

    await page.getByLabel('매매가', { exact: true }).fill('900000000');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '900,000,000'
    );
    await expect(
      page.getByLabel('담보 시가 (KB 시세 등)', { exact: true })
    ).toHaveValue('800,000,000');
  });

  test('DSR 공유 미리보기는 기존 초안을 덮지 않고 내 조건으로 돌아가기를 지원한다', async ({
    page,
  }) => {
    await page.goto('/tools/dsr-calculator');
    await page.getByPlaceholder('연소득을 입력하세요').fill('70000000');
    await expect(page.getByPlaceholder('연소득을 입력하세요')).toHaveValue(
      '70,000,000'
    );

    await page.goto(
      '/tools/dsr-calculator?share=1&income=120000000&calculated=true'
    );
    await expect(page.getByTestId('share-preview-banner')).toBeVisible();
    await expect(page.getByPlaceholder('연소득을 입력하세요')).toHaveValue(
      '120,000,000'
    );

    const stripped = new URL(page.url());
    expect(stripped.searchParams.has('share')).toBe(false);
    expect(stripped.searchParams.has('income')).toBe(false);

    await page.getByRole('button', { name: '내 조건으로 돌아가기' }).click();
    await expect(page.getByTestId('share-preview-banner')).toHaveCount(0);
    await expect(page.getByPlaceholder('연소득을 입력하세요')).toHaveValue(
      '70,000,000'
    );
  });

  test('대출 계산기는 주소창에 원금을 남기지 않고 359개월을 연으로 반올림하지 않으며 탭별 초기화를 분리한다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    // DSR에서 359개월 입력
    await page.goto('/tools/dsr-calculator');
    await page.getByLabel('남은 만기', { exact: true }).fill('359');
    await expect(page.getByLabel('남은 만기', { exact: true })).toHaveValue(
      '359'
    );

    // 중도상환 탭에 금액 입력해 두기
    await page.goto('/tools/loan-calculator');
    await page.getByRole('tab', { name: '중도상환 수수료' }).click();
    await page.getByPlaceholder('상환 금액을 입력하세요').fill('50000000');
    await expect(page.getByPlaceholder('상환 금액을 입력하세요')).toHaveValue(
      '50,000,000'
    );

    // 대출 계산기 탭으로 전환 후 359개월 제안 적용 -> 월 단위 359 그대로 적용
    await page.getByRole('tab', { name: '대출 계산기' }).click();
    const suggestion = page.getByTestId('shared-suggestion-banner');
    await expect(suggestion).toContainText('359개월');
    await suggestion.getByRole('button', { name: '기간 적용' }).click();
    await expect(page.getByLabel('월', { exact: true })).toHaveAttribute(
      'data-state',
      'on'
    );
    await expect(page.getByPlaceholder('상환 기간을 입력하세요')).toHaveValue(
      '359'
    );

    // 원금·금리 입력 후 계산 -> 주소창에 principal 미노출, 공유 URL엔 share=1 포함
    await page.getByPlaceholder('대출 원금을 입력하세요').fill('200000000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('4.1');
    await page.getByRole('button', { name: '계산하기' }).click();
    await page
      .getByRole('dialog', { name: '상환 계획 상세' })
      .getByRole('button', { name: '닫기' })
      .click();

    const currentUrl = new URL(page.url());
    expect(currentUrl.searchParams.has('principal')).toBe(false);
    expect(currentUrl.searchParams.has('rate')).toBe(false);

    await page.getByRole('button', { name: '계산 결과 링크 복사' }).click();
    const copiedShareUrl = await page.evaluate(() =>
      navigator.clipboard.readText()
    );
    const parsedShareUrl = new URL(copiedShareUrl);
    expect(parsedShareUrl.searchParams.get('share')).toBe('1');
    expect(parsedShareUrl.searchParams.get('principal')).toBe('200000000');

    // 대출 계산기 탭만 초기화 -> 중도상환 탭의 5천만원은 유지
    await page.getByRole('button', { name: '초기화 메뉴' }).click();
    await page
      .getByRole('menuitem', { name: '대출 계산기 탭만 초기화' })
      .click();
    await expect(page.getByPlaceholder('대출 원금을 입력하세요')).toHaveValue(
      '0'
    );

    await page.getByRole('tab', { name: '중도상환 수수료' }).click();
    await expect(page.getByPlaceholder('상환 금액을 입력하세요')).toHaveValue(
      '50,000,000'
    );
  });
});

test.describe('Phase 5 임대차·정책대출 흐름', () => {
  test('전월세 전환율 기본값은 전파되지 않고, 중개보수 임대차 조건과 양방향 연결되며 조정액은 제외된다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    // 전환율 기본 3억·1억·50만은 중개보수로 전파되지 않는다.
    await page.goto('/tools/rent-conversion-calculator');
    await expect(page.locator('#rent-conversion-jeonse')).toHaveValue(
      '300,000,000'
    );

    await page.goto('/tools/brokerage-fee-calculator');
    await page.getByRole('radio', { name: '전세', exact: true }).click();
    await expect(
      page.getByRole('textbox', { name: '전세 보증금', exact: true })
    ).toHaveValue('');

    // 중개보수 전세 4.5억 -> 전환율 전세 보증금 자동 입력
    await page
      .getByRole('textbox', { name: '전세 보증금', exact: true })
      .fill('450000000');
    await expect(
      page.getByRole('textbox', { name: '전세 보증금', exact: true })
    ).toHaveValue('450,000,000');

    // 중개보수 월세 보증금 5천만 / 월세 150만
    await page.getByRole('radio', { name: '월세', exact: true }).click();
    await page
      .getByRole('textbox', { name: '보증금', exact: true })
      .fill('50000000');
    await page
      .getByRole('textbox', { name: '월세', exact: true })
      .fill('1500000');
    await expect(
      page.getByRole('textbox', { name: '월세', exact: true })
    ).toHaveValue('1,500,000');

    await page.goto('/tools/rent-conversion-calculator');
    await expect(page.locator('#rent-conversion-jeonse')).toHaveValue(
      '450,000,000'
    );
    await expect(page.getByTestId('auto-fill-provenance')).toContainText(
      '중개보수 계산기'
    );

    // 월세->전세 모드에서 보증금·월세 자동 입력 + 주소창 미노출 + share=1 링크 복사
    await page.getByRole('radio', { name: '월세→전세', exact: true }).click();
    await expect(page.locator('#rent-conversion-deposit')).toHaveValue(
      '50,000,000'
    );
    await expect(page.locator('#rent-conversion-rent')).toHaveValue(
      '1,500,000'
    );

    const liveUrl = new URL(page.url());
    expect(liveUrl.searchParams.has('jeonse')).toBe(false);
    expect(liveUrl.searchParams.has('deposit')).toBe(false);
    expect(liveUrl.searchParams.has('rent')).toBe(false);

    await page.getByRole('button', { name: '결과 링크 복사' }).click();
    const shared = new URL(
      await page.evaluate(() => navigator.clipboard.readText())
    );
    expect(shared.searchParams.get('share')).toBe('1');
    expect(shared.searchParams.get('deposit')).toBe('50000000');

    // 공유 링크 미리보기 격리
    await page.goto(
      '/tools/rent-conversion-calculator?share=1&mode=to-rent&jeonse=800000000'
    );
    await expect(page.getByTestId('share-preview-banner')).toBeVisible();
    await expect(page.locator('#rent-conversion-jeonse')).toHaveValue(
      '800,000,000'
    );
    await page.getByRole('button', { name: '내 조건으로 돌아가기' }).click();
    await expect(page.locator('#rent-conversion-deposit')).toHaveValue(
      '50,000,000'
    );
    await page.getByRole('radio', { name: '전세→월세', exact: true }).click();
    await expect(page.locator('#rent-conversion-jeonse')).toHaveValue(
      '450,000,000'
    );
  });

  test('구입 정책대출과 전세 정책대출은 가구 소득·순자산·나이를 자동 연결하고, 월세 세액공제 총급여는 DSR 연소득과 분리된다', async ({
    page,
  }) => {
    await page.goto('/tools/purchase-policy-loan-eligibility');
    await page.getByLabel('신청인 만 나이').fill('32');
    await page.getByLabel('미성년 자녀 수').fill('1');
    await page.getByLabel('부부합산 연소득 (원)').fill('55000000');
    await page.getByLabel('부부합산 순자산 (원)').fill('340000000');
    await expect(page.getByLabel('부부합산 순자산 (원)')).toHaveValue(
      '340,000,000'
    );

    await page.goto('/tools/jeonse-policy-loan-eligibility');
    await expect(page.getByLabel('신청인 만 나이')).toHaveValue('32');
    await expect(page.getByLabel('미성년 자녀 수')).toHaveValue('1');
    await expect(page.getByLabel('부부합산 연소득 (원)')).toHaveValue(
      '55,000,000'
    );
    await expect(page.getByLabel('부부합산 순자산 (원)')).toHaveValue(
      '340,000,000'
    );

    // 월세 세액공제 총급여는 DSR 연소득과 섞이지 않고, 월세만 제안된다.
    await page.goto('/tools/rent-tax-credit-calculator');
    await page.getByLabel('총급여 (원)', { exact: true }).fill('45000000');
    await page.getByLabel('월세 (원)', { exact: true }).fill('700000');
    await expect(page.getByLabel('월세 (원)', { exact: true })).toHaveValue(
      '700,000'
    );

    await page.goto('/tools/dsr-calculator');
    await expect(page.getByPlaceholder('연소득을 입력하세요')).toHaveValue('0');
    await page.getByPlaceholder('연소득을 입력하세요').fill('90000000');
    await expect(page.getByPlaceholder('연소득을 입력하세요')).toHaveValue(
      '90,000,000'
    );

    // 전세보증보험 계산기로 이동하면 월세 70만원 제안 배너가 표시되고 적용 가능하다.
    await page.goto('/tools/jeonse-guarantee-calculator');
    const hugSuggestion = page.getByTestId('shared-suggestion-banner');
    await expect(hugSuggestion).toContainText('월세 70만원');
    await hugSuggestion.getByRole('button', { name: '월세 적용' }).click();
    await expect(
      page.getByLabel('월세 (원, 선택)', { exact: true })
    ).toHaveValue('700,000');
  });
});

test.describe('Phase 6 청약·세금·예적금 흐름', () => {
  test('청약 1순위와 가점은 같은 공고일의 공고일·세대주를 연결하고, 유주택 시 숨겨진 세대주를 강제로 켜지 않는다', async ({
    page,
  }) => {
    await page.goto('/tools/subscription-priority-checker');
    await page.getByLabel('입주자모집공고일').fill('2026-12-12');
    await page.getByLabel('본인의 세대주 여부').click();
    await page.locator('[role="option"][data-option-value="yes"]').click();

    await page.goto('/tools/subscription-score-calculator');
    await expect(page.getByLabel('입주자모집공고일')).toHaveValue('2026-12-12');
    await expect(page.getByLabel('본인의 세대주 여부')).toContainText('예');
    await expect(
      page.getByTestId('auto-fill-provenance').first()
    ).toContainText('청약 1순위 확인');

    // 유주택 선택 시 부양가족/세대주 영역이 숨겨진 상태를 유지한다.
    await page.getByLabel('세대의 주택 보유').click();
    await page.locator('[role="option"][data-option-value="owned"]').click();
    await expect(page.getByLabel('본인의 세대주 여부')).toHaveCount(0);
    await page.reload();
    await expect(page.getByLabel('본인의 세대주 여부')).toHaveCount(0);
  });

  test('증여세·상속세는 교차 전파 없이 독립 초안을 유지하고, 양도세·보유세는 매매계약일만 제안하며 매매가와 섞이지 않는다', async ({
    page,
  }) => {
    await page.goto('/tools/gift-tax-calculator');
    await page.getByLabel('증여한 사람').click();
    await page.locator('[role="option"][data-option-value="parent"]').click();
    await page.getByLabel('이번 증여액 (원)').fill('300000000');
    await expect(page.getByLabel('이번 증여액 (원)')).toHaveValue(
      '300,000,000'
    );

    // 상속세에 증여액이 전파되지 않는다.
    await page.goto('/tools/inheritance-tax-calculator');
    await page.getByLabel('상속 범위').click();
    await page.locator('[role="option"][data-option-value="ordinary"]').click();
    await expect(page.getByLabel('상속재산 총액 (원)')).toHaveValue('');

    // 보유세에서 2027년 선택 -> 매매계약일 입력
    await page.goto('/tools/holding-tax-calculator');
    await page.getByLabel('과세 연도').click();
    await page.locator('[role="option"][data-option-value="2027"]').click();
    await page.getByLabel('매매계약일').fill('2026-04-15');
    await expect(page.getByLabel('매매계약일')).toHaveValue('2026-04-15');

    // 양도소득세에서 경과조치 섹션을 열면 계약일 제안이 나타난다.
    await page.goto('/tools/capital-gains-tax-calculator');
    await page.getByLabel('거래 유형').click();
    await page.locator('[role="option"][data-option-value="ordinary"]').click();
    await page.getByLabel('양도가액 (원)').fill('1200000000');
    await page.getByLabel('세대 보유 주택 수').click();
    await page.locator('[role="option"][data-option-value="2"]').click();
    await page.getByLabel('양도 당시 조정대상지역').click();
    await page.locator('[role="option"][data-option-value="yes"]').click();
    await page
      .getByRole('combobox', { name: '다주택 중과 예외', exact: true })
      .click();
    await page
      .locator('[role="option"][data-option-value="transition"]')
      .click();

    const taxSuggestion = page.getByTestId('shared-suggestion-banner');
    await expect(taxSuggestion).toContainText('2026-04-15');
    await taxSuggestion.getByRole('button', { name: '계약일 적용' }).click();
    await expect(page.getByLabel('매매계약일')).toHaveValue('2026-04-15');

    // 양도가액(12억)은 매매 필요자금 매매가로 전파되지 않는다.
    await page.goto('/tools/home-buying-funds-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue('0');
  });

  test('예적금 계산기는 최초 비교 시 기간·이자율을 복사한 뒤 각 탭을 독립 보호하며, 주소창에 금액을 노출하지 않는다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/savings-calculator');

    await page.getByPlaceholder('예치금액을 입력하세요').fill('10000000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('3.5');
    await page.getByLabel('월', { exact: true }).click();
    await page.getByPlaceholder('기간을 입력하세요').fill('12');
    await page.getByRole('button', { name: '계산하기' }).click();
    await page
      .getByRole('dialog', { name: '월별 이자 상세' })
      .getByRole('button', { name: '닫기' })
      .click();

    // 적금 탭 최초 전환: 금리 3.5%·기간 12개월 자동 복사, 원금은 분리
    await page.getByRole('tab', { name: '적금 계산기' }).click();
    await expect(page.getByPlaceholder('월 납입금액을 입력하세요')).toHaveValue(
      '0'
    );
    await expect(page.getByPlaceholder('이자율을 입력하세요')).toHaveValue(
      '3.5'
    );
    await expect(page.getByPlaceholder('기간을 입력하세요')).toHaveValue('12');

    // 적금 탭 수정 후 예금 탭은 보호됨
    await page.getByPlaceholder('월 납입금액을 입력하세요').fill('500000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('4.2');
    await expect(page.getByPlaceholder('이자율을 입력하세요')).toHaveValue(
      '4.2'
    );

    const urlNow = new URL(page.url());
    expect(urlNow.searchParams.has('amount')).toBe(false);
    expect(urlNow.searchParams.has('monthly')).toBe(false);

    // 예금 탭은 기존 3.5% 유지 + share=1 링크 복사
    await page.getByRole('tab', { name: '예금 계산기' }).click();
    await expect(page.getByPlaceholder('이자율을 입력하세요')).toHaveValue(
      '3.5'
    );
    await page.getByRole('button', { name: '계산 결과 링크 복사' }).click();
    const shared = new URL(
      await page.evaluate(() => navigator.clipboard.readText())
    );
    expect(shared.searchParams.get('share')).toBe('1');
    expect(shared.searchParams.get('amount')).toBe('10000000');

    // 예금 탭만 초기화 -> 적금 탭 입력 유지
    await page.getByRole('button', { name: '초기화 메뉴' }).click();
    await page.getByRole('menuitem', { name: '예금 탭만 초기화' }).click();
    await expect(page.getByPlaceholder('예치금액을 입력하세요')).toHaveValue(
      '0'
    );

    await page.getByRole('tab', { name: '적금 계산기' }).click();
    await expect(page.getByPlaceholder('월 납입금액을 입력하세요')).toHaveValue(
      '500,000'
    );
  });

  test('서로 다른 집의 소재지와 매매가가 충돌하면 매매가를 자동 입력하지 않고 함께 제안한다', async ({
    page,
  }) => {
    // 1. 취득세 계산기에서 인천 연수구 직접 선택
    await page.goto('/tools/acquisition-tax-calculator');
    await page
      .getByRole('combobox', { name: '시·도 선택', exact: true })
      .click();
    await page.getByRole('option', { name: '인천광역시', exact: true }).click();
    await page
      .getByRole('combobox', { name: '시·군·구 선택', exact: true })
      .click();
    await page.getByRole('option', { name: '연수구', exact: true }).click();
    await expect(
      page.getByTestId('acquisition-tax-region-status')
    ).toContainText('비조정대상지역');

    // 2. 홈에서 서울 강남구 + 매매가 7억 원 입력
    await page.goto('/');
    await page.locator('#home-hero-region-sido').click();
    await page.getByRole('option', { name: '서울특별시', exact: true }).click();
    await page.locator('#home-hero-region-district').click();
    await page.getByRole('option', { name: '강남구', exact: true }).click();
    await page.locator('#home-hero-sale-price').fill('700000000');
    await expect(page.locator('#home-hero-sale-price')).toHaveValue(
      '700,000,000'
    );

    // 3. 취득세 계산기 재진입: 매매가 7억을 자동 입력하지 않고 기존 6억/연수구 유지 + 함께 제안
    await page.goto('/tools/acquisition-tax-calculator');
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '600,000,000'
    );
    await expect(
      page.getByRole('combobox', { name: '시·군·구 선택', exact: true })
    ).toContainText('연수구');

    const suggestionBanner = page.getByTestId('shared-suggestion-banner');
    await expect(suggestionBanner).toBeVisible();
    await expect(suggestionBanner).toContainText('매매가 7억원');
    await expect(suggestionBanner).toContainText('소재지 서울특별시 강남구');

    // 함께 적용 시 둘 다 반영된다.
    await suggestionBanner.getByRole('button', { name: '적용' }).click();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '700,000,000'
    );
    await expect(
      page.getByRole('combobox', { name: '시·군·구 선택', exact: true })
    ).toContainText('강남구');
  });
});
