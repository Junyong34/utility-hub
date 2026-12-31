import { test, expect, type Page } from '@playwright/test';
import { mockApartmentLiveData, readDistrictCounts } from './live-data';

const sdk = '**/maps.js?*';
const script = `
window.__fitBoundsCalls = 0;
window.naver={maps:{
LatLng:class {constructor(lat,lng){this.lat=lat;this.lng=lng}},
Point:class {},
Map:class {constructor(el,opts){this.el=el;this.center=opts.center;this.zoom=opts.zoom;
window.__lastMapInit = { center: { lat: opts.center.lat, lng: opts.center.lng }, zoom: opts.zoom };
window.moveMap=(minLng)=>{this.minLng=minLng;this.el.dispatchEvent(new Event('bounds_changed'))}}
getCenter(){return this.center} getZoom(){return this.zoom}
setZoom(z){this.zoom=z;this.el.dispatchEvent(new Event('zoom_changed'))}
getMinZoom(){return 6} getMaxZoom(){return 21} setOptions(){}
getProjection(){return {fromCoordToOffset:()=>({x:100,y:100})}}
getBounds(){return {hasPoint:p=>p.lng>=(this.minLng??0)}}
destroy(){this.el.replaceChildren()} setCenter(p){this.center=p} fitBounds(){window.__fitBoundsCalls += 1;} setSize(){}},
Size:class {},
Marker:class {constructor({map,icon}){this.el=icon.content;map.el.append(this.el)} setMap(){this.el.remove()}},
Event:{addListener(marker,event,fn){marker.el.addEventListener(event,fn);return {marker,event,fn}},removeListener({marker,event,fn}){marker.el.removeEventListener(event,fn)}}
}};
`;
async function explore(page: Page) {
  await page.goto('/home-buying/apartments');
  await page.getByRole('searchbox').fill('마곡엠밸리');
  await expect(page.getByText('검색 결과 15곳')).toBeVisible();
}

test('동의 후 지도와 목록에서 키보드로 선택하고 모바일 지도에 복귀한다', async ({
  page,
}) => {
  let requests = 0;
  await page.route(sdk, route => {
    requests++;
    return route.fulfill({
      contentType: 'application/javascript',
      body: script,
    });
  });
  await explore(page);
  expect(requests).toBe(0);
  await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
  const pins = page.locator('[data-map-marker]');
  await expect(pins).toHaveCount(15);
  await page.getByRole('searchbox').fill('마곡엠밸리7단지');
  await expect(pins).toHaveCount(1);
  await page.getByRole('searchbox').fill('마곡엠밸리');
  await expect(pins).toHaveCount(15);
  const id = await pins.first().getAttribute('data-map-marker');
  await pins.first().press('Enter');
  await expect(page.locator('[data-complex-id="' + id + '"]')).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(pins.first()).toHaveAttribute('aria-pressed', 'true');
  const second = await pins.nth(1).getAttribute('data-map-marker');
  await page.locator('[data-complex-id="' + second + '"]').press('Space');
  await expect(
    page.locator('[data-map-marker="' + second + '"]')
  ).toHaveAttribute('aria-pressed', 'true');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '지도 보기', exact: true }).click();
  await pins.first().press('Enter');
  await expect(page.locator('#explore-purchase-price')).toBeVisible();
  await page.goBack();
  await expect(pins.first()).toBeFocused();
  expect(requests).toBe(1);
  await page.getByRole('button', { name: /목록 \(/ }).click();
  await expect(page.getByRole('searchbox')).toBeVisible();
  await page.goto('/home-buying/apartments/report');
  expect(await page.evaluate(() => 'naver' in window)).toBe(false);
  await expect(
    page.locator(
      'script[src*="map.naver"],script[src*="googlesyndication"],script[src*="googletagmanager"]'
    )
  ).toHaveCount(0);
});

