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
    await expect(resultBox).toContainText('5,575,000원');
    await expect(resultBox).toContainText('중개보수·채권 등 기타 부대비용');
    await expect(resultBox).toContainText('예상 부대비용 합계');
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

  test('H2 단계 선택 버튼이 단계별 도구와 가이드를 전환한다', async ({
    page,
  }) => {
    await page.goto('/');

    const beforeBtn = page.getByRole('button', { name: '집 보는 중' });
    const contractBtn = page.getByRole('button', { name: '계약했어요' });
    const movingBtn = page.getByRole('button', { name: '이사 앞둠' });
    const panel = page.getByTestId('home-stage-panel');

    await expect(beforeBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(
      panel.getByRole('link', { name: '필요한 현금', exact: true })
    ).toBeVisible();
    await expect(
      panel.getByRole('link', { name: '면적 확인', exact: true })
    ).toBeVisible();

    await contractBtn.click();
    await expect(contractBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(
      panel.getByRole('link', { name: '월 상환액', exact: true })
    ).toBeVisible();
    await expect(
      panel.getByRole('link', { name: '잔금 계산', exact: true })
    ).toBeVisible();
    await expect(panel.getByRole('link', { name: /총이자/ })).toBeVisible();

    await movingBtn.click();
    await expect(movingBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(
      panel.getByRole('link', { name: '일정 정리', exact: true })
    ).toBeVisible();
    await expect(
      panel.getByRole('link', { name: '할 일', exact: true })
    ).toBeVisible();
    await expect(
      panel.getByRole('link', {
        name: '계약 이후 이사 전후까지, 단계별로 할 일',
      })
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

  test('플래너 이어서 하기 카드는 플래너에 입력한 뒤에만 최상단에 나타난다', async ({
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

    await page.goto('/');
    await expect(resumeCard).toBeVisible();
    await resumeCard.getByRole('link', { name: '내 플래너 열기' }).click();
    await expect(page).toHaveURL('/tools/move-in-planner');
  });
});
