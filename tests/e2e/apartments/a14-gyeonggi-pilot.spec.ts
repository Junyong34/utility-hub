import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  mockApartmentLiveData,
  openSection,
  readDistrictCounts,
  readDongCounts,
} from './live-data';

// 경기 지역의 실거래 응답은 마곡엠밸리6단지 자료로 대신한다.
const STAND_IN_COMPLEX_ID = 'kapt-A15721006';

const NAVER_SDK = '**/maps.js?*';
const NAVER_SDK_STUB = `
window.naver={maps:{
LatLng:class {constructor(lat,lng){this.lat=lat;this.lng=lng}},
Point:class {},
Map:class {constructor(el,opts){this.el=el;this.center=opts.center;this.zoom=opts.zoom}
getCenter(){return this.center} getZoom(){return this.zoom}
setZoom(z){this.zoom=z} getMinZoom(){return 6} getMaxZoom(){return 21} setOptions(){}
getProjection(){return {fromCoordToOffset:()=>({x:100,y:100})}}
getBounds(){return {hasPoint:()=>true}}
destroy(){this.el.replaceChildren()} setCenter(p){this.center=p} fitBounds(){} setSize(){}},
Size:class {},
Marker:class {constructor({map,icon}){this.el=icon.content;map.el.append(this.el)} setMap(){this.el.remove()}},
Event:{addListener(marker,event,fn){marker.el.addEventListener(event,fn);return {marker,event,fn}},removeListener({marker,event,fn}){marker.el.removeEventListener(event,fn)}}
}};
`;

/** 공개한 경기 시군구가 속한 시·군 수. `경기 수원시 장안구`의 `수원시`로 센다. */
async function countPublishedGyeonggiCities(): Promise<number> {
  const index = JSON.parse(
    await readFile(
      path.join(process.cwd(), 'data/apartments/districts/index.json'),
      'utf8'
    )
  ) as { districts: { districtCode: string; regionLabel: string }[] };
  return new Set(
    index.districts
      .filter(item => item.districtCode.startsWith('41'))
      .map(item => item.regionLabel.split(' ')[1])
  ).size;
}

async function stubNaverMap(page: Page) {
  await page.route(NAVER_SDK, route =>
    route.fulfill({
      contentType: 'application/javascript',
      body: NAVER_SDK_STUB,
    })
  );
}

async function pickRegion(page: Page, query: string, option: RegExp) {
  await page.getByRole('button', { name: /^지역 선택 / }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  await picker.getByRole('searchbox').fill(query);
  await picker.getByRole('button', { name: option }).click();
  await expect(picker).toBeHidden();
}

/** 첫 단지의 실거래를 불러온 뒤 그 가격으로 리포트에 넘어간다. */
async function openReportFromFirstComplex(page: Page) {
  await page.locator('[data-complex-id]').first().click();
  await openSection(page, '실거래가');
  await expect(page.getByTestId('detail-latest-price')).toBeVisible();
  await expect(page.locator('#explore-purchase-price')).not.toHaveValue('');
  const confirm = page.getByRole('button', { name: '필요 현금 확인하기' });
  if (await confirm.isVisible()) {
    await confirm.click();
  }
  await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
  await page.waitForURL('**/home-buying/apartments/report');
  await expect(page.getByText('탐색 조건 이어받음')).toBeVisible();
}

/** 리포트 1단계에서 이어받은 시·도와 시·군·구를 확인한다. */
async function expectReportRegion(page: Page, districtCode: string) {
  await page.getByRole('button', { name: '이전 단계' }).click();
  await expect(page.locator('#report-sido')).toHaveValue('41');
  await expect(page.locator('#report-district')).toHaveValue(districtCode);
}

/** 대출 한도 판단에서 LTV 한도 금액 문구를 읽는다. */
async function readLtvLimit(page: Page): Promise<string> {
  await page.getByRole('tab', { name: '3. 소득·빚' }).click();
  await page.locator('#report-annual-income').fill('150000000');
  await page.locator('#report-debt-status').selectOption('none');
  const toggle = page.getByRole('button', { name: /대출 한도 판단/ });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') {
    await toggle.click();
  }
  const row = page.getByText('LTV 한도', { exact: true }).locator('..');
  return (await row.innerText()).replace('LTV 한도', '').trim();
}

