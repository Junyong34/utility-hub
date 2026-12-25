import { expect, test } from '@playwright/test';
import {
  addTvStand,
  getCard,
  getPicker,
  openAsset,
  openCalculator,
} from './moving-truck-actions';

for (const width of [360, 1280]) {
  test(`카드를 좌우로 넘겨 찾은 짐을 크기를 고쳐 담고 새로고침해도 그대로다 (${width}px)`, async ({
    page,
  }) => {
    const images = new Set<string>();
    page.on('request', request => {
      if (request.url().includes('/images/moving-truck/'))
        images.add(request.url());
    });
    await page.setViewportSize({ width, height: 800 });
    await openCalculator(page);
    const picker = getPicker(page);
    await expect(getCard(page, '소파')).toBeInViewport();
    // 접어 둔 종류의 그림은 받지 않는다.
    expect(images.size).toBeLessThanOrEqual(24);

    const shelf = picker.getByRole('region', { name: /^소파·의자/ });
    const next = shelf.getByRole('button', { name: '소파·의자 다음 짐 보기' });
    const previous = shelf.getByRole('button', {
      name: '소파·의자 이전 짐 보기',
    });
    const last = getCard(page, '바 스툴');
    await expect(last).not.toBeInViewport();
    // 더 넘길 짐이 있는 쪽에만 화살표가 있다.
    await expect(previous).toBeHidden();
    await expect(async () => {
      if (await next.isHidden()) return;
      await next.click({ timeout: 1000 });
      await expect(next).toBeHidden({ timeout: 1000 });
    }).toPass();
    await expect(last).toBeInViewport({ ratio: 1 });
    // 누르던 화살표가 사라져도 초점은 남는다.
    await expect(previous).toBeFocused();

    await last.click();
    await expect(
      picker.getByRole('heading', { name: '바 스툴' })
    ).toBeFocused();
    await picker.getByRole('textbox', { name: /^가로/ }).fill('45');
    await picker.getByRole('button', { name: '수량 늘리기' }).click();
    await picker.getByRole('button', { name: '2개 담기' }).click();
    // 넘기던 자리의 카드로 돌아온다.
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport();
    await expect(last).toContainText('2개 담음');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);

    await page.reload();
    await expect(page.locator('[data-ready="true"]')).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: '주방 바 스툴 수량' })
    ).toHaveValue('2');
    await expect(
      page.getByRole('button', { name: '주방 바 스툴 자세히' })
    ).toContainText('45×');
  });
}

test('마우스로 끌면 카드를 열지 않고 넘기고, 놓은 뒤 누르면 연다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  const picker = getPicker(page);
  const sofa = getCard(page, '소파');
  const last = getCard(page, '바 스툴');
  await expect(sofa).toBeInViewport({ ratio: 1 });
  await expect(last).not.toBeInViewport();

  await expect(async () => {
    const box = await picker
      .getByRole('list', { name: /^소파·의자/ })
      .boundingBox();
    if (!box) throw new Error('카드 줄이 없다');
    const y = box.y + box.height / 3;
    await page.mouse.move(box.x + box.width * 0.7, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.1, y, { steps: 8 });
    await page.mouse.up();
    await expect(last).toBeInViewport({ ratio: 1, timeout: 700 });
  }).toPass();
  await expect(sofa).not.toBeInViewport();
  await expect(
    picker.getByRole('searchbox', { name: '짐 검색' })
  ).toBeVisible();

  await last.click();
  await expect(picker.getByRole('heading', { name: '바 스툴' })).toBeFocused();
});

test('줄 끝의 화살표 위에서 끌기 시작해도 종류와 카드가 넘어간다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  const picker = getPicker(page);
  const kinds = picker.getByRole('group', { name: '종류' });
  const cards = picker.getByRole('list', { name: /^소파·의자/ });
  await expect(getCard(page, '소파')).toBeInViewport({ ratio: 1 });

  for (const rail of [kinds, cards]) {
    const box = await rail.boundingBox();
    if (!box) throw new Error('넘길 줄이 없다');
    const x = box.x + box.width - 20;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 120, y, { steps: 8 });
    // 끄는 만큼만 따라온다. 화살표를 누른 것으로 치지 않는다.
    expect(await rail.evaluate(element => element.scrollLeft)).toBeGreaterThan(
      80
    );
    await page.mouse.up();
  }
  await expect(
    kinds.getByRole('button', { name: '전체', exact: true })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    picker.getByRole('searchbox', { name: '짐 검색' })
  ).toBeVisible();
});

