import { expect, test } from '@playwright/test';

test.describe('/tools/savings-calculator', () => {
  test('예금과 적금의 세후 총 수령액을 계산한다', async ({ page }) => {
    await page.goto('/tools/savings-calculator');

    await page.getByPlaceholder('예치금액을 입력하세요').fill('10000000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('3.5');
    await page.getByLabel('월', { exact: true }).click();
    await page.getByPlaceholder('기간을 입력하세요').fill('12');
    await page.getByRole('button', { name: '계산하기' }).click();

    const depositDialog = page.getByRole('dialog', {
      name: '월별 이자 상세',
    });
    await expect(
      depositDialog.getByText('총 수령액', { exact: true }).locator('..')
    ).toContainText('₩10,296,100');
    await depositDialog.getByRole('button', { name: '닫기' }).click();

    await page.getByRole('tab', { name: '적금 계산기' }).click();
    await page.getByPlaceholder('월 납입금액을 입력하세요').fill('500000');
    await page.getByPlaceholder('이자율을 입력하세요').fill('4');
    await page.getByLabel('월', { exact: true }).click();
    await page.getByPlaceholder('기간을 입력하세요').fill('24');
    await page.getByRole('button', { name: '계산하기' }).click();

    const installmentDialog = page.getByRole('dialog', {
      name: '월별 적립 상세',
    });
    await expect(
      installmentDialog.getByText('총 수령액', { exact: true }).locator('..')
    ).toContainText('₩12,423,000');
  });

  for (const { tab, amount, period } of [
    { tab: '예금 계산기', amount: '예치금액', period: '예금 기간' },
    { tab: '적금 계산기', amount: '월 납입금액', period: '적립 기간' },
  ]) {
    test(`${tab}는 기간 단위를 바꿔도 23개월이 그대로 남고, 입력마다 이름이 있다`, async ({
      page,
    }) => {
      await page.goto('/tools/savings-calculator');
      await page.getByRole('tab', { name: tab }).click();
      await expect(page.getByRole('textbox', { name: amount })).toBeVisible();
      await expect(
        page.getByRole('spinbutton', { name: '연 이자율' })
      ).toBeVisible();

      const term = page.getByRole('spinbutton', { name: period });
      await page.getByLabel('월', { exact: true }).click();
      await term.fill('23');
      await page.getByLabel('년', { exact: true }).click();
      await expect(term).toHaveValue('1');
      await expect(term).toHaveAccessibleDescription(/총 23개월로 계산해요/);
      await page.getByLabel('월', { exact: true }).click();
      await expect(term).toHaveValue('23');
    });
  }
});
