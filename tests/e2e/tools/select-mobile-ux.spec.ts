import { expect, test } from '@playwright/test';

test('모바일에서 긴 지역 셀렉트 목록은 높이가 제한되고 뒤로가기 시 페이지 이동 대신 셀렉트만 닫힌다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools');
  await page.goto('/tools/mortgage-limit-calculator');

  await page.locator('#mortgage-region-sido').click();
  await page.getByRole('option', { name: '경기도', exact: true }).click();

  await page.locator('#mortgage-region-district').click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();

  const box = await listbox.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeLessThanOrEqual(422);

  await page.goBack();

  await expect(listbox).toBeHidden();
  await expect(page).toHaveURL(/\/tools\/mortgage-limit-calculator$/);
});
