import { expect, test } from '@playwright/test';
import { chooseSelectOption } from '../../support/radix-select';

test('모바일에서 입력한 주택구입 대출 조건을 상품별로 확인한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools/purchase-policy-loan-eligibility', {
    waitUntil: 'domcontentloaded',
  });

  await page.getByLabel('신청 기준일').fill('2026-12-26');
  await page.getByLabel('신청인 만 나이').fill('35');
  await chooseSelectOption(page, page.getByLabel('신청인 세대주 유형'), 'head');
  await chooseSelectOption(page, page.getByLabel('혼인 상태'), 'married');
  await page.getByLabel('미성년 자녀 수').fill('0');
  await chooseSelectOption(page, page.getByLabel('생애최초 주택구입'), 'no');
  await page.getByLabel('부부합산 연소득 (원)').fill('60000001');
  await page.getByLabel('부부합산 순자산 (원)').fill('511000000');
  await page.getByLabel('세대 전체 보유 주택 수').fill('0');
  await page.getByLabel('본인·배우자 보유 주택 수').fill('0');
  const highestPrice = page.getByLabel('시세·평가액·매매가 중 최고액 (원)');
  await highestPrice.fill('550000000');
  await highestPrice.press('Tab');
  const submit = page.getByRole('button', { name: '상품별 조건 확인' });
  await expect(submit).toBeFocused();
  await submit.press('Enter');

  const result = page.getByRole('region', { name: '상품별 판정' });
  await expect(result).toBeFocused();
  await expect(result.getByRole('heading', { level: 3 })).toHaveText([
    '내집마련 디딤돌대출',
    '신생아 특례 디딤돌대출',
    '보금자리론',
  ]);
  const didimdol = result.getByRole('table', {
    name: '내집마련 디딤돌대출 조건표',
  });
  await expect(didimdol.getByRole('row', { name: /연소득/ })).toContainText(
    '미충족'
  );
  await expect(didimdol.getByRole('row', { name: /순자산/ })).toContainText(
    '충족'
  );
  await expect(
    didimdol.getByRole('row', { name: /주택 평가액/ })
  ).toContainText('확인 필요');
  await expect(
    result.getByRole('link', { name: '보금자리론 공식 신청 안내' })
  ).toHaveAttribute('href', 'https://bank.hf.go.kr/IBMN01M002');
  await expect(
    result.getByRole('link', { name: '주담대 한도 계산기' })
  ).toHaveAttribute('href', '/tools/mortgage-limit-calculator');
  await expect(page).toHaveURL(/\/tools\/purchase-policy-loan-eligibility$/);
  const main = page.locator('main').filter({ has: result }).last();
  expect(await main.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(390);
});

test('새해에 열면 오늘 날짜와 2027년 순자산 기준으로 판정하고 12월로 바꾸면 종전 기준을 적용한다', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-01-02T00:30:00+09:00'));
  await page.goto('/tools/purchase-policy-loan-eligibility', {
    waitUntil: 'domcontentloaded',
  });

  const applicationDate = page.getByLabel('신청 기준일');
  await expect(applicationDate).toHaveValue('2027-01-02');
  await page.getByLabel('부부합산 순자산 (원)').fill('520000000');
  const submit = page.getByRole('button', { name: '상품별 조건 확인' });
  await submit.click();

  const assets = page
    .getByRole('table', { name: '내집마련 디딤돌대출 조건표' })
    .getByRole('row', { name: /순자산/ });
  await expect(assets).toContainText('5억 3,900만원 이하 기준에 맞아요.');

  await applicationDate.fill('2026-12-31');
  await submit.click();
  await expect(assets).toContainText('5억 1,100만원 이하 기준을 초과해요.');
});
