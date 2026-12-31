import { expect, test, type Page } from '@playwright/test';

async function fillLoan(
  page: Page,
  { principal, rate, years }: { principal: string; rate: string; years: string }
) {
  await page.getByPlaceholder('대출 원금을 입력하세요').fill(principal);
  await page.getByPlaceholder('이자율을 입력하세요').fill(rate);
  await page.getByLabel('년', { exact: true }).click();
  await page.getByPlaceholder('상환 기간을 입력하세요').fill(years);
}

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
    await page
      .getByRole('button', { name: '처음 조건의 월별 상환표 보기' })
      .click();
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

  test('공시 금리를 보고 돌아와도 입력한 원금과 금리를 유지한다', async ({
    page,
  }) => {
    await page.goto('/tools/loan-calculator');
    await page.getByPlaceholder('대출 원금을 입력하세요').fill('100000000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('3.75');

    await page.getByRole('link', { name: '은행별 공시 금리 보기' }).click();
    await expect(page).toHaveURL(/\/mortgage-rates$/);
    await page.goBack();

    await expect(page.getByPlaceholder('대출 원금을 입력하세요')).toHaveValue(
      '100,000,000'
    );
    await expect(page.getByPlaceholder('이자율을 입력하세요')).toHaveValue(
      '3.75'
    );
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

    const result = page.getByRole('region', { name: '대출 계산 결과' });
    await expect(result).toBeFocused();
    await expect(
      result.getByText('매월 상환금액', { exact: true }).locator('..')
    ).toContainText('₩449,045');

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

  test('390px에서 금리를 올려 비교하고, 적용하기 전에는 입력과 저장값이 그대로다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tools/loan-calculator');
    await fillLoan(page, { principal: '400000000', rate: '4.5', years: '30' });
    await page.getByRole('button', { name: '계산하기' }).click();

    const scenario = page.getByTestId('loan-scenario-result');
    await expect(scenario).toContainText('203만원');
    const raise = page.getByRole('button', { name: '금리 높이기' });
    for (let step = 0; step < 5; step++) await raise.click();
    await expect(scenario).toContainText('처음 조건보다 12만원 늘어요');
    await expect(scenario).toContainText('처음 조건보다 4,340만원 늘어요');
    await expect(page.getByRole('slider', { name: '금리' })).toHaveAttribute(
      'aria-valuetext',
      '연 5%, 처음보다 0.5%p 높아요'
    );
    const methods = page.getByRole('region', { name: '상환 방법 비교' });
    await expect(methods).toContainText('연 5%, 30년 기준');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(390);

    const rate = page.getByPlaceholder('이자율을 입력하세요');
    await expect(rate).toHaveValue('4.5');
    await page.reload();
    await expect(rate).toHaveValue('4.5');
    await expect(scenario).toContainText('처음 조건과 같아요');

    await page.getByRole('slider', { name: '금리' }).press('ArrowRight');
    await page.getByRole('button', { name: '기간 낮추기' }).click();
    await page.getByRole('button', { name: '이 조건으로 바꾸기' }).click();
    await expect(rate).toHaveValue('4.6');
    await expect(page.getByPlaceholder('상환 기간을 입력하세요')).toHaveValue(
      '29'
    );
    await expect(scenario).toContainText('처음 조건과 같아요');
    expect(new URL(page.url()).search).toBe('');
  });

  test('월별 상환표에서 복사한 링크를 새 탭에서 열면 같은 결과가 나온다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/loan-calculator');
    await fillLoan(page, { principal: '100000000', rate: '3.5', years: '30' });
    await page.getByRole('button', { name: '계산하기' }).click();
    await page
      .getByRole('button', { name: '처음 조건의 월별 상환표 보기' })
      .click();
    await page
      .getByRole('dialog', { name: '상환 계획 상세' })
      .getByRole('button', { name: '계산 결과 링크 복사' })
      .click();
    const link = await page.evaluate(() => navigator.clipboard.readText());

    const shared = await context.newPage();
    await shared.goto(link);
    await expect(
      shared
        .getByRole('region', { name: '대출 계산 결과' })
        .getByText('매월 상환금액', { exact: true })
        .locator('..')
    ).toContainText('₩449,045');
  });

  test('직접 입력한 기간은 50년을 넘지 않고, 1개월 대출은 그래프 없이 표로 보여 준다', async ({
    page,
  }) => {
    await page.goto('/tools/loan-calculator');
    await fillLoan(page, { principal: '100000000', rate: '3.5', years: '70' });
    const term = page.getByPlaceholder('상환 기간을 입력하세요');
    await term.blur();
    await expect(term).toHaveValue('50');

    await page.getByLabel('월', { exact: true }).click();
    await term.fill('1');
    await page.getByRole('button', { name: '계산하기' }).click();
    await expect(
      page.getByRole('region', { name: '상환 방법 비교' })
    ).toBeVisible();
    await expect(page.getByRole('group', { name: '그래프 종류' })).toHaveCount(
      0
    );
  });

  test('기간 단위를 바꿔도 23개월이 그대로 남고, 입력마다 이름이 있다', async ({
    page,
  }) => {
    await page.goto('/tools/loan-calculator');
    await expect(
      page.getByRole('textbox', { name: '대출 원금' })
    ).toBeVisible();
    await expect(
      page.getByRole('spinbutton', { name: '연 이자율' })
    ).toBeVisible();

    const term = page.getByRole('spinbutton', { name: '상환 기간' });
    await page.getByLabel('월', { exact: true }).click();
    await term.fill('23');
    await page.getByLabel('년', { exact: true }).click();
    await expect(term).toHaveValue('1');
    await expect(term).toHaveAccessibleDescription(/총 23개월로 계산해요/);
    await page.getByLabel('월', { exact: true }).click();
    await expect(term).toHaveValue('23');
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
