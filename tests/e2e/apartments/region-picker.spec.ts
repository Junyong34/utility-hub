import { test, expect } from '@playwright/test';
import { mockApartmentLiveData } from './live-data';

for (const width of [390, 1280]) {
  test(`${width}px에서 뒤로 가면 지역 선택창만 닫고 검색 조건과 다음 뒤로 가기를 유지한다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/home-buying');
    await page.goto('/home-buying/apartments');
    const query = page.getByRole('searchbox');
    const searchTerm = width === 390 ? '' : '마곡엠밸리';
    if (searchTerm) await query.fill(searchTerm);
    const results = searchTerm
      ? page.getByRole('button', { name: /마곡엠밸리10단지/ })
      : page.getByRole('button', { name: /^목록 \(\d+\)/ });
    await expect(results).toBeVisible();
    const before = await results.innerText();
    const trigger = page.getByRole('button', { name: '지역 선택 서울 강서구' });
    await trigger.click();
    const picker = page.getByRole('dialog', { name: '지역 선택' });
    await expect(picker).toBeVisible();
    if (searchTerm) await picker.getByRole('searchbox').fill('신사동');

    await page.goBack();
    await expect(page).toHaveURL(/\/home-buying\/apartments$/);
    await expect(picker).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(query).toHaveValue(searchTerm);
    await expect(results).toHaveText(before, { useInnerText: true });
    await page.goBack();
    await expect(page).toHaveURL(/\/home-buying$/);
  });
}

test('지역 선택을 확정하면 새로고침 후에도 선택한 구를 유지하고 한 번에 이전 페이지로 돌아간다', async ({
  page,
}) => {
  await page.goto('/home-buying');
  await page.goto('/home-buying/apartments');
  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  await picker.getByRole('searchbox').fill('강남구');
  await picker.getByRole('button', { name: /강남구 전체 보기/ }).click();
  await expect(picker).toBeHidden();
  const selected = page.getByRole('button', { name: '지역 선택 서울 강남구' });
  await expect(selected).toBeEnabled();
  await page.reload();
  await expect(selected).toBeEnabled();
  await page.goBack();
  await expect(page).toHaveURL(/\/home-buying$/);
});

test('모바일 상세에서 뒤로 가면 자료 출처를 먼저 닫고 다음에 목록을 복원한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  await page.getByRole('searchbox').fill('마곡엠밸리6단지');
  const card = page.locator('[data-complex-id="kapt-A15721006"]');
  await card.click();
  const source = page.getByRole('button', { name: '자료 출처' });
  await source.click();
  const dialog = page.getByRole('dialog', { name: /자료 출처/ });
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(source).toBeFocused();
  await page.goBack();
  await expect(card).toBeFocused();
});

test('지역을 바꾸지 못하면 선택한 단지와 검색 조건을 유지한다', async ({
  page,
}) => {
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  const query = page.getByRole('searchbox');
  await query.fill('마곡엠밸리');
  const dong = page.getByLabel('법정동 필터');
  await dong.selectOption('마곡동');
  const cards = page.locator('[data-complex-id]');
  await expect(cards).toHaveCount(15);
  await cards.first().click();
  await page.route('**/api/apartments/search', route =>
    route.fulfill({ status: 503, json: { error: '요청 실패' } })
  );
  const trigger = page.getByRole('button', { name: '지역 선택 서울 강서구' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: '지역 선택' });
  await dialog.getByRole('searchbox').fill('강남구');
  await dialog.getByRole('button', { name: /강남구 전체 보기/ }).click();
  await expect(dialog.getByRole('alert')).toContainText('불러오지 못했어요');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(query).toHaveValue('마곡엠밸리');
  await expect(dong).toHaveValue('마곡동');
  await expect(cards).toHaveCount(15);
  await expect(cards.first()).toHaveAttribute('aria-pressed', 'true');
});

test('모바일 지도에서 동명 지역을 구분해 선택하고 목록에 복원한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const live = await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  await page.getByRole('button', { name: '지도 보기', exact: true }).click();
  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const dialog = page.getByRole('dialog', { name: '지역 선택' });
  await dialog.getByRole('searchbox').fill('ㅅㅅㄷ');
  await expect(
    dialog.getByRole('button', { name: /서울 은평구 신사동/ })
  ).toContainText('19곳');
  await dialog.getByRole('button', { name: /서울 강남구 신사동/ }).click();
  await expect(
    page.getByRole('button', { name: '지역 선택 서울 강남구 신사동' })
  ).toBeVisible();
  await page.getByRole('button', { name: '목록 (5)' }).click();
  await expect(page.locator('[data-complex-id]')).toHaveCount(5);
  await page.reload();
  await expect(page.getByLabel('법정동 필터')).toHaveValue('신사동');
  await expect(page.locator('[data-complex-id]')).toHaveCount(5);
  expect(live).toEqual([]);
});

test('지역 검색 결과 수가 줄어도 모바일 입력창은 제자리에 있다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/home-buying/apartments');
  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  const input = picker.getByRole('searchbox');
  await expect(input).toBeVisible();
  const before = await input.boundingBox();
  await input.fill('신사동');
  await expect(picker.getByRole('status')).toHaveText('지역 검색 결과 2개');
  expect((await input.boundingBox())!.y).toBeCloseTo(before!.y, 0);
});

test('늦은 구 요청은 이후에 선택한 다른 동과 방문 기록을 덮지 않는다', async ({
  page,
}) => {
  await page.goto('/home-buying/apartments');
  let release: () => void = () => {};
  const gate = new Promise<void>(resolve => {
    release = resolve;
  });
  await page.route('**/api/apartments/search', async route => {
    if (route.request().postDataJSON().districtCode === '11680') {
      const response = await route.fetch();
      await gate;
      await route.fulfill({ response });
    } else await route.continue();
  });
  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  await picker.getByRole('searchbox').fill('신사동');
  try {
    await picker.getByRole('button', { name: /서울 강남구 신사동/ }).click();
    await expect(picker.getByText(/단지를 불러오는 중/)).toBeVisible();
    await picker.getByRole('button', { name: /서울 은평구 신사동/ }).click();
    await expect(
      page.getByRole('button', { name: '지역 선택 서울 은평구' })
    ).toBeVisible();
  } finally {
    release();
  }
  await expect(page.locator('[data-complex-id]')).toHaveCount(19);
  await expect
    .poll(() => page.evaluate(() => window.history.state.zentoApartmentExplore))
    .toMatchObject({ districtCode: '11380', dong: '신사동' });
});

test('검색 결과가 없을 때 선택창에 지역명을 넘기고 취소하면 본문을 유지한다', async ({
  page,
}) => {
  await page.goto('/home-buying/apartments');
  await page.getByRole('searchbox').fill('역삼동');
  await page.getByRole('button', { name: '다른 지역에서 찾기' }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  await expect(picker.getByRole('searchbox')).toHaveValue('역삼동');
  await picker.getByRole('button', { name: '닫기' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('역삼동');
});

test('상위 지역을 둘러볼 때는 조회하지 않고 선택한 구만 한 번 조회한다', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (request.url().endsWith('/api/apartments/search'))
      requests.push(request.postDataJSON().districtCode);
  });
  await page.goto('/home-buying/apartments');
  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  await expect(picker.getByRole('searchbox')).toBeFocused();
  await picker.getByRole('button', { name: '다른 구 선택' }).click();
  await picker.getByRole('button', { name: /^종로구 / }).click();
  await expect(
    picker.getByRole('button', { name: /종로구 전체 보기/ })
  ).toBeVisible();
  expect(requests).toEqual([]);
  await picker.getByRole('button', { name: /신문로2가/ }).click();
  await expect(page.getByLabel('법정동 필터')).toHaveValue('신문로2가');
  await expect(page.getByText('위치를 확인한 단지가 없어요.')).toBeVisible();
  await page.getByLabel('법정동 필터').selectOption('all');
  expect(requests).toEqual(['11110']);
});

test('공개가 끝난 지역 기록은 기본 구로 돌아가고 새로고침 후 같은 안내를 반복하지 않는다', async ({
  page,
}) => {
  await page.goto('/home-buying/apartments');
  const trigger = page.getByRole('button', { name: '지역 선택 서울 강서구' });
  await expect(trigger).toBeEnabled();
  await page.evaluate(() =>
    window.history.replaceState(
      {
        ...window.history.state,
        zentoApartmentExplore: {
          query: '종료된 지역 검색어',
          districtCode: '99999',
          dong: '종료동',
          mobileView: 'map',
        },
      },
      ''
    )
  );
  await page.reload();
  await expect(page.getByText(/이전에 보던 지역의 자료가 없어/)).toBeVisible();
  await expect(trigger).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page.getByLabel('법정동 필터')).toHaveValue('all');
  await page.reload();
  await expect(trigger).toBeEnabled();
  await expect(page.getByText(/이전에 보던 지역의 자료가 없어/)).toHaveCount(0);
});

test('PC에서 이전 지역을 다시 불러오는 동안 목록 자리가 옆으로 밀리지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/home-buying/apartments');
  const list = page.getByTestId('explore-list-scroll');
  await expect(list).toBeVisible();
  const before = (await list.boundingBox())!.x;

  let release: () => void = () => {};
  const gate = new Promise<void>(resolve => {
    release = resolve;
  });
  await page.route('**/api/apartments/search', async route => {
    await gate;
    await route.fallback();
  });
  await page.evaluate(() =>
    window.history.replaceState(
      {
        ...window.history.state,
        zentoApartmentExplore: {
          query: '',
          districtCode: '11470',
          dong: 'all',
        },
      },
      ''
    )
  );
  await page.reload();

  const status = page.getByRole('status').filter({
    hasText: '이전 지역을 불러오는 중',
  });
  await expect(status).toBeVisible();
  expect((await list.boundingBox())!.x).toBe(before);
  release();
  await expect(
    page.getByRole('button', { name: '지역 선택 서울 양천구' })
  ).toBeVisible();
  expect((await list.boundingBox())!.x).toBe(before);
});

test('허가구역 안내가 단지와 직접 입력에서 실제 매수 지역을 따른다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // UTC로는 12월 31일이지만 한국 기준으로는 연장 첫날이다.
  await page.clock.setFixedTime(new Date('2026-12-31T15:00:00Z'));
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');

  const source = page.getByRole('link', { name: '토지이음' });
  await expect(source).toHaveCount(0);
  await page.getByRole('searchbox').fill('마곡엠밸리6단지');
  await page.locator('[data-complex-id="kapt-A15721006"]').click();
  const notice = page.locator('#explore-pre-calc-notice');
  await expect(notice).toContainText('2027-01-01 기준');
  await expect(notice).toContainText('2027-06-30');
  await expect(source).toHaveCount(1);
  await expect(source).toHaveAttribute('href', 'https://www.eum.go.kr/');

  await page.getByRole('button', { name: '직접 입력', exact: true }).click();
  await page.locator('#direct-sido').selectOption('41');
  const district = page.getByLabel('시·군·구', { exact: true });
  const price = page.locator('#explore-purchase-price');
  await price.fill('950000000');
  await district.selectOption('41463');
  await expect(notice).toContainText('2027-12-31');
  await expect(notice).not.toContainText('2027-06-30');

  await district.selectOption('41113');
  await expect(notice).toContainText('별도 지정 여부');
  await expect(notice).not.toContainText('2027-12-31');
  await expect(price).toHaveValue('950,000,000');
  await expect(source).toHaveCount(1);
});

test('모바일 단지 상세에서 매수가를 유지한 채 허가 안내 글을 새 탭으로 연다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApartmentLiveData(page);
  await page.goto('/home-buying/apartments');
  await page.getByRole('searchbox').fill('마곡엠밸리6단지');
  await page.locator('[data-complex-id="kapt-A15721006"]').click();

  const price = page.locator('#explore-purchase-price');
  await price.fill('950000000');
  const notice = page.locator('#explore-pre-calc-notice');
  const guideLink = notice.getByRole('link', { name: '토지거래허가 안내 글' });
  await expect(guideLink).toBeVisible();
  expect(
    await notice.evaluate(element => element.scrollWidth <= element.clientWidth)
  ).toBe(true);
  const [guide] = await Promise.all([
    page.waitForEvent('popup'),
    guideLink.click(),
  ]);
  await expect(guide).toHaveURL(
    /\/blog\/investment\/land-transaction-permit-guide$/
  );
  await expect(
    guide.getByRole('heading', {
      name: '토지거래허가구역 아파트 매수 전 무엇을 확인해야 할까?',
    })
  ).toBeVisible();
  await guide.close();
  await expect(price).toHaveValue('950,000,000');
});
