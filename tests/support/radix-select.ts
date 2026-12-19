import { expect, type Locator, type Page } from '@playwright/test';

export async function chooseSelectOption(
  page: Page,
  trigger: Locator,
  option: string | { name: string }
): Promise<void> {
  await trigger.click();
  const item =
    typeof option === 'string'
      ? page.locator(`[role="option"][data-option-value="${option}"]`)
      : page.getByRole('option', { name: option.name, exact: true });
  await item.click();
  await page.locator('[role="listbox"]').waitFor({ state: 'detached' });
  // Radix는 목록을 제거한 뒤 별도 작업에서 트리거로 초점을 돌린다.
  await expect(trigger).toBeFocused();
}