for (const mode of ['차단', '인증 실패', '지연 인증 실패'])
  test('지도 ' + mode + ' 시 목록에서 가격을 입력한다', async ({ page }) => {
    await page.route(sdk, route =>
      mode === '차단'
        ? route.abort()
        : route.fulfill({
            contentType: 'application/javascript',
            body:
              mode === '인증 실패'
                ? script + 'window.navermap_authFailure();'
                : script,
          })
    );
    if (mode === '차단')
      await page.setViewportSize({ width: 390, height: 844 });
    await explore(page);
    if (mode === '차단')
      await page
        .getByRole('button', { name: '지도 보기', exact: true })
        .click();
    await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
    if (mode === '지연 인증 실패') {
      await expect(page.locator('[data-map-marker]').first()).toBeVisible();
      await page.evaluate(() => {
        Object.assign(window, { naver: { maps: null } });
        Reflect.get(window, 'navermap_authFailure')();
      });
    }
    await expect(page.getByText(/지도를 불러오지 못했어요/)).toBeVisible();
    await page.locator('[data-complex-id]').first().click();
    const input = page.locator('#explore-purchase-price');
    await input.fill('700000000');
    await expect(input).toHaveValue('700,000,000');
  });

test('매매 화면에서 동의한 뒤 공용 동의가 유지되고 화면을 벗어난 핀을 제거하고 다시 들어온 핀만 표시한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  let requests = 0;
  await page.route(sdk, route => {
    requests++;
    return route.fulfill({
      contentType: 'application/javascript',
      body: script,
    });
  });
  const pins = page.locator('[data-map-marker]');
  const move = async (lng: number) =>
    page.evaluate(value => Reflect.get(window, 'moveMap')(value), lng);

  await page.goto('/home-buying');
  expect(requests).toBe(0);
  await expect(
    page.getByTestId('home-apartment-map-preview-card')
  ).toBeVisible();
  await expect(page.getByTestId('home-live-map')).toHaveCount(0);

  await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
  await expect(page.getByTestId('home-live-map')).toBeVisible();
  await expect(pins).toHaveCount(86);
  expect(requests).toBe(1);

  await move(127);
  await expect(pins).toHaveCount(0);
  await move(126.85);

  await expect.poll(() => pins.count()).toBeGreaterThan(0);
  expect(await pins.count()).toBeLessThan(86);
  const id = await pins.first().getAttribute('data-map-marker');
  await pins.first().press('Enter');
  await page.waitForURL('**/home-buying/apartments');
  await expect(page.locator('#explore-purchase-price')).toBeVisible();
  await expect(page.locator('[data-complex-id="' + id + '"]')).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(
    page.getByRole('button', { name: '동의하고 지도 보기' })
  ).toHaveCount(0);
  const { total, located } = await readDistrictCounts('11500');
  await expect(pins).toHaveCount(located);
  const renderedBeforeMove = await page.locator('[data-complex-id]').count();
  expect(renderedBeforeMove).toBeGreaterThanOrEqual(20);
  expect(renderedBeforeMove).toBeLessThan(total);
  await move(127);
  await expect(pins).toHaveCount(0);
  await expect(page.locator('[data-complex-id]')).toHaveCount(
    renderedBeforeMove
  );
  await expect(page.getByText(`검색 결과 ${total}곳`)).toBeVisible();
  await move(126);
  await expect(pins).toHaveCount(located);
});

