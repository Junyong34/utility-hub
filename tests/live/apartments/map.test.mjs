import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

// Start a production build on localhost first.
if (process.env.LIVE_TEST === 'true') {
  test('실제 네이버 지도에서 마커를 선택하고 리포트 문서에서 외부 스크립트를 격리한다', async t => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({
      baseURL:
        'http://' +
        (process.env.MAP_TEST_LOOPBACK === '1' ? '127.0.0.1' : 'localhost') +
        ':' +
        (process.env.E2E_PORT ?? '3000'),
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.name));
    const requests = [];
    page.on('request', req => requests.push(new URL(req.url()).hostname));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    assert.equal(
      requests.some(host => host === 'oapi.map.naver.com'),
      false
    );
    await page.getByRole('button', { name: '동의하고 지도 보기' }).click();
    const heroPins = page.locator(
      '[data-testid="home-live-map"] [data-map-marker]'
    );
    await heroPins.first().waitFor();
    assert.ok((await heroPins.count()) < 86);
    assert.equal(
      requests.filter(host => host === 'oapi.map.naver.com').length > 0,
      true
    );
    const auth = page.waitForResponse(response => {
      const url = new URL(response.url());
      return (
        url.hostname === 'oapi.map.naver.com' && /auth/i.test(url.pathname)
      );
    });
    await page.goto('/home-buying/apartments');
    await page.getByRole('searchbox').fill('마곡엠밸리7단지');
    await page.getByText('검색 결과 1곳').waitFor();
    const status = (await auth).status();
    if (status !== 200) {
      await page.getByText(/지도를 불러오지 못했어요/).waitFor();
      await page.locator('[data-complex-id]').first().click();
    } else {
      const marker = page.locator('[data-map-marker]').first();
      const failure = page.getByText(/지도를 불러오지 못했어요/);
      await marker.or(failure).first().waitFor();
      assert.equal(await failure.isVisible(), false, 'SDK unavailable');
      await page.waitForFunction(
        () =>
          Array.from(
            document.querySelectorAll('[aria-label="네이버 아파트 지도"] img')
          ).some(img => img.naturalWidth >= 128),
        null,
        { timeout: 10000 }
      );

      await marker.click();
      await page.locator('[data-complex-id][aria-pressed="true"]').waitFor();
      await page.locator('[data-map-marker][aria-pressed="true"]').waitFor();
    }
    await page.locator('#explore-purchase-price').fill('950000000');
    const confirm = page.getByRole('button', { name: '필요 현금 확인하기' });
    if (await confirm.isVisible()) await confirm.click();
    requests.length = 0;
    await page.getByRole('button', { name: '내 자금으로 분석하기' }).click();
    await page.waitForURL('**/home-buying/apartments/report');
    await page.getByText('탐색 조건 이어받음').waitFor();
    assert.deepEqual(errors, []);
    assert.equal(await page.evaluate(() => 'naver' in window), false);
    assert.equal(
      requests.some(host =>
        /map\.naver|googlesyndication|google-analytics|googletagmanager|doubleclick/.test(
          host
        )
      ),
      false
    );
    assert.equal(
      status,
      200,
      'SDK authentication HTTP ' +
        status +
        ' (list fallback and report isolation verified)'
    );
  });
}
