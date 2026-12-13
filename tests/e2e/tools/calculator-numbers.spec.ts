import { expect, test, type Locator } from '@playwright/test';

async function retype(field: Locator, value: string) {
  await field.focus();
  await field.selectText();
  await field.press('Backspace');
  await expect(field).toHaveValue('');
  await field.pressSequentially(value);
  await expect(field).toHaveValue(value);
  await field.press('Tab');
  await expect(field).toHaveValue(value);
}

test('주담대 금리와 대출 기간을 지우고 한 글자씩 다시 쓸 수 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/mortgage-limit-calculator');
  const rate = page.getByLabel('예상 대출 금리', { exact: true });
  await retype(rate, '4.7');
  await rate.clear();
  await rate.press('Tab');
  await expect(rate).toHaveValue('4.7');
  await retype(rate, '0.75');
  await retype(rate, '0');
  await retype(page.getByLabel('대출 기간', { exact: true }), '240');
  await retype(page.getByLabel('적용 LTV 비율', { exact: true }), '65');
  await expect(page.getByTestId('applied-ltv-badge')).toContainText('65%');
  await page
    .getByRole('radio', { name: '정책대출 (LTV 80% · DTI 60%)' })
    .click();
  await retype(page.getByLabel('DTI 한도 비율', { exact: true }), '45');
  await page.getByRole('button', { name: 'DTI 40%', exact: true }).click();
  await expect(page.getByLabel('DTI 한도 비율', { exact: true })).toHaveValue(
    '40'
  );
});

test('DSR 신규 대출 금리와 만기는 삭제 후 새 값 그대로 표시된다', async ({
  page,
}) => {
  await page.goto('/tools/dsr-calculator');
  await retype(page.getByLabel('실제 금리', { exact: true }), '4.7');
  await retype(page.getByLabel('남은 만기', { exact: true }), '180');
  await page.getByRole('button', { name: '보유 대출 추가' }).click();
  await retype(page.getByLabel('실제 금리', { exact: true }).first(), '3.25');
  await expect(
    page.getByLabel('실제 금리', { exact: true }).last()
  ).toHaveValue('4.7');
});

for (const id of ['loan-calculator', 'savings-calculator']) {
  test(id + ' 이자율을 다시 쓰고 0%로 변경할 수 있다', async ({ page }) => {
    await page.goto('/tools/' + id);
    const rate = page.getByPlaceholder('이자율을 입력하세요');
    await rate.fill('5');
    await retype(rate, '4.7');
    await retype(rate, '0');
    await retype(rate, '0.1');
    if (id === 'loan-calculator') {
      await page.getByRole('tab', { name: '중도상환 수수료' }).click();
      await retype(page.getByPlaceholder('수수료율을 입력하세요'), '1.25');
    } else {
      await page.getByRole('tab', { name: '적금 계산기' }).click();
      await retype(page.getByPlaceholder('이자율을 입력하세요'), '4.7');
    }
  });
}

test('주택 구입 비용에서 금액과 예비비 비율을 삭제 후 다시 입력한다', async ({
  page,
}) => {
  await page.goto('/tools/home-buying-funds-calculator');
  const field = page.getByLabel('매매가', { exact: true });
  await field.fill('150000000');
  await field.clear();
  await expect(field).toHaveValue('');
  await field.pressSequentially('50000000');
  await expect(field).toHaveValue('50,000,000');
  await page.getByRole('button', { name: /고급 옵션/ }).click();
  await retype(page.getByLabel('예비비 비율 입력'), '4.7');
});
