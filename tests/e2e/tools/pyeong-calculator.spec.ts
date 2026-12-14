import { expect, test } from '@playwright/test';

test.describe('/tools/pyeong-calculator', () => {
  test('입력한 전용·공급면적 결과를 공유 링크로 새 탭에서 그대로 복원한다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/pyeong-calculator');

    const result = page.getByTestId('pyeong-result');
    await expect(result).toContainText('약 25.4평');

    await page.getByLabel('전용면적 (㎡)').fill('59');
    await expect(result).toContainText('전용 59㎡는');
    await expect(result).toContainText('약 17.8평');

    await page.getByLabel('공급면적 (㎡)').fill('80');
    const comparison = page.getByTestId('supply-comparison');
    await expect(comparison).toContainText('17.8평');
    await expect(comparison).toContainText('24.2평형');

    await expect(page).toHaveURL(
      url => !url.searchParams.has('area') && !url.searchParams.has('supply')
    );

    await page.getByRole('button', { name: '결과 링크 복사' }).click();
    await expect(
      page.getByRole('button', { name: /링크 복사됨/ })
    ).toBeVisible();
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    const parsed = new URL(sharedUrl);
    expect(parsed.searchParams.get('share')).toBe('1');
    expect(parsed.searchParams.get('area')).toBe('59');
    expect(parsed.searchParams.get('supply')).toBe('80');

    const restored = await context.newPage();
    await restored.goto(sharedUrl);

    await expect(restored.getByTestId('share-preview-banner')).toBeVisible();
    await expect(restored.getByLabel('전용면적 (㎡)')).toHaveValue('59');
    await expect(restored.getByLabel('공급면적 (㎡)')).toHaveValue('80');
    await expect(restored.getByTestId('pyeong-result')).toContainText(
      '약 17.8평'
    );
    await expect(restored.getByTestId('supply-comparison')).toContainText(
      '24.2평형'
    );
    await restored.close();
  });

  test('평 → ㎡ 방향으로 바꾼 결과와 기존 키 공유 링크를 복원한다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/pyeong-calculator');

    await page.getByRole('radio', { name: '평 → ㎡' }).click();
    await page.getByLabel('면적 (평)').fill('25');
    await expect(page.getByTestId('pyeong-result')).toContainText('약 82.6㎡');

    await page.getByRole('button', { name: '결과 링크 복사' }).click();
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    const restored = await context.newPage();
    await restored.goto(sharedUrl);

    await expect(restored.getByLabel('면적 (평)')).toHaveValue('25');
    await expect(restored.getByTestId('pyeong-result')).toContainText(
      '약 82.6㎡'
    );
    await restored.close();

    // 기존 키로 발급된 과거 공유 링크 예제도 그대로 복원된다.
    await page.goto('/tools/pyeong-calculator?unit=pyeong&area=25');
    await expect(page.getByTestId('share-preview-banner')).toBeVisible();
    await expect(page.getByLabel('면적 (평)')).toHaveValue('25');
    await expect(page.getByTestId('pyeong-result')).toContainText('약 82.6㎡');
  });
});
