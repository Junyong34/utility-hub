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

export const getPicker = (page: Page) =>
  page.getByRole('region', { name: '짐 고르기' });

/** 검색해 둔 말은 그대로 두고 이름이 같은 카드를 찾는다. */
export const getCard = (page: Page, item: string) =>
  getPicker(page).getByRole('button', {
    name: new RegExp(`^${item}( (미측정 )?\\d+개( 담음)?)?$`),
  });

/** 종류 칩으로 카드를 펼친 뒤 짐을 고른다. */
export async function openAsset(page: Page, item: string) {
  const card = getCard(page, item);
  if (!(await card.isVisible()))
    await getPicker(page)
      .getByRole('searchbox', { name: '짐 검색' })
      .fill(item);
  await card.click();
  await expect(
    getPicker(page).getByRole('heading', { name: item, exact: true })
  ).toBeFocused();
}

/** 규격을 고르지 않으면 처음 골라 둔 크기로 담는다. */
export async function addVariant(page: Page, item: string, variant?: RegExp) {
  await openAsset(page, item);
  const picker = getPicker(page);
  if (variant) {
    const option = picker.getByRole('button', { name: variant });
    const more = picker.getByRole('button', { name: /개 더 보기$/ });
    if (!(await option.isVisible()) && (await more.isVisible()))
      await more.click();
    await option.click();
  }
  await picker.getByRole('button', { name: '1개 담기' }).click();
  await expect(getCard(page, item)).toBeFocused();
}

/** 크기를 모르거나 무게까지 넣을 짐은 자세한 창을 연다. */
export async function openDetails(page: Page, item: string) {
  await openAsset(page, item);
  await getPicker(page)
    .getByRole('button', { name: '무게·자세 더 입력하기' })
    .click();
  return page.getByRole('dialog', { name: `${item} 담기` });
}

export async function addBox(page: Page, box: RegExp, quantity = 1) {
  const picker = getPicker(page);
  await picker.getByRole('button', { name: box }).click();
  await picker.getByRole('textbox', { name: '수량' }).fill(String(quantity));
  await picker.getByRole('button', { name: `${quantity}개 담기` }).click();
}

export const addSofa = (page: Page) =>
  addVariant(page, '소파', /^3인용 .*KIVIK/);
export const addTvStand = (page: Page) =>
  addVariant(page, '거실장', /^폭 180cm/);
export const addDrawers = (page: Page) =>
  addVariant(page, '서랍장', /STORKLINTA/);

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
