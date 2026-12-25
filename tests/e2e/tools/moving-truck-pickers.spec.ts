import { expect, test, type Page } from '@playwright/test';

async function openCalculator(page: Page) {
  await page.goto('/tools/moving-truck-calculator');
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}
const getPicker = (page: Page) =>
  page.getByRole('dialog', { name: '그림 보고 짐 고르기' });
const getTray = (page: Page) =>
  page.getByRole('dialog', { name: '담은 짐', exact: true });

for (const width of [360, 1280]) {
  test(`그림에서 여러 짐을 이어 담고 새로고침해도 그대로다 (${width}px)`, async ({
    page,
  }) => {
    const images: string[] = [];
    page.on('request', request => {
      if (request.url().includes('/images/moving-truck/'))
        images.push(request.url());
    });
    await page.setViewportSize({ width, height: 800 });
    await openCalculator(page);
    expect(images).toEqual([]);

    const opener = page
      .getByRole('group', { name: '우리 집 짐' })
      .getByRole('button', { name: '그림 보고 고르기' });
    await opener.click();
    const picker = getPicker(page);
    await expect(picker.locator('img').first()).toBeVisible();
    // 화면 밖 이미지는 아직 받지 않는다.
    expect(new Set(images).size).toBeLessThan(80);

    await picker.getByRole('button', { name: '안방', exact: true }).click();
    await picker
      .getByRole('button', { name: '냉난방·공기', exact: true })
      .click();
    await expect(
      picker.getByRole('region', { name: '짐 그림 목록' }).getByRole('listitem')
    ).toHaveCount(1);

    await picker.getByRole('searchbox').fill('소파');
    await picker.getByRole('button', { name: /^소파 거실/ }).click();
    await picker.getByRole('button', { name: /^150cm 2인용/ }).click();
    await picker.getByRole('textbox', { name: /^가로/ }).fill('155');
    await picker.getByRole('button', { name: '수량 늘리기' }).click();
    await picker.getByRole('button', { name: '2개 담기' }).click();
    await expect(picker.getByRole('status')).toHaveText('소파 2개를 담았어요.');

    await picker.getByRole('searchbox').fill('러그');
    await picker.getByRole('button', { name: /^러그 거실/ }).click();
    await expect(picker.getByText('예시 규격', { exact: true })).toHaveCount(0);
    await picker.getByRole('button', { name: '1개 담기' }).click();
    await picker.getByRole('button', { name: '담은 짐 3개' }).click();
    const tray = getTray(page);
    await expect(tray.getByRole('list', { name: '담은 짐' })).toContainText(
      '155 × 88 × 82cm'
    );

    await tray.getByRole('button', { name: '완료' }).click();
    await expect(tray).toBeHidden();
    await expect(opener).toBeFocused();

    await page.reload();
    await expect(page.locator('[data-ready="true"]')).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: '거실 소파 수량' })
    ).toHaveValue('2');
    await expect(
      page.getByRole('textbox', { name: '거실 러그 수량' })
    ).toHaveValue('1');
  });
}

test('브랜드로 찾은 제품을 그림으로 고르면 그 크기로 담긴다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  await page.getByRole('button', { name: '그림 보고 고르기' }).first().click();
  const picker = getPicker(page);
  await picker.getByRole('searchbox').fill('에쎄');
  await picker.getByRole('button', { name: /^소파 / }).click();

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
  await expect(picker.getByRole('status')).toHaveText('소파 1개를 담았어요.');
});

test('휴대폰에서 뒤로 가기와 Esc는 크기 화면에서 고르던 그림으로 돌아온다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openCalculator(page);
  await page.getByRole('button', { name: '그림 보고 고르기' }).click();
  const picker = getPicker(page);
  const card = picker.getByRole('button', { name: /^TV 거실/ });

  await card.click();
  await expect(picker.getByRole('heading', { name: 'TV' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(card).toBeFocused();

  await card.press('Enter');
  await expect(card).toBeHidden();
  await page.goBack();
  await expect(card).toBeFocused();
  await page.goBack();
  await expect(picker).toBeHidden();
  await expect(page).toHaveURL(/moving-truck-calculator/);
});

test('담은 짐 화면은 필터 없이 목록만 보여주고 고르던 화면으로 돌아온다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  await page.getByRole('button', { name: '그림 보고 고르기' }).first().click();
  const picker = getPicker(page);
  const tray = getTray(page);
  for (const name of ['러그', '소파']) {
    await picker.getByRole('searchbox').fill(name);
    await picker
      .getByRole('button', { name: new RegExp(`^${name} 거실`) })
      .click();
    await picker.getByRole('button', { name: '1개 담기' }).click();
  }

  await picker.getByRole('button', { name: '담은 짐 2개' }).click();
  await expect(tray.getByRole('heading', { name: '담은 짐' })).toBeFocused();
  await expect(tray.getByRole('searchbox')).toBeHidden();
  await expect(tray.getByRole('group', { name: '공간' })).toBeHidden();
  await expect(tray.getByRole('group', { name: '종류' })).toBeHidden();
  // 넓은 화면에서는 한 줄에 두 개씩 놓인다.
  const rows = tray
    .getByRole('list', { name: '담은 짐' })
    .getByRole('listitem');
  const [first, second] = await Promise.all([
    rows.nth(0).boundingBox(),
    rows.nth(1).boundingBox(),
  ]);
  expect(second!.y).toBe(first!.y);

  await page.goBack();
  await expect(picker.getByRole('searchbox')).toHaveValue('소파');
  await picker.getByRole('button', { name: '담은 짐 2개' }).click();
  await page.keyboard.press('Escape');
  await expect(picker).toBeVisible();

  await picker.getByRole('button', { name: '담은 짐 2개' }).click();
  await tray.getByRole('button', { name: /러그 삭제$/ }).click();
  await tray.getByRole('button', { name: /소파 삭제$/ }).click();
  await expect(
    picker.getByRole('button', { name: '담은 짐 0개' })
  ).toBeFocused();
});

test('무게까지 입력하는 창을 겹쳐 담아도 고르던 창으로 돌아온다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openCalculator(page);
  await page.getByRole('button', { name: '그림 보고 고르기' }).first().click();
  const picker = getPicker(page);
  await picker.getByRole('button', { name: /^모니터 / }).click();
  await picker.getByRole('button', { name: '1개 담기' }).click();
  await expect(picker.getByRole('textbox', { name: /^가로/ })).toBeFocused();

  await picker.getByRole('button', { name: '무게·자세 더 입력하기' }).click();
  const editor = page.getByRole('dialog', { name: '모니터 담기' });
  await editor.getByRole('button', { name: '나중에 측정' }).click();
  await expect(editor).toBeHidden();
  await expect(picker).toBeVisible();
  await expect(
    picker.getByRole('button', { name: '무게·자세 더 입력하기' })
  ).toBeFocused();
});

test('자동 추천과 직접 고른 차량을 구분하고 보기만 바꾸면 고른 차량은 그대로다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCalculator(page);
  await page.getByRole('button', { name: '거실장 규격 고르기' }).click();
  await page.getByRole('button', { name: /^폭 180cm .* 담기$/ }).click();

  const stage = page.getByRole('region', { name: '적재함 보기' });
  const trucks = stage.getByRole('group', { name: '실어 볼 차량' });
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
