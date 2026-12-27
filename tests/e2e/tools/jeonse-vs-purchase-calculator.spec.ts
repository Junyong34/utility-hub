import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/jeonse-vs-purchase-calculator';

async function fillAmounts(page: Page) {
  const form = page.getByRole('group', {
    name: '전세와 매매 비용 비교 입력',
  });
  await expect(form).toBeEnabled();
  await page.getByLabel('매매가 (원)', { exact: true }).fill('700000000');
  await page.getByLabel('전세 보증금 (원)').fill('420000000');
  await page.getByLabel('쓸 수 있는 현금 (원)').fill('300000000');
}

test('거주 기간과 집값 조건을 바꾸면 비교 결과가 달라지고 금액은 주소에 남지 않는다', async ({
  page,
}) => {
  await page.goto(PATH);
  await fillAmounts(page);
  await page.getByRole('button', { name: '비용 비교하기' }).click();

  const result = page.getByRole('region', { name: '비용 비교 결과' });
  const rate = result.getByTestId('break-even-rate');
  const summary = result.getByTestId('cost-summary');
  await expect(rate).toHaveText('연 2.6%');
  await expect(summary).toHaveText(
    '10년 뒤 나오면 전세 쪽 비용이 1억 9,705만원 적게 계산돼요.'
  );
  await expect(result).toContainText('집값을 예측하지 않아요');

  const growth = result.getByRole('slider', { name: '집값이 해마다' });
  for (let step = 0; step < 6; step += 1) await growth.press('ArrowRight');
  await expect(summary).toContainText('매매 쪽 비용이');
  await expect(rate).toHaveText('연 2.6%');

  const stay = result.getByRole('slider', { name: '거주 기간' });
  for (let step = 0; step < 6; step += 1) await stay.press('ArrowLeft');
  await expect(rate).toHaveText('연 3.1%');
  await expect(summary).toContainText('4년 뒤');

  expect(new URL(page.url()).search).toBe('');
});

test('대출 한도보다 현금이 모자라면 비교 대신 부족한 금액을 알려준다', async ({
  page,
}) => {
  await page.goto(PATH);
  await fillAmounts(page);
  await page.getByRole('radio', { name: '규제지역', exact: true }).click();
  await page.getByRole('button', { name: '비용 비교하기' }).click();

  const result = page.getByRole('region', { name: '비용 비교 결과' });
  await expect(
    result.getByRole('heading', {
      name: '이 집을 사려면 현금이 1억 3,856만원 더 필요해요',
    })
  ).toBeVisible();
  await expect(result.getByRole('slider')).toHaveCount(0);
  expect(new URL(page.url()).search).toBe('');
});