test('첫 방문 동의 저장·재방문 자동 로드·동의 철회 및 마곡 기본 위치·배율·전체 화면 지도를 확인한다', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 37.5673, longitude: 126.8276 });
  await page.setViewportSize({ width: 1440, height: 900 });
  const { located } = await readDistrictCounts('11500');
  await mockApartmentLiveData(page);
  let requests = 0;
  await page.route(sdk, route => {
    requests++;
    return route.fulfill({
      contentType: 'application/javascript',
      body: script,
    });
  });

  await page.goto('/home-buying/apartments');
  expect(requests).toBe(0);
  await expect(page.getByTestId('map-consent-prompt')).toBeVisible();

  await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
  const pins = page.locator('[data-map-marker]');
  await expect(pins).toHaveCount(located);
  expect(requests).toBe(1);

  // 동의 저장소는 안내문 버전과 동의 일시만 저장하고 금융값/좌표는 남기지 않는다.
  const storedConsent = await page.evaluate(() =>
    window.localStorage.getItem('zento:map-consent:v1')
  );
  expect(storedConsent).toBeTruthy();
  const parsedConsent = JSON.parse(storedConsent!);
  expect(Object.keys(parsedConsent).sort()).toEqual(['consentedAt', 'version']);

  // PC 기본 위치 마곡나루역(37.5673, 126.8276), 배율 16, fitBounds 미호출, 전체 화면 높이(> 600px)
  const pcInit = await page.evaluate(() => ({
    init: Reflect.get(window, '__lastMapInit') as {
      center: { lat: number; lng: number };
      zoom: number;
    },
    fitBoundsCalls: Reflect.get(window, '__fitBoundsCalls') as number,
    mapRect: document
      .querySelector('[aria-label="네이버 아파트 지도"]')
      ?.getBoundingClientRect(),
  }));
  expect(pcInit.init.center.lat).toBeCloseTo(37.5673, 4);
  expect(pcInit.init.center.lng).toBeCloseTo(126.8276, 4);
  expect(pcInit.init.zoom).toBe(16);
  expect(pcInit.fitBoundsCalls).toBe(0);
  expect(pcInit.mapRect?.height ?? 0).toBeGreaterThan(600);

  // 지도 좌측 상단 '네이버 지도' 배지가 없고, 우측 하단에 확대·축소·내 위치 버튼 3개가 배치된다.
  await expect(
    page
      .locator('[data-map-adapter="naver-sdk"]')
      .getByText('네이버 지도', { exact: true })
  ).toHaveCount(0);
  const controlsBox = await page
    .getByTestId('map-controls-bottom-right')
    .boundingBox();
  expect(controlsBox).not.toBeNull();
  expect(controlsBox!.x + controlsBox!.width).toBeGreaterThan(
    pcInit.mapRect!.x + pcInit.mapRect!.width - 40
  );
  expect(controlsBox!.y + controlsBox!.height).toBeGreaterThan(
    pcInit.mapRect!.y + pcInit.mapRect!.height - 40
  );

  await page.getByRole('button', { name: '지도 확대' }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window.history.state as {
              zentoApartmentExplore?: { mapView?: { zoom: number } };
            }
          )?.zentoApartmentExplore?.mapView?.zoom
      )
    )
    .toBe(17);
  await page.getByRole('button', { name: '지도 축소' }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window.history.state as {
              zentoApartmentExplore?: { mapView?: { zoom: number } };
            }
          )?.zentoApartmentExplore?.mapView?.zoom
      )
    )
    .toBe(16);

  await page.getByRole('button', { name: '내 위치로 이동' }).click();
  await expect(page.getByLabel('현재 위치', { exact: true })).toBeAttached();
  await expect(pins).toHaveCount(located);

  // 새로고침 후 버튼을 다시 누르지 않아도 마커가 자동 표시된다.
  await page.reload();
  await expect(
    page.getByRole('button', { name: '동의하고 지도 보기' })
  ).toHaveCount(0);
  await expect(pins).toHaveCount(located);
  expect(requests).toBe(2);

  // 자료 안내에서 동의 철회 시 저장소 삭제 및 동의 안내 복귀
  await page.getByRole('button', { name: '자료 안내' }).click();
  await page.getByRole('button', { name: '네이버 지도 동의 철회' }).click();
  await expect(page.getByTestId('map-consent-prompt')).toBeVisible();
  expect(
    await page.evaluate(() =>
      window.localStorage.getItem('zento:map-consent:v1')
    )
  ).toBeNull();

  // 다시 동의한 뒤 단지를 선택하고 '지도 없이 목록만 보기'로 지도를 꺼도 좌측 패널에서 바로 다시 살릴 수 있다.
  await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
  await expect(pins).toHaveCount(located);
  await page.locator('[data-complex-id]').first().click();
  await page.getByRole('button', { name: '지도 없이 목록만 보기' }).click();
  const listOnlyBanner = page.getByTestId('map-list-only-banner');
  await expect(listOnlyBanner).toBeVisible();
  await listOnlyBanner.getByRole('button', { name: '지도 다시 보기' }).click();
  await expect(listOnlyBanner).toHaveCount(0);
  await expect(pins).toHaveCount(located);

  // 모바일(390x844) 테스트를 위해 동의를 다시 철회하고 초기 상태로 진입한다.
  await page.getByRole('button', { name: '자료 안내' }).click();
  await page.getByRole('button', { name: '네이버 지도 동의 철회' }).click();

  // 모바일(390x844) 기본 배율 15 및 리포트 왕복 뒤로 가기 시 지도 위치 복원(localStorage 미저장)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('about:blank');
  await page.goto('/home-buying/apartments');
  await page.getByRole('button', { name: '지도 보기', exact: true }).click();
  await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
  await expect(pins).toHaveCount(located);

  const mobileInit = await page.evaluate(() => ({
    init: Reflect.get(window, '__lastMapInit') as { zoom: number },
    fitBoundsCalls: Reflect.get(window, '__fitBoundsCalls') as number,
  }));
  expect(mobileInit.init.zoom).toBe(15);
  expect(mobileInit.fitBoundsCalls).toBe(0);

  await pins.first().press('Enter');
  const priceInput = page.locator('#explore-purchase-price');
  await expect(priceInput).toBeVisible();
  await page.locator('#explore-area-m2').fill('84.9');
  await priceInput.fill('950000000');
  await priceInput.blur();

  const confirmBtn = page.getByRole('button', { name: '필요 현금 확인하기' });
  if (await confirmBtn.isVisible()) {
    await confirmBtn.click();
  }
  await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
  await page.waitForURL('**/home-buying/apartments/report');
  await page.goBack();
  await page.waitForURL('**/home-buying/apartments');

  const afterBack = await page.evaluate(() => {
    const historyExplore = (
      window.history.state as {
        zentoApartmentExplore?: {
          mapView?: { lat: number; lng: number; zoom: number };
        };
      }
    )?.zentoApartmentExplore;
    return {
      mapView: historyExplore?.mapView ?? null,
      localStorageKeys: Object.keys(window.localStorage),
      localStorageValues: Object.values(window.localStorage),
    };
  });
  expect(afterBack.mapView).not.toBeNull();
  expect(afterBack.mapView!.zoom).toBe(15);
  expect(afterBack.localStorageKeys).toEqual(['zento:map-consent:v1']);
  expect(
    afterBack.localStorageValues.some(value => value.includes('950000000'))
  ).toBe(false);
});