test.describe('경기 시범 지역(G1) 탐색에서 리포트까지', () => {
  test('PC: 분당구 정자동을 찾아 목록·지도·실거래를 보고 규제 지역 LTV로 리포트를 계산한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await stubNaverMap(page);
    const liveRequests = await mockApartmentLiveData(page, {
      standInComplexId: STAND_IN_COMPLEX_ID,
    });
    const jeongja = await readDongCounts('41135', '정자동');
    await page.goto('/home-buying/apartments');

    await page.getByRole('button', { name: /^지역 선택 / }).click();
    const picker = page.getByRole('dialog', { name: '지역 선택' });
    await picker.getByRole('radio', { name: '경기' }).click();
    const cities = await countPublishedGyeonggiCities();
    await expect(picker).toContainText(
      `경기 31개 시·군 중 ${cities}곳에서 검색 가능`
    );
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /^지역 선택 / }).click();
    await page
      .getByRole('dialog', { name: '지역 선택' })
      .getByRole('searchbox')
      .fill('ㅂㄷㄱ');
    await expect(
      picker.getByRole('button', { name: /경기 성남시 분당구 전체 보기/ })
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await pickRegion(page, '정자동', /경기 성남시 분당구 정자동/);
    await expect(
      page.getByRole('button', { name: '지역 선택 경기 성남시 분당구' })
    ).toBeVisible();
    await expect(page.getByLabel('법정동 필터')).toHaveValue('정자동');
    await expect(page.getByText(`검색 결과 ${jeongja.total}곳`)).toBeVisible();

    await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
    await expect(page.locator('[data-map-marker]')).toHaveCount(
      jeongja.located
    );
    expect(liveRequests).toEqual([]);

    await openReportFromFirstComplex(page);
    await expectReportRegion(page, '41135');
    // 규제 지역이라 대체 실거래가 18억 4,000만원의 40%다.
    expect(await readLtvLimit(page)).toBe('7억 3,600만원');
  });

  test('모바일: 광명시 전체를 고르면 지도와 목록이 같은 지역 단지를 보여준다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubNaverMap(page);
    const liveRequests = await mockApartmentLiveData(page, {
      standInComplexId: STAND_IN_COMPLEX_ID,
    });
    const gwangmyeong = await readDistrictCounts('41210');
    await page.goto('/home-buying/apartments');

    await pickRegion(page, '광명', /경기 광명시 전체 보기/);
    await expect(
      page.getByRole('button', { name: '지역 선택 경기 광명시' })
    ).toBeVisible();
    await expect(
      page.getByText(`검색 결과 ${gwangmyeong.total}곳`)
    ).toBeVisible();

    await page.getByRole('button', { name: '지도 보기', exact: true }).click();
    await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
    await expect(page.locator('[data-map-marker]').first()).toBeVisible();
    await page
      .getByRole('button', { name: `목록 (${gwangmyeong.total})` })
      .click();
    await expect(page.locator('[data-complex-id]')).toHaveCount(20);

    await page.reload();
    await expect(
      page.getByRole('button', { name: '지역 선택 경기 광명시' })
    ).toBeVisible();
    expect(liveRequests).toEqual([]);
  });

  test('PC: 김포시 읍 단지를 골라 실거래를 보고 비규제 지역 LTV로 리포트를 계산한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockApartmentLiveData(page, {
      standInComplexId: STAND_IN_COMPLEX_ID,
    });
    const tongjin = await readDongCounts('41570', '통진읍');
    await page.goto('/home-buying/apartments');

    await pickRegion(page, '김포', /경기 김포시 전체 보기/);
    await page.getByLabel('법정동 필터').selectOption('통진읍');
    await expect(page.getByText(`검색 결과 ${tongjin.total}곳`)).toBeVisible();
    await expect(page.locator('[data-complex-id]')).toHaveCount(tongjin.total);

    await openReportFromFirstComplex(page);
    await expectReportRegion(page, '41570');
    // 비규제 지역이라 같은 가격의 70%다.
    expect(await readLtvLimit(page)).toBe('12억 8,800만원');
  });

  test('PC: 김포시에서 단지를 열지 않고 직접 입력해도 김포시로 시작하고 수동 선택과 복원을 지킨다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const liveRequests = await mockApartmentLiveData(page, {
      standInComplexId: STAND_IN_COMPLEX_ID,
    });
    await page.goto('/home-buying/apartments');

    // 1. 김포시 전체 보기 전환 후 단지를 열지 않고 직접 입력 진입 → 김포시(41570)
    await pickRegion(page, '김포', /경기 김포시 전체 보기/);
    await page.getByRole('button', { name: '직접 입력', exact: true }).click();
    await expect(page.locator('#direct-sido')).toHaveValue('41');
    await expect(page.locator('#direct-district')).toHaveValue('41570');
    expect(liveRequests).toEqual([]);

    // 2. 직접 입력에서 수동으로 부산 해운대구 선택 → 동 필터·취소·조회 실패에도 수동 선택 유지
    await page.locator('#direct-sido').selectOption('26');
    await page.locator('#direct-district').selectOption('26350');
    await expect(page.locator('#direct-district')).toHaveValue('26350');

    await page.getByLabel('법정동 필터').selectOption('통진읍');
    await expect(page.locator('#direct-district')).toHaveValue('26350');

    await page.getByRole('button', { name: /^지역 선택 / }).click();
    const picker = page.getByRole('dialog', { name: '지역 선택' });
    await picker.getByRole('button', { name: '닫기' }).click();
    await expect(page.locator('#direct-district')).toHaveValue('26350');

    await page.route('**/api/apartments/search', route =>
      route.fulfill({ status: 503, json: { error: '요청 실패' } })
    );
    await page.getByRole('button', { name: /^지역 선택 / }).click();
    await picker.getByRole('searchbox').fill('광명');
    await picker.getByRole('button', { name: /경기 광명시 전체 보기/ }).click();
    await expect(picker.getByRole('alert')).toContainText('불러오지 못했어요');
    await page.keyboard.press('Escape');
    await expect(page.locator('#direct-district')).toHaveValue('26350');

    // 3. 다른 시군구(광명시) 전환이 성공하면 이전 수동 선택을 해제해 광명시로 시작
    await page.unroute('**/api/apartments/search');
    await pickRegion(page, '광명', /경기 광명시 전체 보기/);
    await page.getByRole('button', { name: '직접 입력', exact: true }).click();
    await expect(page.locator('#direct-sido')).toHaveValue('41');
    await expect(page.locator('#direct-district')).toHaveValue('41210');

    // 4. 김포시 복원(새로고침) 후 직접 입력 → 김포시(41570) + 리포트 1단계도 김포시(41570), URL/history에 금액 미노출
    await pickRegion(page, '김포', /경기 김포시 전체 보기/);
    await page.reload();
    await expect(
      page.getByRole('button', { name: '지역 선택 경기 김포시' })
    ).toBeVisible();
    await page.getByRole('button', { name: '직접 입력', exact: true }).click();
    await expect(page.locator('#direct-sido')).toHaveValue('41');
    await expect(page.locator('#direct-district')).toHaveValue('41570');

    await page.locator('#explore-area-m2').fill('84');
    await page.locator('#explore-purchase-price').fill('910000000');
    const confirm = page.getByRole('button', { name: '필요 현금 확인하기' });
    if (await confirm.isVisible()) {
      await confirm.click();
    }
    const exploreHistory = await page.evaluate(
      () => window.history.state?.zentoApartmentExplore
    );
    expect(JSON.stringify(exploreHistory ?? {})).not.toContain('910000000');

    await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
    await page.waitForURL('**/home-buying/apartments/report');
    expect(new URL(page.url()).search).toBe('');
    await expect(page.getByText('탐색 조건 이어받음')).toBeVisible();
    await expectReportRegion(page, '41570');
    expect(liveRequests).toEqual([]);
  });
});
