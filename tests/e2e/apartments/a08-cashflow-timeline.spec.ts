import { expect, test } from '@playwright/test';
import { openMoreInputs, openReportSection } from './report-sections';

test.describe('A08-1 날짜별 현금흐름 타임라인', () => {
  test('직접 진입 미확인 날짜 처리 → 가상 사례 타임라인 → 기납부액 1회 차감 → 당일 순서 미확인 보류', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');

    // 1. 직접 진입 시 날짜 미입력 상태: 총액 요약과 확인 필요 안내만 표시
    await openReportSection(page, '날짜별 자금 일정');
    await expect(
      page.getByTestId('timeline-status-missing-dates')
    ).toBeVisible();
    await expect(
      page.getByTestId('timeline-lowest-balance-pending')
    ).toBeVisible();
    await expect(
      page.getByTestId('timeline-first-shortage-pending')
    ).toBeVisible();
    await expect(page.getByTestId('timeline-unconfirmed-checks')).toBeVisible();

    // 2. 가상 사례 로드 → 계산 완료 상태, 최초 부족일(2027-02-25) 및 최저 잔액(-544만 8,840원) 일치
    await page.getByRole('button', { name: /가상 사례로 체험하기/ }).click();
    await expect(page.getByTestId('timeline-status-calculated')).toBeVisible();
    await expect(page.getByTestId('timeline-lowest-balance')).toContainText(
      '−544만 8,840원'
    );
    await expect(
      page.getByTestId('timeline-first-shortage-date')
    ).toContainText('2027-02-25');

    // 3. Step 2에서 기납부 계약금 6,000만원 입력 시 1회만 차감되어 부족 구간 해소
    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await openMoreInputs(page);
    await page.locator('#report-paid-down-payment').fill('60000000');
    await expect(
      page.getByTestId('timeline-first-shortage-none')
    ).toBeVisible();
    await expect(page.getByTestId('timeline-lowest-balance')).toContainText(
      '+5,455만 1,160원'
    );

    // 4. 예정 자금 + 당일 입금 순서 미확인 선택 시 날짜별 판정 보류 및 확인 항목 표시
    await page.locator('#report-paid-down-payment').fill('');
    await page.locator('#report-expected-inflow').fill('50000000');
    await page
      .locator('#report-inflow-timing')
      .selectOption('same-day-unknown');

    await expect(
      page.getByTestId('timeline-status-unconfirmed-order')
    ).toBeVisible();
    await expect(
      page.getByTestId('timeline-first-shortage-pending')
    ).toBeVisible();
    await expect(page.getByTestId('timeline-unconfirmed-checks')).toContainText(
      '입금 순서가 확인되기 전까지'
    );
  });
});
