import { expect, test } from '@playwright/test';
import { openReportSection } from './report-sections';

test.describe('A12 매수 자금 리포트 첫 화면', () => {
  test('입력 전에는 부족 판정 없이 필요한 입력을 안내하고, 답한 항목부터 결과를 보여준다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');

    const stepProgress = page.getByTestId('financial-step-progress');
    await expect(
      page.getByRole('heading', { level: 1, name: '아파트 매수 자금 리포트' })
    ).toBeVisible();
    await expect(stepProgress).toContainText('0/5 단계 입력됨');
    await expect(page.getByTestId('summary-cash-gap-pending')).toContainText(
      '보유 현금'
    );
    await expect(
      page.getByTestId('summary-monthly-surplus-pending')
    ).toContainText('월 생활비');
    await expect(page.getByText(/원 부족/)).toHaveCount(0);

    // 기본값을 확인하고 다음으로 넘어가면 1단계만 완료된다
    await page.getByRole('button', { name: '다음 단계' }).click();
    await expect(stepProgress).toContainText('1/5 단계 입력됨');

    // 현금만 답해도 현금 결과가 먼저 나오고 월 여유는 계속 대기한다
    await page.locator('#report-held-cash').fill('230000000');
    await expect(stepProgress).toContainText('2/5 단계 입력됨');
    await expect(page.getByTestId('summary-cash-gap')).toBeVisible();
    await expect(
      page.getByTestId('summary-monthly-surplus-pending')
    ).toBeVisible();

    // 지우면 0원 부족이 아니라 미입력으로 돌아간다
    await page.locator('#report-held-cash').fill('');
    await expect(page.getByTestId('summary-cash-gap-pending')).toBeVisible();
  });

  test('상세는 접힌 채 요약만 보이고, 펼치거나 인쇄할 때 내용이 나온다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/home-buying/apartments/report');
    await page.getByRole('button', { name: /가상 사례로 체험하기/ }).click();

    const costToggle = page.getByRole('button', {
      name: /구입·입주 비용 상세/,
    });
    const acquisitionTax = page.getByText('주택 수, 지역, 면적 기준 자동 계산');
    await expect(costToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(acquisitionTax).toBeHidden();

    // 접힌 상태에서도 기본·보수적 결과는 나란히 확인할 수 있다
    const comparisonToggle = page.getByRole('button', {
      name: /기본 조건 vs 보수적 비교/,
    });
    await expect(comparisonToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(comparisonToggle).toHaveAccessibleDescription(
      /구입 후 현금 기본 −544만 8,840원, 보수적 −713만 6,880원/
    );

    await openReportSection(page, '구입·입주 비용 상세');
    await expect(acquisitionTax).toBeVisible();
    await costToggle.click();
    await expect(acquisitionTax).toBeHidden();

    await page.emulateMedia({ media: 'print' });
    await expect(acquisitionTax).toBeVisible();
  });
});
