import { expect, test, type Page } from '@playwright/test';

const PATH = '/tools/mortgage-refinance-calculator';

async function fillLoan(page: Page, newRate: string) {
  await page.clock.setFixedTime('2026-12-27T03:00:00Z');
  await page.goto(PATH);
  const form = page.getByRole('group', { name: '갈아타기 조건 입력' });
  await expect(form).toBeEnabled();
  await page.getByLabel('지금 금리').fill('4.98');
  await page.getByLabel('제안받은 금리').fill(newRate);
  await page.getByLabel('남은 대출금').fill('300000000');
  await page.getByLabel('대출받은 날').fill('2025-12-27');
  await page.getByLabel('중도상환수수료율').fill('0.55');
}

test('수수료 없이 갚는 한도와 비교 기간을 바꾸면 결과가 달라지고 금액은 주소에 남지 않는다', async ({
  page,
}) => {
  await fillLoan(page, '4.48');

  const result = page.getByRole('region', { name: '갈아타기 비교 결과' });
  const recovery = result.getByTestId('recovery');
  const verdict = result.getByTestId('verdict');
  await expect(recovery).toHaveText('1년 2개월 걸려요');
  await expect(result).toContainText('569만원 적어요');

  await page
    .getByRole('radiogroup', { name: '수수료 없이 갚는 한도' })
    .or(page.getByRole('group', { name: '수수료 없이 갚는 한도' }))
    .getByRole('radio', { name: '30%' })
    .click();
  await expect(recovery).toHaveText('1년 걸려요');
  await expect(result).toContainText('603만원 적어요');
  await expect(verdict).toContainText('지금 갈아타는 쪽이 가장 적게');

  const period = result.getByRole('slider', { name: '비교할 기간' });
  await period.press('Home');
  await expect(period).toHaveAttribute('aria-valuetext', '1년');
  await expect(verdict).toContainText('차이가 50만원보다 작아요');

  expect(new URL(page.url()).search).toBe('');

  await page.reload();
  await expect(page.getByLabel('남은 대출금')).toHaveValue('300,000,000');
  await expect(recovery).toHaveText('1년 걸려요');
});

test('새 금리가 더 높으면 비용을 돌려받지 못한다고 알려준다', async ({
  page,
}) => {
  await fillLoan(page, '5.2');

  const result = page.getByRole('region', { name: '갈아타기 비교 결과' });
  await expect(result.getByTestId('recovery')).toHaveText(
    '10년 안에 돌려받지 못해요'
  );
  await expect(result.getByTestId('verdict')).toContainText('유지하는 쪽');
});
