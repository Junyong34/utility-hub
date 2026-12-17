import { expect, type Page } from '@playwright/test';

/** 매수 자금 리포트의 접힌 상세 영역을 펼친다. 이미 펼쳐져 있으면 그대로 둔다. */
export async function openReportSection(
  page: Page,
  title: string
): Promise<void> {
  const toggle = page
    .getByRole('button', { name: title })
    .and(page.locator('[aria-expanded]'));
  if ((await toggle.getAttribute('aria-expanded')) === 'false') {
    await toggle.click();
  }
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

/** 현재 입력 단계의 선택 입력을 펼친다. 이미 펼쳐져 있으면 그대로 둔다. */
export async function openMoreInputs(page: Page): Promise<void> {
  const toggle = page.getByRole('button', { name: /더 정확하게 계산하기/ });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') {
    await toggle.click();
  }
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}
