import { expect, test } from '@playwright/test';

test.describe('/tools/pyeong-calculator', () => {
  test('입력한 전용·공급면적 결과를 공유 링크로 그대로 복원한다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/pyeong-calculator', {
      waitUntil: 'domcontentloaded',
    });

    const result = page.getByTestId('pyeong-result');
    await expect(result).toContainText('약 25.4평');

    await page.getByLabel('전용면적 (㎡)').fill('59');
    await expect(result).toContainText('전용 59㎡는');
    await expect(result).toContainText('약 17.8평');

    await page.getByLabel('공급면적 (㎡)').fill('80');
    const comparison = page.getByTestId('supply-comparison');
    await expect(comparison).toContainText('17.8평');
    await expect(comparison).toContainText('24.2평형');

    await expect(page).toHaveURL(/area=59/);
    await expect(page).toHaveURL(/supply=80/);

    await page.getByRole('button', { name: '결과 링크 복사' }).click();
    await expect(
      page.getByRole('button', { name: '링크 복사됨' })
    ).toBeVisible();
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    expect(sharedUrl).toBe(page.url());

    const restored = await context.newPage();
    await restored.goto(sharedUrl, { waitUntil: 'domcontentloaded' });

    await expect(restored.getByLabel('전용면적 (㎡)')).toHaveValue('59');
    await expect(restored.getByLabel('공급면적 (㎡)')).toHaveValue('80');
    await expect(restored.getByTestId('pyeong-result')).toContainText(
      '약 17.8평'
    );
    await expect(restored.getByTestId('supply-comparison')).toContainText(
      '24.2평형'
    );
  });

  test('평 → ㎡ 방향으로 바꾼 결과도 링크로 복원한다', async ({ page }) => {
    await page.goto('/tools/pyeong-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await page.getByRole('radio', { name: '평 → ㎡' }).click();
    await page.getByLabel('면적 (평)').fill('25');
    await expect(page.getByTestId('pyeong-result')).toContainText('약 82.6㎡');
    await expect(page).toHaveURL(/unit=pyeong/);
    await expect(page).toHaveURL(/area=25/);

    await page.goto(page.url(), { waitUntil: 'domcontentloaded' });

    await expect(page.getByLabel('면적 (평)')).toHaveValue('25');
    await expect(page.getByTestId('pyeong-result')).toContainText('약 82.6㎡');
  });
});
