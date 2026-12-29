import { expect, test } from '@playwright/test';

test('시간 범위의 물결표가 본문에서 취소선으로 바뀌지 않는다', async ({
  page,
}) => {
  await page.goto('/blog/parenting/incheon-moonlight-childrens-hospital-guide');

  await expect(page.locator('.prose')).toContainText(
    '평일 9~19시, 토·일 9~14시'
  );
  await expect(page.locator('.prose del')).toHaveCount(0);
});
