/**
 * 운영 또는 프리뷰 호스트의 리디렉션·대표 도메인·블로그 1페이지 정규화를 검증합니다.
 *
 * 실행:
 *   LIVE_TEST=true node --test tests/live/seo/redirects-and-host.test.mjs
 *   LIVE_TEST=true LIVE_BASE_URL=https://deploy-preview-123--zento.netlify.app node --test tests/live/seo/redirects-and-host.test.mjs
 */
import assert from 'node:assert/strict';
import test from 'node:test';

const CANONICAL_ORIGIN = (
  process.env.LIVE_BASE_URL || 'https://www.zento.kr'
).replace(/\/$/, '');
const IS_PRODUCTION_ORIGIN = CANONICAL_ORIGIN === 'https://www.zento.kr';

function extractCanonicalHref(html) {
  const match = html.match(
    /<link\b[^>]*\srel=["']canonical["'][^>]*\shref=["']([^"']+)["']/i
  );
  return match?.[1] ?? null;
}

test(
  'live_blog_first_page_redirects_once_without_loop_and_resolves_200_with_canonical',
  { skip: process.env.LIVE_TEST !== 'true' },
  async () => {
    const cases = [
      {
        requestPath: '/blog?page=1',
        expectedLocationPath: '/blog',
        expectedCanonicalPath: '/blog',
      },
      {
        requestPath: '/blog/parking?page=1',
        expectedLocationPath: '/blog/parking',
        expectedCanonicalPath: '/blog/parking',
      },
      {
        requestPath: '/blog?utm_source=seo-test&page=1&tag=one&tag=two',
        expectedLocationPath: '/blog?utm_source=seo-test&tag=one&tag=two',
        expectedCanonicalPath: '/blog',
      },
    ];

    for (const item of cases) {
      const requestUrl = `${CANONICAL_ORIGIN}${item.requestPath}`;
      const firstResponse = await fetch(requestUrl, { redirect: 'manual' });
      assert.equal(
        firstResponse.status,
        308,
        `${requestUrl} should return 308, got ${firstResponse.status}`
      );

      const rawLocation = firstResponse.headers.get('location');
      assert.ok(rawLocation, `${requestUrl} missing Location header`);

      const resolvedLocation = new URL(rawLocation, requestUrl);
      assert.notEqual(
        resolvedLocation.href,
        requestUrl,
        `${requestUrl} redirected to itself (${resolvedLocation.href})`
      );
      assert.equal(
        `${resolvedLocation.pathname}${resolvedLocation.search}`,
        item.expectedLocationPath,
        `${requestUrl} Location path/query mismatch`
      );

      const finalResponse = await fetch(resolvedLocation.href, {
        redirect: 'manual',
      });
      assert.equal(
        finalResponse.status,
        200,
        `${resolvedLocation.href} should resolve 200`
      );

      const html = await finalResponse.text();
      const canonical = extractCanonicalHref(html);
      assert.ok(canonical, `${resolvedLocation.href} missing canonical`);
      assert.equal(
        new URL(canonical).pathname + new URL(canonical).search,
        item.expectedCanonicalPath
      );
    }

    const pageTwoUrl = `${CANONICAL_ORIGIN}/blog?page=2`;
    const pageTwoResponse = await fetch(pageTwoUrl, { redirect: 'manual' });
    assert.equal(pageTwoResponse.status, 200);
    const pageTwoCanonical = extractCanonicalHref(await pageTwoResponse.text());
    assert.ok(pageTwoCanonical);
    assert.equal(
      new URL(pageTwoCanonical).pathname + new URL(pageTwoCanonical).search,
      '/blog?page=2'
    );
  }
);

test(
  'live_apex_and_http_hosts_resolve_to_canonical_https_www_without_tls_errors',
  { skip: process.env.LIVE_TEST !== 'true' || !IS_PRODUCTION_ORIGIN },
  async () => {
    const paths = ['/', '/blog?page=2'];
    const origins = [
      'http://zento.kr',
      'https://zento.kr',
      'http://www.zento.kr',
      'https://www.zento.kr',
    ];

    for (const pathname of paths) {
      const expectedFinalUrl = `https://www.zento.kr${pathname}`;
      for (const origin of origins) {
        const response = await fetch(`${origin}${pathname}`, {
          redirect: 'follow',
        });
        assert.equal(
          response.status,
          200,
          `${origin}${pathname} should resolve 200`
        );
        assert.equal(
          response.url,
          expectedFinalUrl,
          `${origin}${pathname} final URL mismatch`
        );
      }
    }
  }
);
