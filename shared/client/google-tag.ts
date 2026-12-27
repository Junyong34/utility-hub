import { SENSITIVE_QUERY_PARAM_KEYS } from './analytics.ts';

/**
 * GA4 태그를 불러오는 인라인 스크립트.
 * 운영 도메인이 아니면 태그를 받지 않고 `window.gtag`도 만들지 않아,
 * 개발·미리보기 화면의 방문과 이벤트가 운영 데이터에 섞이지 않는다.
 */
export function createGoogleTagScript({
  googleTagId,
  productionHost,
}: {
  googleTagId: string;
  productionHost: string;
}): string {
  const tagUrl = `https://www.googletagmanager.com/gtag/js?id=${googleTagId}`;

  return `
(function () {
  if (window.location.hostname !== ${JSON.stringify(productionHost)}) return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());

  var cleanLocation = window.location.href;
  try {
    var url = new URL(window.location.href);
    var sensitiveKeys = ${JSON.stringify(SENSITIVE_QUERY_PARAM_KEYS)};
    for (var i = 0; i < sensitiveKeys.length; i += 1) {
      url.searchParams.delete(sensitiveKeys[i]);
    }
    cleanLocation = url.toString();
  } catch (e) {}
  gtag('config', ${JSON.stringify(googleTagId)}, {
    page_location: cleanLocation,
  });

  var tag = document.createElement('script');
  tag.async = true;
  tag.src = ${JSON.stringify(tagUrl)};
  document.head.appendChild(tag);
})();
`;
}
