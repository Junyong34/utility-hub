import { expect, test, type Page } from '@playwright/test';

const PLANNER_STORAGE_KEY = 'zento:move-in-planner';

test.use({ viewport: { width: 390, height: 844 } });

function shortcuts(page: Page) {
  return page.getByRole('navigation', { name: '주제 바로가기' });
}

async function clearPlannerStorage(page: Page) {
  await page.goto('/');
  await page.evaluate(
    key => window.localStorage.removeItem(key),
    PLANNER_STORAGE_KEY
  );
}

test.describe('주거·생활비 홈', () => {
  test('세 주제 바로가기가 각각 매매·금리·이사 화면으로 이동한다', async ({
    page,
  }) => {
    const destinations = [
      { name: /매매 준비/, path: '/home-buying' },
      { name: /주택담보대출 금리/, path: '/mortgage-rates' },
      { name: /입주·이사 준비/, path: '/moving' },
    ];

    for (const { name, path } of destinations) {
      await page.goto('/');
      await shortcuts(page).getByRole('link', { name }).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }
  });

  test('금리 요약은 예시 데이터일 때 그 사실을 함께 보여준다', async ({
    page,
  }) => {
    await page.goto('/');

    const rateSummary = page.getByRole('region', { name: '오늘의 금리 지표' });
    await expect(rateSummary).toBeVisible();
    await expect(
      rateSummary.getByText('예시 데이터', { exact: true })
    ).toBeVisible();
    await expect(rateSummary.getByText('금융채 6개월')).toBeVisible();
    await expect(rateSummary.getByText('금융채 5년')).toBeVisible();
  });

  test('플래너 이어서 하기 카드는 플래너에 입력한 뒤에만 나타난다', async ({
    page,
  }) => {
    await clearPlannerStorage(page);
    const resumeCard = page.getByRole('region', {
      name: '내 입주·이사 플래너 이어서 하기',
    });

    await page.goto('/');
    await expect(
      page.getByRole('region', { name: '오늘의 금리 지표' })
    ).toBeVisible();
    await expect(resumeCard).toHaveCount(0);

    // 플래너를 열기만 하고 입력하지 않으면 여전히 카드가 없다.
    await page.goto('/tools/move-in-planner');
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.goto('/');
    await expect(
      page.getByRole('region', { name: '오늘의 금리 지표' })
    ).toBeVisible();
    await expect(resumeCard).toHaveCount(0);

    await page.goto('/tools/move-in-planner');
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.getByLabel('동·호 (선택)').fill('101동 1001호');
    await expect
      .poll(() =>
        page.evaluate(
          key => window.localStorage.getItem(key) ?? '',
          PLANNER_STORAGE_KEY
        )
      )
      .toContain('101동 1001호');

    await page.goto('/');
    await expect(resumeCard).toBeVisible();
    await resumeCard.getByRole('link', { name: '내 플래너 열기' }).click();
    await expect(page).toHaveURL('/tools/move-in-planner');
  });
});