test('종류를 고르거나 전체 보기를 누르면 그 종류의 짐을 한눈에 본다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  const picker = getPicker(page);
  const kinds = picker.getByRole('group', { name: '종류' });

  await picker.getByRole('button', { name: '침대·침구 전체 보기' }).click();
  await expect(
    picker.getByRole('heading', { name: '침대·침구 7' })
  ).toBeFocused();
  await expect(
    kinds.getByRole('button', { name: '침대·침구' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(picker.getByRole('listitem')).toHaveCount(7);

  await picker.getByRole('button', { name: '모든 종류 보기' }).click();
  await expect(picker.getByRole('region', { name: /^주방가전/ })).toHaveCount(
    0
  );
  await picker.getByRole('button', { name: '종류 8개 더 보기' }).click();
  await expect(picker.getByRole('region', { name: /^주방가전/ })).toBeVisible();
  await expect(picker.getByRole('region', { name: /^박스/ })).toBeVisible();
});

test('검색하면 전체 종류에서 찾고, 공간 이름과 박스에 담을 짐도 알려준다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openCalculator(page);
  const picker = getPicker(page);
  const search = picker.getByRole('searchbox', { name: '짐 검색' });

  await search.fill('아이방');
  await expect(getCard(page, '유모차')).toBeVisible();
  await search.fill('밥솥');
  await expect(picker).toContainText('작은 짐은 박스에 담아');
  await picker.getByRole('button', { name: '박스 고르기' }).click();
  await expect(
    picker.getByRole('heading', { name: '박스 고르기' })
  ).toBeFocused();
  await expect(search).toHaveValue('');
});

test('브랜드로 찾은 제품을 고르면 그 크기로 담긴다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  const picker = getPicker(page);
  await picker.getByRole('searchbox').fill('에쎄');
  const card = picker.getByRole('button', { name: /^소파 / });
  await card.click();

  const brands = picker.getByRole('group', { name: '브랜드' });
  await expect(
    brands.getByRole('button', { name: '에싸', exact: true })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(picker.getByRole('button', { name: /자코모 베니/ })).toHaveCount(
    0
  );

  await brands.getByRole('button', { name: '자코모', exact: true }).click();
  const benny = picker.getByRole('button', { name: /자코모 베니/ });
  await benny.click();
  await expect(benny).toHaveAttribute('aria-pressed', 'true');
  await expect(picker.getByRole('textbox', { name: /^가로/ })).toHaveValue(
    '295'
  );
  await picker.getByRole('button', { name: '1개 담기' }).click();
  await expect(card).toContainText('1개 담음');
  await expect(
    page.getByRole('button', { name: '거실 소파 자세히' })
  ).toContainText('295×');
});

test('뒤로 가기와 Esc는 크기 화면에서 누르던 카드로 돌아온다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openCalculator(page);
  const picker = getPicker(page);
  const card = getCard(page, '매트리스');
  const title = picker.getByRole('heading', { name: '매트리스' });

  await card.click();
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(card).toBeFocused();

  await card.press('Enter');
  await expect(card).toBeHidden();
  await page.goBack();
  await expect(card).toBeFocused();
  await expect(page).toHaveURL(/moving-truck-calculator/);
});

test('시작 안내의 버튼은 첫 카드로 옮겨 주고 고르던 종류를 푼다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  await getPicker(page)
    .getByRole('group', { name: '종류' })
    .getByRole('button', { name: '침대·침구' })
    .click();
  await page.getByRole('button', { name: '그림 보고 고르기' }).click();
  await expect(getCard(page, '소파')).toBeFocused();
});

test('무게까지 입력하는 창에서 취소하면 크기 화면으로, 담으면 카드로 돌아온다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  const picker = getPicker(page);
  await openAsset(page, '모니터');
  await picker.getByRole('button', { name: '1개 담기' }).click();
  await expect(picker.getByRole('textbox', { name: /^가로/ })).toBeFocused();

  const details = picker.getByRole('button', { name: '무게·자세 더 입력하기' });
  await details.click();
  const editor = page.getByRole('dialog', { name: '모니터 담기' });
  await editor.getByRole('button', { name: '취소' }).click();
  await expect(details).toBeFocused();

  await details.click();
  await editor.getByLabel(/^가로 \(/).fill('61');
  await editor.getByLabel(/^깊이 \(/).fill('20');
  await editor.getByLabel(/^높이 \(/).fill('46');
  await editor.getByRole('button', { name: '목록에 담기' }).click();
  await expect(getCard(page, '모니터')).toBeFocused();
  await expect(getCard(page, '모니터')).toContainText('1개 담음');
});

test('자동 추천과 직접 고른 차량을 구분하고 보기만 바꾸면 고른 차량은 그대로다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);
  await addTvStand(page);

  const stage = page.getByRole('region', { name: '적재함 보기' });
  const trucks = stage.getByRole('group', { name: '다른 트럭과 비교' });
  const auto = trucks.getByRole('button', { name: /^자동 추천/ });
  const oneTon = trucks.getByRole('button', { name: /^1톤 모두 배치.*추천/ });
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await expect(oneTon).toHaveAttribute('aria-pressed', 'false');

  await oneTon.focus();
  await page.keyboard.press('Enter');
  await expect(oneTon).toHaveAttribute('aria-pressed', 'true');
  await expect(auto).toHaveAttribute('aria-pressed', 'false');

  await trucks.getByRole('button', { name: /^5톤/ }).click();
  await expect(
    stage.getByRole('img', { name: /^5톤 탑차 적재 장면/ })
  ).toBeVisible();

  const groups = trucks.getByRole('button', { name: /^여러 대/ });
  await groups.click();
  await page
    .getByRole('dialog', { name: '여러 대 조합' })
    .getByRole('button', { name: /^5톤\+1톤/ })
    .click();
  await expect(groups).toBeFocused();
  await stage.getByRole('radio', { name: '2번 차 · 1톤 탑차' }).click();
  await expect(
    stage.getByRole('img', { name: /^2번째 차량 · / })
  ).toBeVisible();
  await expect(groups).toContainText('5톤+1톤');

  await page.reload();
  await expect(groups).toContainText('5톤+1톤');
  await auto.click();
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
});
