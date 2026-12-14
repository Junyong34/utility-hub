import type { Locator, Page } from '@playwright/test';

export async function chooseSelectOption(
  page: Page,
  trigger: Locator,
  value: string
): Promise<void> {
  await trigger.click();
  await page.locator(`[role="option"][data-option-value="${value}"]`).click();
  await page.locator('[role="listbox"]').waitFor({ state: 'detached' });
}
