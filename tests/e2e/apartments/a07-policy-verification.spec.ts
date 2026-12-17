import { expect, test } from '@playwright/test';
import { openMoreInputs, openReportSection } from './report-sections';

test.describe('A07 계산기 연결과 정책 검증', () => {
  test('직접 입력(면적·감면·수도권 처분조건·방공제·선순위채권)과 2026-12-31 / 2027-01-01 경계 검증', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');

    await page.getByRole('button', { name: /가상 사례로 체험하기/ }).click();
    await openReportSection(page, '대출 한도 판단');

    // 1. 보유 현금을 늘려 충족 상태(2026-12-31 경계) 확인 후 2027-01-01 전환 시 한도·충족 보류 + 원리금 유지
    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await page.locator('#report-held-cash').fill('300000000');
    await page.getByRole('tab', { name: '5. 생활·입주' }).click();
    await page.locator('#report-living-cost').fill('2500000');

    await page.getByRole('tab', { name: '1. 집·계약' }).click();
    await openMoreInputs(page);
    await page.locator('#report-application-date').fill('2026-12-31');

    await expect(page.getByTestId('summary-mortgage-limit')).toContainText(
      '4억 2,000만원'
    );
    await expect(page.getByText('입력한 기본 조건 충족')).toBeVisible();

    await page.locator('#report-application-date').fill('2027-01-01');
    await expect(page.getByTestId('summary-mortgage-limit-held')).toBeVisible();
    await expect(page.getByTestId('policy-hold-box')).toContainText(
      '2026-12-31까지 확인되어 2027-01-01 기준 한도와 충족 판정을 보류'
    );
    await expect(page.getByText('입력한 기본 조건 충족')).toHaveCount(0);
    await expect(page.getByText('190만 9,661원').first()).toBeVisible();

    // 기준일 복귀
    await page.locator('#report-application-date').fill('2026-12-31');

    // 2. 전용면적 85㎡ 초과 입력 시 필요 현금 증가 (농어촌특별세 반영)
    const cashGapUnder85 = await page
      .getByTestId('summary-cash-gap')
      .innerText();
    await page.locator('#report-exclusive-area').fill('102');
    await expect(
      page.getByText('85㎡ 초과 주택으로 농어촌특별세가 포함됩니다.')
    ).toBeVisible();
    const cashGapOver85 = await page
      .getByTestId('summary-cash-gap')
      .innerText();
    expect(cashGapOver85).not.toBe(cashGapUnder85);

    // 84㎡ 복원 후 생애최초 감면 선택
    await page.locator('#report-exclusive-area').fill('84');
    await page.locator('#report-tax-relief').selectOption('first-time');
    await expect(page.getByTestId('summary-cash-gap')).not.toHaveText(
      cashGapUnder85
    );

    // 3. 서울 강서구(11500) 선택 → 방공제 안내 및 수도권 1주택 처분 조건 검증
    await page.locator('#report-sido').selectOption('11');
    await page.locator('#report-district').selectOption('11500');
    await page.locator('#report-tax-relief').selectOption('none');

    await page.locator('#report-house-count').selectOption('1');
    await expect(page.locator('#report-disposal-plan')).toBeVisible();
    await page
      .locator('#report-disposal-plan')
      .selectOption('dispose-within-deadline');
    await expect(page.getByTestId('summary-mortgage-limit-held')).toBeVisible();
    await expect(page.getByTestId('policy-hold-box')).toContainText(
      '수도권 1주택 갈아타기(기존 주택 처분 조건)'
    );
    await expect(page.getByText('190만 9,661원').first()).toBeVisible();

    const cashGapTempTwoHouse = await page
      .getByTestId('summary-cash-gap')
      .innerText();
    await page.locator('#report-disposal-plan').selectOption('keep');
    await expect(page.getByTestId('policy-hold-box')).toContainText(
      '수도권 유주택·다주택 보유 조건'
    );
    expect(await page.getByTestId('summary-cash-gap').innerText()).not.toBe(
      cashGapTempTwoHouse
    );

    // 4. 무주택 복귀 후 Step 4 선순위 채권·방공제(5,500만원) 검증
    await page.locator('#report-house-count').selectOption('0');
    await page.getByRole('tab', { name: '4. 신규 대출' }).click();
    await openMoreInputs(page);

    await expect(
      page.getByText('선택 지역 기준 방공제: 5,500만원')
    ).toBeVisible();
    const cashGapInsuredSeoul = await page
      .getByTestId('summary-cash-gap')
      .innerText();

    await page.locator('#report-defense-fund-insurance').uncheck();
    await expect(page.getByText('방공제 차감액')).toBeVisible();
    await expect(page.getByText('−5,500만원')).toBeVisible();
    expect(await page.getByTestId('summary-cash-gap').innerText()).not.toBe(
      cashGapInsuredSeoul
    );

    await page.locator('#report-senior-debt').fill('50000000');
    await expect(page.getByTestId('summary-mortgage-limit')).not.toContainText(
      '4억 2,000만원'
    );
  });
});