test('지역을 바꾸면 지도를 다시 불러오지 않고 그 지역으로 옮겨 핀을 표시한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const liveRequests = await mockApartmentLiveData(page);
  const { located } = await readDistrictCounts('11470');
  let sdkRequests = 0;
  await page.route(sdk, route => {
    sdkRequests++;
    return route.fulfill({
      contentType: 'application/javascript',
      body: script,
    });
  });
  await page.goto('/home-buying/apartments');
  await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
  await expect(page.locator('[data-map-marker]').first()).toBeVisible();

  await page.getByRole('button', { name: '지역 선택 서울 강서구' }).click();
  const picker = page.getByRole('dialog', { name: '지역 선택' });
  await picker.getByRole('searchbox').fill('양천구');
  await picker.getByRole('button', { name: /서울 양천구 전체 보기/ }).click();
  await expect(page.locator('[data-map-marker]')).toHaveCount(located);
  await expect
    .poll(() =>
      page.evaluate(() => {
        // 새 지역의 핀이 먼저 그려지고 지도 중심은 다음 이력 갱신 때 기록될 수 있다.
        const mapView = window.history.state?.zentoApartmentExplore?.mapView;
        if (!mapView) return false;
        // 양천구 범위 안으로 이동했는지 확인한다.
        return (
          mapView.lat > 37.5 &&
          mapView.lat < 37.55 &&
          mapView.lng > 126.82 &&
          mapView.lng < 126.89
        );
      })
    )
    .toBe(true);
  expect(sdkRequests).toBe(1);
  expect(liveRequests).toEqual([]);
});

test('모바일(375x812) 매매 화면에서 동의 후 실제 네이버 지도와 마커를 표시한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  let requests = 0;
  await page.route(sdk, route => {
    requests++;
    return route.fulfill({
      contentType: 'application/javascript',
      body: script,
    });
  });

  await page.goto('/home-buying');
  expect(requests).toBe(0);
  await expect(page.getByTestId('home-live-map')).toHaveCount(0);

  const consentButton = page.getByRole('button', {
    name: '동의하고 지도 보기',
  });
  await expect(consentButton).toBeVisible();
  await consentButton.click();

  const liveMap = page.getByTestId('home-live-map');
  await expect(liveMap).toBeVisible();

  const mapRegion = liveMap.getByRole('region', {
    name: '네이버 아파트 지도',
  });
  await expect(mapRegion).toBeVisible();
  const box = await mapRegion.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(200);
  expect(box!.height).toBeGreaterThanOrEqual(200);

  await expect(liveMap.locator('[data-map-marker]').first()).toBeVisible();
  expect(requests).toBe(1);
});
