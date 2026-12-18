import { expect, test } from '@playwright/test';
import { openMoreInputs } from './report-sections';

test.describe('A08-2 개인 입력, 수정 보호, 사전 안내 및 초기화 검증', () => {
  test('공유 세션 수정값 보호 · 부채 미응답/없음/한도대출 · 월 저축 목표 · 사전 안내 해소 · 초기화 후 새로고침 비복원', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');

    // 같은 탭 다른 계산기 세션 1회 시드 (addInitScript 미사용 → 초기화 후 reload 시 비복원 검증 가능)
    await page.evaluate(() => {
      window.sessionStorage.setItem(
        'zento:calculator-session:v1',
        JSON.stringify({
          version: 1,
          generation: 1,
          seq: 2,
          shared: {
            'loan.dsr.annualIncomeWon': {
              value: 120_000_000,
              sourceTool: 'dsr-calculator',
              seq: 1,
              updatedAt: Date.now(),
            },
            'purchase.priceWon': {
              value: 750_000_000,
              sourceTool: 'home-buying-funds-calculator',
              seq: 2,
              updatedAt: Date.now(),
            },
          },
          drafts: {},
        })
      );
    });
    await page.reload();

    // 1. 세션 제안 배너 확인 → 사용자가 매수가를 직접 수정하면 불러와 적용해도 수정값은 덮어쓰지 않음
    await expect(
      page.getByRole('region', { name: '다른 계산기 입력값 불러오기 제안' })
    ).toBeVisible();
    await page.locator('#report-purchase-price').fill('650000000');
    await page.getByRole('button', { name: '불러와 적용하기' }).click();

    await expect(page.locator('#report-purchase-price')).toHaveValue(
      '650,000,000'
    );

    await page.getByRole('tab', { name: '3. 소득·빚' }).click();
    await expect(page.locator('#report-annual-income')).toHaveValue(
      '120,000,000'
    );

    // 2. 부채 미응답 vs 없음 vs 있음(한도대출 포함) + 월 저축 목표 검증
    await expect(page.getByText('필수 입력 확인 필요')).toBeVisible();

    await page.locator('#report-net-income').fill('6000000');
    await page.locator('#report-debt-status').selectOption('none');

    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await page.locator('#report-held-cash').fill('400000000');

    await page.getByRole('tab', { name: '5. 생활·입주' }).click();
    await page.locator('#report-living-cost').fill('2500000');

    await expect(page.getByText('입력한 기본 조건 충족')).toBeVisible();

    await openMoreInputs(page);
    await page.locator('#report-savings-goal').fill('2000000');
    await expect(page.getByText(/월 목표보다/)).toBeVisible();

    // 기존 대출 있음 + 한도대출 입력 시 월 여유 및 한도 반영
    await page.locator('#report-savings-goal').fill('300000');
    await page.getByRole('tab', { name: '3. 소득·빚' }).click();
    await page.locator('#report-debt-status').selectOption('has-debt');
    await page.locator('#report-debt-balance').fill('40000000');
    await page.locator('#report-debt-monthly').fill('800000');
    await page.locator('#report-overdraft-limit').fill('30000000');
    await expect(page.getByTestId('summary-mortgage-limit')).toBeVisible();

    // 3. 계산 전 외부 변수 사전 안내 확인 및 담보가·금리 확정 시 해당 안내 해소
    const collateralNotice = page.locator(
      '[data-notice-id="collateral-and-rate"]'
    );
    await expect(collateralNotice).toBeVisible();

    await page.getByRole('tab', { name: '1. 집·계약' }).click();
    await openMoreInputs(page);
    await page.locator('#report-collateral-confirmed').check();
    await page.getByRole('tab', { name: '4. 신규 대출' }).click();
    await page.locator('#report-loan-rate-confirmed').check();
    await expect(collateralNotice).toHaveCount(0);

    // 4. 입력 초기화 클릭 후 새로고침해도 개인 입력·공유 세션이 복원되지 않음
    await page.getByRole('button', { name: '입력 초기화' }).click();
    await expect(page.getByTestId('report-reset-notice')).toBeVisible();
    await expect(page.locator('#report-purchase-price')).toHaveValue(
      '600,000,000'
    );

    await page.reload();
    await expect(
      page.getByRole('region', { name: '다른 계산기 입력값 불러오기 제안' })
    ).toHaveCount(0);
    await expect(page.locator('#report-purchase-price')).toHaveValue(
      '600,000,000'
    );
    await page.getByRole('tab', { name: '3. 소득·빚' }).click();
    await expect(page.locator('#report-annual-income')).toHaveValue('');
    await expect(page.locator('#report-debt-status')).toHaveValue('unanswered');
  });

  test('기존 대출 공란·0원 구분 · 부분 입력 · 단계 왕복 · 모바일/인쇄 및 입금일 충돌 복합 조건 검증', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');
    await page.getByRole('button', { name: /가상 사례로 체험하기/ }).click();

    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await page.locator('#report-held-cash').fill('300000000');
    await page.getByRole('tab', { name: '5. 생활·입주' }).click();
    await openMoreInputs(page);
    await page.locator('#report-savings-goal').fill('0');
    await expect(page.getByText('입력한 기본 조건 충족')).toBeVisible();

    // 1. 기존 대출 있음 전환 시 공란 → 4/5 단계, 월 여유·한도 대기, 충족 없음
    await page.getByRole('tab', { name: '3. 소득·빚' }).click();
    await page.locator('#report-debt-status').selectOption('has-debt');
    const stepProgress = page.getByTestId('financial-step-progress');
    await expect(stepProgress).toContainText('4/5 단계 입력됨');
    await expect(
      page.getByTestId('summary-monthly-surplus-pending')
    ).toBeVisible();
    await expect(
      page.getByTestId('summary-mortgage-limit-pending')
    ).toBeVisible();
    await expect(page.getByText('입력한 기본 조건 충족')).toHaveCount(0);
    await expect(page.getByTestId('summary-cash-gap')).toBeVisible();

    // 2. 월 상환액 80만원만 입력 → 월 여유 -50만 9,661원, 한도는 계속 대기
    await page.locator('#report-debt-monthly').fill('800000');
    await expect(page.getByTestId('summary-monthly-surplus')).toContainText(
      '-50만 9,661원'
    );
    await expect(
      page.getByTestId('summary-mortgage-limit-pending')
    ).toBeVisible();
    await expect(stepProgress).toContainText('4/5 단계 입력됨');

    // 삭제하면 다시 대기
    await page.locator('#report-debt-monthly').fill('');
    await expect(
      page.getByTestId('summary-monthly-surplus-pending')
    ).toBeVisible();

    // 3. 명시적 0원은 단계 이동 뒤에도 0으로 유지되고, 둘 다 0원이면 재확인 안내
    await page.locator('#report-debt-balance').fill('0');
    await page.locator('#report-overdraft-limit').fill('0');
    await page.locator('#report-debt-monthly').fill('0');
    await expect(
      page.getByText(/잔액과 한도대출 한도가 모두 0원/)
    ).toBeVisible();
    await page.getByRole('tab', { name: '4. 신규 대출' }).click();
    await page.getByRole('tab', { name: '3. 소득·빚' }).click();
    await expect(page.locator('#report-debt-balance')).toHaveValue('0');
    await expect(page.locator('#report-overdraft-limit')).toHaveValue('0');
    await expect(page.locator('#report-debt-monthly')).toHaveValue('0');

    // 4. 한도대출 3,000만 + 월 상환액 0원 → 5/5 완료, 월 여유 + 한도 모두 계산
    await page.locator('#report-overdraft-limit').fill('30000000');
    await expect(stepProgress).toContainText('5/5 단계 입력됨');
    await expect(page.getByTestId('summary-monthly-surplus')).toContainText(
      '+29만 339원'
    );
    await expect(page.getByTestId('summary-mortgage-limit')).toBeVisible();

    // 5. 없음으로 변경 시 이전 세부값 제외하고 기존 수치 복원
    await page.locator('#report-debt-status').selectOption('none');
    await expect(page.getByTestId('summary-monthly-surplus')).toContainText(
      '+29만 339원'
    );
    await expect(page.getByTestId('summary-mortgage-limit')).toContainText(
      '4억 2,000만원'
    );

    // 6. 복합 조건(입금일 충돌 + 대출 세부값 공란) + 모바일(390px) + 인쇄 미리보기
    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await page.locator('#report-expected-inflow').fill('50000000');
    await page.locator('#report-inflow-timing').selectOption('before-balance');
    await openMoreInputs(page);
    await page.locator('#report-expected-inflow-date').fill('2027-02-21');
    await page.getByRole('tab', { name: '3. 소득·빚' }).click();
    await page.locator('#report-debt-status').selectOption('has-debt');
    await page.locator('#report-debt-balance').fill('');
    await page.locator('#report-debt-monthly').fill('');
    await page.locator('#report-overdraft-limit').fill('');

    await expect(
      page.getByText('필수 입력 확인 필요', { exact: true })
    ).toBeVisible();
    await expect(
      page.getByText('예정 자금 수령일 확인 필요', { exact: true })
    ).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    await expect(
      page.getByText('필수 입력 확인 필요', { exact: true })
    ).toBeVisible();
    await expect(
      page.getByText('예정 자금 수령일 확인 필요', { exact: true })
    ).toBeVisible();
    const printFooter = page.getByTestId('report-print-footer');
    await expect(printFooter).toContainText('기존 대출 잔액');
    await page.emulateMedia({ media: 'screen' });

    await page.setViewportSize({ width: 390, height: 844 });
    const bar = page.getByTestId('report-answer-bar');
    await expect(bar).toBeVisible();
    await expect(bar).toContainText('입력 전');

    // 수령일 충돌만 고쳐도 대출 누락 사유는 유지된다
    await page.getByRole('tab', { name: '2. 현금·일정' }).click();
    await openMoreInputs(page);
    await page.locator('#report-expected-inflow-date').fill('2027-02-19');
    await expect(
      page.getByText('예정 자금 수령일 확인 필요', { exact: true })
    ).toHaveCount(0);
    await expect(
      page.getByText('필수 입력 확인 필요', { exact: true })
    ).toBeVisible();
    await expect(page.getByText('입력한 기본 조건 충족')).toHaveCount(0);
  });
});
