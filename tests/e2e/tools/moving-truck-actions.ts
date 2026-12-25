import { expect, type Page } from '@playwright/test';

export const PATH = '/tools/moving-truck-calculator';

/** 저장한 목록을 읽고 입력을 받을 수 있을 때까지 기다린다. */
export async function waitUntilReady(page: Page) {
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

export async function openCalculator(page: Page) {
  await page.goto(PATH);
  await waitUntilReady(page);
}

/** 규격이 여럿인 품목은 규격까지 골라 담고 품목 목록으로 돌아온다. */
export async function addVariant(page: Page, item: string, variant: RegExp) {
  await page
    .getByRole('button', { name: `${item} 규격 고르기`, exact: true })
    .click();
  await page.getByRole('button', { name: variant }).click();
  await page.getByRole('button', { name: '품목 목록으로 돌아가기' }).click();
}

export const addSofa = (page: Page) =>
  addVariant(page, '소파', /^3인용 .*KIVIK.* 담기$/);
export const addTvStand = (page: Page) =>
  addVariant(page, '거실장', /^폭 180cm .* 담기$/);
export const addDrawers = (page: Page) =>
  addVariant(page, '서랍장', /STORKLINTA.* 담기$/);

/** 담은 짐의 이름을 눌러 수정·삭제와 운송 버튼을 펼친다. */
export async function openRow(page: Page, label: string) {
  await page
    .getByRole('button', { name: `${label} 자세히`, exact: true })
    .click();
}

/** 한 대는 바로 고르고, 여러 대는 조합 목록에서 고른다. */
export async function pickTruck(page: Page, label: string) {
  const trucks = page.getByRole('group', { name: '다른 트럭과 비교' });
  if (/\+|대$/.test(label)) {
    await trucks.getByRole('button', { name: /^여러 대/ }).click();
    await page
      .getByRole('dialog', { name: '여러 대 조합' })
      .getByRole('button')
      .filter({ hasText: label })
      .click();
  } else
    await trucks.getByRole('button').filter({ hasText: label }).first().click();
}
