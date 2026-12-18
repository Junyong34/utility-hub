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

  test('예정 자금 수령일 충돌 전환·안내 이동·경고 해소 및 중도금 일시 부족 판정', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');
    await page.getByRole('button', { name: /가상 사례로 체험하기/ }).click();

    // 월 저축 목표 0원
    await page.getByRole('tab', { name: '5. 생활·입주' }).click();
    await openMoreInputs(page);
    await page.locator('#report-savings-goal').fill('0');

    // 예정 자금 5천만 원 + 잔금일 이전(2027-02-19) → 요약 +4,455만 1,160원 & 충족
    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await page.locator('#report-expected-inflow').fill('50000000');
    await page.locator('#report-inflow-timing').selectOption('before-balance');
    await openMoreInputs(page);
    await page.locator('#report-expected-inflow-date').fill('2027-02-19');

    await expect(page.getByTestId('summary-cash-gap')).toContainText(
      '+4,455만 1,160원'
    );
    await expect(page.getByText('입력한 기본 조건 충족')).toBeVisible();

    // 수령일을 잔금일(2027-02-20) 이후인 2027-02-21로 변경 → 요약 -544만 8,840원, 충족 없음, 충돌 사유 표시
    await page.locator('#report-expected-inflow-date').fill('2027-02-21');
    await expect(page.getByTestId('summary-cash-gap')).toContainText(
      '-544만 8,840원'
    );
    await expect(page.getByText('입력한 기본 조건 충족')).toHaveCount(0);
    await expect(
      page.getByText('예정 자금 수령일 확인 필요', { exact: true })
    ).toBeVisible();
    await openReportSection(page, '날짜별 자금 일정');
    await expect(
      page.getByTestId('timeline-status-unconfirmed-order')
    ).toBeVisible();

    // 1단계로 이동한 뒤 사전 안내 클릭 시 2단계의 수령일 입력을 펼쳐 포커스
    await page.getByRole('tab', { name: '1. 집·계약' }).click();
    const inflowNotice = page.locator('[data-notice-id="inflow-timing"]');
    await expect(inflowNotice).toBeVisible();
    await inflowNotice.getByRole('button').click();
    await expect(page.locator('#report-expected-inflow-date')).toBeVisible();
    await expect(page.locator('#report-expected-inflow-date')).toBeFocused();

    // 예정 금액을 지우면 관련 경고가 모두 사라짐
    await page.locator('#report-expected-inflow').fill('');
    await expect(inflowNotice).toHaveCount(0);
    await expect(
      page.getByText('예정 자금 수령일 확인 필요', { exact: true })
    ).toHaveCount(0);

    // 일시적 자금 부족: 현금 2억 + 중도금 2억(2027-01-01) + 2월 19일 5천만 원 수령
    await page.locator('#report-held-cash').fill('200000000');
    await page.locator('#report-expected-inflow').fill('50000000');
    await page.locator('#report-inflow-timing').selectOption('before-balance');
    await page.locator('#report-interim-payment').fill('200000000');
    await page.locator('#report-interim-date').fill('2027-01-01');
    await page.locator('#report-expected-inflow-date').fill('2027-02-19');

    await expect(page.getByTestId('summary-cash-gap')).toContainText(
      '+1,455만 1,160원'
    );
    await expect(page.getByTestId('summary-interim-shortage')).toContainText(
      '2027-01-01'
    );
    await expect(page.getByTestId('summary-interim-shortage')).toContainText(
      '-6,183만 8,040원'
    );
    await expect(page.getByText('입력한 기본 조건 충족')).toHaveCount(0);
    await expect(
      page
        .getByLabel('조건 충족 및 확인 필요 상태')
        .getByText(/일정 중 현금 부족/)
        .first()
    ).toBeVisible();
  });
});
