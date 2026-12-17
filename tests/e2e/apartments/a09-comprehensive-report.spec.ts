import { expect, test } from '@playwright/test';
import { openMoreInputs, openReportSection } from './report-sections';

test.describe('A09 종합 리포트, 상한 비교, 상환표 및 인쇄 검증', () => {
  test('직접 입력 기본·보수적·위기 비교 · 희망액 vs 상한 비교(2027 제외) · 상환표·가정 수정 · 인쇄 미디어 검증', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');

    // 1. 직접 입력만으로 종합 리포트 구성 (희망 대출 5억 > 인천 6억 LTV 4.2억 초과 케이스)
    await page.locator('#report-purchase-price').fill('600000000');
    await openMoreInputs(page);
    await page.locator('#report-application-date').fill('2026-12-31');

    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await page.locator('#report-held-cash').fill('300000000');
    await openMoreInputs(page);
    await page.locator('#report-contract-date').fill('2026-12-20');
    await page.locator('#report-balance-date').fill('2027-02-20');

    await page.getByRole('tab', { name: '3. 소득·빚' }).click();
    await page.locator('#report-annual-income').fill('150000000');
    await page.locator('#report-net-income').fill('7000000');
    await page.locator('#report-debt-status').selectOption('none');

    await page.getByRole('tab', { name: '4. 신규 대출' }).click();
    await page.locator('#report-desired-loan').fill('500000000');
    await openMoreInputs(page);
    await page.locator('#report-defense-fund-insurance').check();

    await page.getByRole('tab', { name: '5. 생활·입주' }).click();
    await page.locator('#report-living-cost').fill('3000000');

    // 2. 기본 vs 보수적 나란히 비교 + 월 여유 분해 + 예비비 증가 + 위기 조건 토글
    await openReportSection(page, '기본 조건 vs 보수적 비교');
    await expect(page.getByText(/예비비 증가/)).toBeVisible();
    await expect(page.getByText(/금리 .* \/ 소득 .* \/ 생활비 /)).toBeVisible();

    await page
      .getByRole('button', { name: '위기 조건(+2%p) 함께 보기' })
      .click();
    await expect(page.getByText('위기 조건', { exact: true })).toBeVisible();

    // 3. 희망액(5억) 보존 + 유효한 상한(4.2억) 비교 → 2027-01-01 시 상한 비교 제외
    await openReportSection(page, '대출 한도 판단');
    const maxLimitBox = page.getByTestId('max-limit-comparison');
    await expect(maxLimitBox).toBeVisible();
    await expect(maxLimitBox).toContainText('5억원');
    await expect(maxLimitBox).toContainText('4억 2,000만원');
    await expect(maxLimitBox).toContainText('8,000만원 많습니다');

    await page
      .getByRole('button', { name: '조건 수정하기', exact: true })
      .click();
    await page.locator('#report-application-date').fill('2027-01-01');
    await expect(maxLimitBox).toHaveCount(0);
    await openReportSection(page, '희망 대출 상환 요약');
    await expect(page.getByTestId('loan-schedule-details')).toBeVisible();

    // 2026-12-31 복귀 후 회차별 상환표 및 가정 수정 재계산
    await page.locator('#report-application-date').fill('2026-12-31');
    await expect(maxLimitBox).toBeVisible();

    const scheduleDetails = page.getByTestId('loan-schedule-details');
    await scheduleDetails.locator('summary').click();
    await expect(scheduleDetails).toContainText('1회차');
    await expect(scheduleDetails).toContainText('12회차');
    await expect(scheduleDetails).toContainText('360회차');

    await page.getByRole('button', { name: '대출 조건 수정하기' }).click();
    await page.locator('#report-loan-rate').fill('3.5');
    await expect(page.getByText('희망 대출 상환 요약 (3.5%)')).toBeVisible();

    // 4. 인쇄 미디어 에뮬레이션: 입력 카드·버튼은 숨고 리포트·푸터(출처·적용 가정·기준일·누락)는 노출
    await page.emulateMedia({ media: 'print' });
    await expect(
      page.getByRole('heading', {
        name: '내 자금 조건 입력',
        includeHidden: true,
      })
    ).toBeHidden();
    await expect(
      page.getByRole('button', { name: '리포트 인쇄하기' })
    ).toBeHidden();

    const printFooter = page.getByTestId('report-print-footer');
    await expect(printFooter).toBeVisible();
    await expect(printFooter).toContainText('적용 가정: 무주택 · 대출 3.5%');
    await expect(printFooter).toContainText('적용 정책 기준일: 2026-12-31');
    await expect(printFooter).toContainText('필수 입력값 모두 입력됨');
    await expect(page.getByTestId('summary-cash-gap')).toBeVisible();
    await expect(page.getByTestId('report-answer-bar')).toBeHidden();
  });
});
