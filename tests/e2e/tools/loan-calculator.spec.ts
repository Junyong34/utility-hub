import { expect, test } from '@playwright/test';

test.describe('/tools/loan-calculator', () => {
  test('뒤로 가면 상환 계획만 닫고 대출 원금은 유지한다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tools');
    await page.goto('/tools/loan-calculator');
    const principal = page.getByPlaceholder('대출 원금을 입력하세요');
    await principal.fill('100000000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('3.5');
    await page.getByLabel('년', { exact: true }).click();
    await page.getByPlaceholder('상환 기간을 입력하세요').fill('30');
    await page.getByRole('button', { name: '계산하기' }).click();
    const sheet = page.getByRole('dialog', { name: '상환 계획 상세' });
    await expect(sheet).toBeVisible();
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(principal).toHaveValue('100,000,000');
    await page.goBack();
    await expect(page).toHaveURL(/\/tools$/);
  });

  test('초기화 메뉴에서 연 확인창은 뒤로 가면 취소되고 메뉴 기록을 남기지 않는다', async ({
    page,
  }) => {
    await page.goto('/tools');
    await page.goto('/tools/loan-calculator');
    const principal = page.getByPlaceholder('대출 원금을 입력하세요');
    await principal.fill('100000000');
    const menu = page.getByRole('button', { name: '초기화 메뉴' });
    await menu.click();
    await page.getByRole('menuitem', { name: '모든 계산기 초기화' }).click();
    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toBeVisible();
    await page.goBack();
    await expect(confirm).toBeHidden();
    await expect(principal).toHaveValue('100,000,000');
    await expect(menu).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/\/tools$/);
  });

  test('대출을 계산하고 두 계산기 탭을 오가도 결과를 유지한다', async ({
    page,
  }) => {
    await page.goto('/tools/loan-calculator');

    await page.getByPlaceholder('대출 원금을 입력하세요').fill('100000000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('3.5');
    await page.getByLabel('년', { exact: true }).click();
    await page.getByPlaceholder('상환 기간을 입력하세요').fill('30');
    await page.getByRole('button', { name: '계산하기' }).click();

    const repaymentPlanDialog = page.getByRole('dialog', {
      name: '상환 계획 상세',
    });
    await expect(
      repaymentPlanDialog
        .getByText('매월 상환금액', { exact: true })
        .locator('..')
    ).toContainText('₩449,045');
    await repaymentPlanDialog.getByRole('button', { name: '닫기' }).click();

    await page.getByRole('tab', { name: '중도상환 수수료' }).click();
    await expect(
      page.getByText('중도상환 정보 입력', { exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole('tab', { name: '중도상환 수수료' })
    ).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('tab', { name: '대출 계산기' }).click();
    await expect(
      page.getByText('매월 상환금액', { exact: true }).first().locator('..')
    ).toContainText('₩449,045');
  });

  test('중도상환수수료 계산기는 기본 면제기간 3년으로 수수료를 계산한다', async ({
    page,
  }) => {
    await page.goto('/tools/loan-calculator');
    await page.getByRole('tab', { name: '중도상환 수수료' }).click();

    await expect(page.locator('#exemption-years')).toHaveValue('3');

    await page.locator('#repayment-amount').fill('50000000');
    await page.locator('#fee-rate').fill('1.5');

    const openCalendar = page.locator('[role="dialog"][data-state="open"]');

    await page.getByRole('button', { name: '대출일자 선택' }).click();
    await openCalendar
      .locator('[role="gridcell"] button')
      .filter({ hasText: /^1$/ })
      .first()
      .click();

    await page.getByRole('button', { name: '상환일자 선택' }).click();
    await openCalendar.getByRole('button', { name: '+1주일' }).click();

    await page.getByRole('button', { name: '만기일자 선택' }).click();
    await openCalendar.getByRole('button', { name: '+1개월' }).click();

    await page.getByRole('button', { name: '계산하기' }).click();

    const resultDialog = page.getByRole('dialog', {
      name: '중도상환 수수료 결과',
    });
    const resultHeading = resultDialog.getByText('예상 중도상환수수료', {
      exact: true,
    });
    await expect(resultHeading).toBeVisible();
    await expect(resultHeading.locator('..')).not.toContainText('₩0');
    await expect(
      resultDialog.getByText('면제 기간이 경과하여 수수료가 면제됩니다.')
    ).toHaveCount(0);
  });
});
