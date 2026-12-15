# 매매 준비 페이지 SEO 수정 계획

2026년 12월 10일 기준으로 [로컬 매매 준비 페이지](http://localhost:3000/home-buying)는 `200`을 반환하고, [운영 정규 URL](https://www.zento.kr/home-buying)은 `404`를 반환한다. 배포 전에 제목과 본문을 보완하고, 공개 후 운영 HTML과 사이트맵을 확인한다. 배포 시점은 [Zento 생활 정보 사이트 전환 계획](2026-12-10-zento-housing-cost-transition-plan.md)을 따른다.

## 현재 확인한 내용

- 로컬 초기 HTML에 `<title>`, 설명, `https://www.zento.kr/home-buying`을 가리키는 canonical, `index, follow`, `WebPage`와 `BreadcrumbList`가 있다. `X-Robots-Tag` 헤더는 없고, 로컬 `robots.txt`는 `/home-buying` 접근을 허용한다. 로컬 사이트맵에 같은 정규 URL이 등록돼 있다.
- `<title>`은 매매 준비와 세 가지 계산을 설명한다. 화면의 H1은 ‘계약 전에 확인할 세 가지’다. 면적·필요한 현금·월 상환액 카드의 제목은 `<div>`이고, 계약 이후 안내가 본문의 유일한 H2다. [매매 준비 페이지 구현](<../../app/(site)/home-buying/page.tsx>) · [CardTitle 구현](../../shared/ui/card.tsx)
- 기본 평수 환산 결과와 계산기 링크는 초기 HTML에 있다. 확인한 본문 링크의 로컬 목적지는 모두 `200`을 반환한다. 평수 계산기 공유 주소 `?area=84`의 canonical은 쿼리 없는 계산기 주소다. 홈 본문에는 매매 준비로 들어오는 링크가 두 곳 있다.
- ‘현재 금리 보기’가 여는 `/mortgage-rates`는 예시 데이터를 표시한다. 금리 페이지와 입주·이사 플래너는 `noindex, nofollow`이며 로컬 사이트맵에서 빠져 있다. [금리 페이지](<../../app/(site)/mortgage-rates/page.tsx>) · [플래너 메타데이터](<../../app/(site)/tools/move-in-planner/layout.tsx>)

## 수정 순서

### 1. 금리 링크를 데이터 상태에 맞춘다

- [ ] `app/home-buying/page.tsx`의 금리 링크는 연결 화면이 예시 데이터를 보여주는 동안 그 상태를 링크에서 알 수 있게 한다. 실데이터의 출처와 기준일을 확인한 뒤 현재 금리 안내로 전환한다.
- [ ] 금리 메타데이터와 사이트맵 등록은 실데이터 검증 시점에 맞춘다. 플래너의 색인 허용은 플래너 정식 공개 시점에 판단한다.

**완료 기준**은 매매 준비의 링크 문구와 금리 화면의 데이터 상태가 일치하는 것이다.

### 2. 매매 전에 어떤 계산을 하는지 첫 화면과 본문에서 설명한다

- [ ] `app/home-buying/page.tsx`의 H1과 첫 설명에 주택 매매 준비라는 주제와 면적 → 필요한 현금 → 월 상환액 순서를 드러낸다. `<title>`, 메타 설명과 본문이 같은 내용을 약속하는지 확인한다. [Google 검색 제목 링크 가이드](https://developers.google.com/search/docs/appearance/title-link?hl=ko)
- [ ] 세 카드의 제목을 H2로 바꾼다. 기존 카드 스타일과 `#area`, `#cash`, `#repayment` 이동은 페이지 안에서 유지한다.
- [ ] 한 매매 사례를 세 단계에 걸쳐 설명한다. 면적, 매매가, 대출액, 부대비용, 금리, 기간과 상환 방식의 가정을 표시한다. 필요한 현금과 월 상환액을 기존 계산기 결과와 대조한다. 독자가 자기 값으로 다시 계산할 수 있게 단계마다 해당 도구로 연결한다.
- [ ] `app/moving/page.tsx`의 계약 전 단계에서 매매 준비로 이어지는 문맥 링크를 추가한다. 계약 이후의 일정과 절차는 `/moving`, 개별 금액 계산은 각 계산기에서 자세히 다룬다.

**완료 기준**은 자바스크립트 실행 전 HTML에 H1 하나, 세 계산 단계의 H2, 사례의 입력과 결과, 각 단계의 도구 링크가 들어 있는 것이다. 브라우저에서도 단계 이동과 평수 계산 공유 링크를 확인한다.

### 3. 공개 주소에서 색인 조건을 확인한다

- [ ] 배포 전에 주거 페이지 사이트맵 테스트를 실행한다. `/home-buying`의 `<lastmod>`를 기록할 때는 생성 시각 대신 실제 콘텐츠가 바뀐 날짜를 사용한다. `lib/seo/sitemap.ts`는 현재 `new Date()`를 넣고 있다. [Google 사이트맵 가이드](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=ko#xml-sitemap)
- [ ] 배포 후 비로그인 요청으로 `/home-buying`이 `200`인지 확인한다. 초기 HTML에 자기 주소를 가리키는 canonical이 하나인지, 로봇 메타와 `X-Robots-Tag`에 차단 지시가 없는지, 운영 `robots.txt`가 경로를 허용하는지, 운영 사이트맵에 같은 URL이 하나 있는지 확인한다. [Google 로봇 메타 태그 가이드](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag?hl=ko)
- [ ] Search Console에서 URL 검사의 실시간 테스트를 실행한다. 색인 처리 후 Google이 선택한 표준 URL을 다시 확인한다. 공개 후 첫 28일은 `/home-buying` 기준으로 노출·클릭·검색어를 기록해 기준선을 잡는다.

**완료 기준**은 운영 정규 URL이 `200`이고 초기 HTML, 사이트맵과 robots 설정이 일치하는 것이다. Search Console의 색인 결과는 후속 확인 항목이다.

## 검증 기준선

- 일반 요청과 `Googlebot` 사용자 에이전트 요청에서 로컬 초기 HTML의 제목, canonical, 로봇 메타와 본문 제목 구조를 확인했다. 공개 URL 응답은 `404`다. Search Console의 색인과 유입 데이터는 미확인이다.
- 주거 페이지 사이트맵 테스트는 통과했다. `lib/seo/sitemap.test.mjs` 전체는 8개 중 6개가 통과했다. 주차 글과 주차 카테고리의 최신 수정일 테스트 2개는 기대값 `2026-07-13`과 실제 `2026-12-07`이 달라 실패했다. [사이트맵 테스트](../../lib/seo/sitemap.test.mjs)
