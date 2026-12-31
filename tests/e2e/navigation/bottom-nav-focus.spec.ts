import { expect, test } from '@playwright/test';

/** Tab으로 옮긴 포커스가 고정된 하단 메뉴 뒤에 숨은 항목을 모은다. */
const TAB_COUNT = 45;

test.describe('모바일 하단 메뉴와 키보드 포커스', () => {
  for (const path of [
    '/',
    '/home-buying',
    '/home-buying/apartments',
    '/moving',
  ]) {
    test(`320×650의 ${path}에서 Tab으로 옮긴 항목이 하단 메뉴에 가리지 않는다`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 650 });
      await page.goto(path);
      const menu = page.getByRole('navigation', { name: '주 메뉴' });
      await expect(menu).toBeInViewport();
      const menuTop = (await menu.getByRole('list').boundingBox())!.y;

      const covered: string[] = [];
      for (let step = 0; step < TAB_COUNT; step++) {
        await page.keyboard.press('Tab');
        const focused = await page.evaluate(() => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          if (element.closest('[data-site-bottom-nav], .sr-only')) return null;
          const { bottom } = element.getBoundingClientRect();
          return { name: element.textContent?.trim() || element.id, bottom };
        });
        if (focused && focused.bottom > menuTop) covered.push(focused.name);
      }

      expect(covered).toEqual([]);
    });
  }
});
