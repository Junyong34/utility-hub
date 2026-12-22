# Zento 검색 색인·검색 결과 점검과 구현 계획

2026-12-22 KST · 저장소 `main@9af7e15` · [운영 사이트](https://www.zento.kr/) · 상태 **감사 완료, 수정 전**

[12월 13일 스펙](../specs/2026-12-13-zento-seo-audit-and-optimization-spec.md)과 [이전 구현 계획](./2026-12-13-zento-seo-audit-implementation-plan.md)을 운영 응답으로 다시 점검했다. 아래 내용은 후속 작업의 기준이다. 라우트와 색인 정책의 기존 계약은 [공개 계약 매트릭스](../architecture/public-contract-matrix.md)를 함께 본다. Search Console의 실제 수치·질의·개별 판정은 운영자용 로컬 별첨에만 기록했다.

## 1. 결론과 우선순위

**첫 작업은 비대표 도메인 접속 복구와 블로그 무한 리디렉션 해소다.** 대표 호스트의 사이트맵 141개는 모두 직접 200으로 열렸다. 검색 성장을 위한 첫 실험은 이미 유입이 있는 주택 구입 비용 계산기와 매매 부대비용 글을 함께 고치는 것이다. 매수 리포트와 새 집값 계산기는 Google의 URL 발견 여부부터 추적한다.

| 순서 | 작업과 담당                                                    | 착수 기준                              | 완료 증거                                                  |
| ---- | -------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------- |
| P0 A | 인프라 · `zento.kr` HTTPS 접속과 대표 호스트 전환              | 즉시                                   | 인증서 검증 성공, HTTP·HTTPS 진입점 모두 같은 최종 URL     |
| P0 B | 배포·프런트엔드 · 블로그 첫 페이지 308 반복                    | 즉시, A와 독립                         | 운영 첫 응답의 Location과 최종 200을 모두 확인             |
| P1 C | 콘텐츠·도구 · 홈 추천 글 2편과 금리 안내, 연말 지원 범위       | 다음 배포 전, 날짜 검토는 12월 31일 전 | 예시와 기본값 대조, 근거·검토일·지원 범위 일치             |
| P1 D | 프런트엔드 · 계산기 초기 HTML, 질문·단계와 작성자              | C와 병행                               | 자바스크립트 실행 전후의 본문과 구조화 데이터 일치         |
| P1 E | 제품·콘텐츠 · 매매에서 리포트·예산·한도로 가는 링크, 검색 문구 | C의 근거 확인 후                       | 실제 링크와 검색 의도별 대표 페이지 확인, 발견 상태 재검사 |
| P1 F | SEO·운영 · 수정일, 수집·배포 확인, 새 URL 관찰                 | A~E 각 배포 시                         | 운영 XML·HTML·Google 저장본을 날짜별로 구분해 기록         |
| P2 G | 디자인·콘텐츠 · 글 대표 이미지와 카테고리, RSS·성능            | P1 기준선 기록 후                      | 대표 글 2편으로 시험하고 배포 전후 비교                    |

P0는 실제 접속 실패를 뜻한다. 영향은 해당 호스트 또는 쿼리에 한정된다. P1은 검색에서 발견되거나 신뢰할 수 있는 내용과 관련된 작업이다. P2는 실험 결과에 따라 확대한다. **구현안 평가는 9/10**이다. 재현되는 오류와 이미 노출되는 페이지에 먼저 투자할 수 있다. 순위·썸네일·사이트링크 변화와 신규 URL의 색인 시점은 보장할 수 없다.

## 2. 무엇을 확인했나

- GitHub에서 [seo-audit 2.3.1](https://github.com/coreyhaines31/marketingskills/blob/main/skills/seo-audit/SKILL.md)의 [기술](https://github.com/coreyhaines31/marketingskills/blob/main/skills/seo-audit/references/technical-seo.md)·[본문](https://github.com/coreyhaines31/marketingskills/blob/main/skills/seo-audit/references/on-page-and-content.md)·[제목](https://github.com/coreyhaines31/marketingskills/blob/main/skills/seo-audit/references/title-tags.md) 체크리스트와 [schema 2.0.5](https://github.com/coreyhaines31/marketingskills/blob/main/skills/schema/SKILL.md)를 읽었다. 설치나 외부 코드 실행 없이 참조했다. 검색 기능 지원 여부는 Google 문서로 검증했다.
- 서브에이전트 3명이 저장소를 색인·라우팅, 메타·스키마, 내부 링크·콘텐츠로 나눠 조사했다. 운영 [robots.txt](https://www.zento.kr/robots.txt)·[sitemap.xml](https://www.zento.kr/sitemap.xml)·[RSS](https://www.zento.kr/rss.xml)를 직접 조회하고 모든 loc를 리디렉션 없이 GET했다. 응답 헤더, HTML, JSON-LD, 이미지 파일의 종류와 크기를 대조했다. 로컬 기존 빌드와 운영 XML은 바이트 단위로 같았다. 배포 커밋 전체가 같다는 의미는 아니다.
- HTML 파서로 본문에서 script·style·template·noscript를 제외하고 JSON-LD는 별도 파싱했다. 동일 호스트의 `a[href]`를 따라 fragment를 제거하고 쿼리는 보존했다. 사이트맵 내부 링크만으로 홈에서 최단 경로를 계산했다. JS 이벤트, 숨겨진 링크의 실제 가시성이나 클릭 전환은 이 수치에 포함하지 않는다.
- 모바일 Chromium 폭 390px에서 홈, 탐색, 리포트, 대출·DSR·예적금·집값·로또·끝자리 게임, 토지거래허가 글의 렌더링을 비교했다. 문서·스크립트·스타일·폰트 중심으로 읽고 제3자 요청과 이미지 등을 제한했다. Googlebot 렌더링 또는 성능 측정과는 구분한다.
- SEO Operator의 별도 검사 범위는 홈과 관련 4페이지의 초기 HTML이다. 필수 수정 지적은 없고 홈의 단어 수 안내만 있었다. 홈 본문은 JS 없이 읽히며 색인·스니펫 허용 조건을 통과했다. OAI-SearchBot, Claude-SearchBot, Claude-User, PerplexityBot, Bingbot, GPTBot, ClaudeBot, Google-Extended가 홈에 접근할 수 있었다. 검색·AI 인용 실적은 이 검사로 판단할 수 없다.
- 관측 신뢰도는 HTTP 응답·소스·Search Console 표시값이 높고, 향후 클릭률 개선 효과와 과거 미색인 원인 추정은 낮다. 실사용자 속도, 모든 외부 링크, 네이버 실제 색인, 개별 계산의 법적 정확성은 확인 범위 밖이다.

### 운영 기준선

| 검사 대상 | 결과                                                                                                                                                              | 해석                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 사이트맵  | 정적 10 + 카테고리 8 + 목록 후속 6 + 글 93 + 도구 23 + 로또 통계 1 = **141**                                                                                      | 중복 0, 3xx·4xx·5xx 0, lastmod 126개                                       |
| 대표 주소 | 141개 전부 self-canonical 1개, robots·googlebot 모두 index/follow, X-Robots-Tag 차단 없음                                                                         | 현재 공개 의도와 일치. Google이 선택한 대표 URL은 별도 확인                |
| 제목·설명 | 고유 title 141개, 고유 description 135개, H1 없는 페이지 1개                                                                                                      | 블로그 1~5, 주차 1~3의 설명만 그룹 내 반복. 로또 H1은 JS 후에도 없음       |
| 링크 거리 | 홈 1개, 한 번 23개, 두 번 47개, 세 번 70개                                                                                                                        | 고립 0개. 어떤 문맥에서 연결했는지는 별도 문제                             |
| JSON-LD   | 최상위 객체 737개 파싱 성공. WebSite·Organization 각각 141, BreadcrumbList 140, BlogPosting 93, WebPage 48, WebApplication 26, FAQPage 108, HowTo 24, ItemList 16 | 문법만 확인한 수치. 리치 결과 적격성은 별도                                |
| 이미지    | 141개 모두 OG와 Twitter 이미지 URL 일치. 고유 137개 모두 HTTP 200, 1200×630, WebP 10개·PNG 127개                                                                  | 검색 썸네일 선택은 별도. HTML img에 alt 누락 0, 문구 품질은 표본 검토 필요 |
| RSS       | 200, XML 파싱 성공, 항목 93개, 글 경로와 일치                                                                                                                     | 자동 발견 링크와 갱신일은 개선 가능                                        |

**유지할 정책.** `/api/`·`/_next/` 차단 안에서 `/api/og/`, `/_next/image`, `/_next/static/` 예외를 유지한다. 금리, 입주 플래너, home-check, OG 제작기는 표본상 noindex/nofollow다. 로또 회차 1은 noindex/follow, 통계는 색인 허용이다. `/places`와 `/blog?page=999`는 404, 기존 고양어린이박물관 상세는 대응하는 주차 글로 308이다. 매핑 40건 전체는 계약 테스트로 확인했다. `/blog/places`는 유지 중인 글 카테고리다. 기존 혜택·육아·주차 글을 일괄 삭제하거나 검색에서 빼지 않는다.

## 3. P0 접속과 리디렉션

### A. www 없는 호스트

- `https://zento.kr/`에서 curl과 Wigolo는 TLS 오류, Chromium은 `ERR_SSL_PROTOCOL_ERROR`를 반환했다. `http://zento.kr/`는 이 실패 지점으로 301을 보낸다. `http://www.zento.kr/`는 정상 HTTPS 대표 주소로 301 후 200이다.
- `config/env/public.ts`, `config/site.ts`의 대표 주소는 `https://www.zento.kr`로 유지한다. DNS의 루트 레코드, 호스팅 도메인 별칭, 두 호스트의 인증서 적용 범위와 갱신 상태를 운영 콘솔에서 확인한다. 원인은 아직 특정하지 못했다. HTTPS 연결이 성립해야 해당 호스트에서 리디렉션을 보낼 수 있다.
- 별칭의 HTTPS가 정상화되면 경로와 공개 쿼리를 유지해 대표 호스트로 영구 이동한다. 홈과 `/blog?page=2`에서 네 조합을 확인한다. 인증서 오류를 무시하는 옵션은 쓰지 않는다. 배포 위험이 있으면 DNS·별칭 변경 전 설정으로 복구하고 www 응답을 먼저 확인한다.

### B. 블로그 첫 페이지

| GET                                                | 기존 로컬 프로덕션 빌드                           | 운영                           |
| -------------------------------------------------- | ------------------------------------------------- | ------------------------------ |
| `/blog?page=1`                                     | 308 → `/blog`                                     | 308 → 자기 자신                |
| `/blog/parking?page=1`                             | 308 → `/blog/parking`                             | 308 → 자기 자신                |
| `/blog?utm_source=seo-test&page=1&tag=one&tag=two` | 308 → `/blog?utm_source=seo-test&tag=one&tag=two` | 원래 쿼리 전부 유지, 자기 자신 |
| `/blog?page=2`                                     | 200                                               | 200, 자기 자신이 canonical     |

첫 두 URL은 3회 제한을 넘겨도 반복됐다. 사이트맵에는 `?page=1`이 없다. `lib/blog/list-page.server.ts`의 `permanentRedirect`와 `tests/e2e/seo/pagination-routes.spec.ts`는 올바른 목표를 이미 정의한다.

1. `tests/live/seo`에 명시적 플래그가 있어야 실행되는 검사를 먼저 추가한다. 첫 Location을 절대 URL로 해석해 원본과 비교하고 최종 200과 canonical까지 확인한다.
2. `next start`, Netlify 미리보기, 운영의 첫 응답을 대조한다. `netlify.toml`, Next 어댑터와 배포 계층에서 쿼리가 다시 붙는 지점을 확인한 뒤 한 곳에서만 제거한다. 원인 확인 전 앱 리디렉션을 중첩하지 않는다.
3. `page=1`만 제거하고 반복된 다른 파라미터는 보존한다. 잘못된 페이지·중복 page·미등록 카테고리는 기존 404를 유지한다. 영구 응답을 캐시하기 전에 미리보기에서 검증한다. 반복 시 규칙을 되돌리고 해당 캐시만 확인한다.

```sh
curl -sS -o /dev/null -D - 'https://www.zento.kr/blog?page=1'
curl -sS -L --max-redirs 3 -o /dev/null -D - 'https://www.zento.kr/blog/parking?page=1'
curl -sS -L --max-redirs 3 -o /dev/null -D - 'https://zento.kr/blog?page=2'
```

## 4. P1 검색에서 약속한 내용과 실제 기능

### C. 글과 계산 가정

홈에서 직접 연결한 글 4편 중 아래 2편의 제품 설명이 현재 코드와 다르다. 다음 숫자는 Zento의 초기 설정을 대조한 값이다. 법정 부담 비율이나 당일 시장 할인율로 사용하지 않는다.

| 대상                                                                            | 확인한 차이                                                                                                                        | 구현과 검증                                                                                                                                           |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content/posts/investment/national-housing-bond-cost-guide.md` 53~62행          | 글에는 할인율 12% 고정. `modules/tools/home-buying-funds-calculator/domain/taxes.ts`의 기본 가정은 14%이며 변경 가능               | 과거 예시와 기본값을 구분한다. 같은 매입액 780만 원의 12%는 93만 6천 원, 14%는 109만 2천 원이다. 기본·변경 입력 결과와 표·설명을 대조한다             |
| `content/posts/investment/apartment-purchase-extra-costs-checklist.md` 82·110행 | 글에는 중개보수 부가세 제외, 계약서 인지세 절반. `client/hooks/useHomeBuyingFundsCalculator.ts` 126~130행은 포함·전액              | 새 탭 기본값과 사용자가 선택할 수 있는 분담 조건을 구분한다. 본문·예시·결과표를 같이 검토한다                                                         |
| `/tools/affordable-home-price-calculator`                                       | `page.tsx`는 공시 범위 양 끝의 산술 중간값 또는 대체값을 사용한다. `AffordableHomePriceForm.tsx`는 항상 공시 중간값이라고 설명한다 | `modules/mortgage-rates/domain/summary.ts`의 출처·공시월·신선도·표본 여부를 전달한다. 자료 누락 시 가정값임을 표시하고 정상·지연·누락 상태를 검증한다 |

**연말 검토.** `modules/tools/*/domain/policies.ts` 중 DSR, 매수·전세 정책대출, 청약 가점·순위, 양도·보유·증여·상속세 9종에 2026-12-31까지의 지원 구간이 있다. 이는 코드의 지원 범위다. 제도 자체의 종료로 해석하지 않는다. 공식 원문과 적용일을 확인한 뒤 정책값·도구 설명·연도 표시·FAQ와 예시를 함께 갱신한다. 확인 전에는 기존 적용 기준과 이후 날짜의 한계를 명시한다. 연도만 일괄 교체하지 않는다. 12월 31일·1월 1일 경계에서 결과와 안내를 검사한다.

### D. 초기 HTML과 JSON-LD

| 화면        | 초기 본문의 일치 질문 수 / JSON-LD 질문 수 | JS 실행 후                  | 작업                                                                                                                              |
| ----------- | ------------------------------------------ | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 대출        | 0/9                                        | 0/9, 별도 질문 6개가 표시됨 | `LoanCalculatorFAQ.tsx`와 `domain/manifest.ts`의 질문·답변을 하나로 합친다. 이미 지원하는 상환 방식의 ‘향후 확장’ 문구를 정정한다 |
| DSR         | 0/9                                        | 9/9                         | 폼만 Suspense 안에 두고 설명·링크·FAQ를 서버에서 제공한다                                                                         |
| 예적금      | 0/10                                       | 10/10                       | 같은 방식으로 분리한다. 예적금 가이드에서 계산기로 돌아가는 링크를 검증한다                                                       |
| 끝자리 게임 | 0/5                                        | 0/5                         | 화면에서 제공하지 않는 FAQ 마크업은 생략한다. HowTo의 20명과 실제 최대 15명도 일치시킨다                                          |

공백을 제거한 질문 문자열 기준이다. 질문의 의미가 일부 겹칠 수 있다. 대출·DSR·예적금은 초기 설명과 제목은 보이지만 관련 글 링크 2·2·1개와 FAQ가 폼 로딩 경계 안에 있다. `app/(site)/tools/{loan-calculator,dsr-calculator,savings-calculator}/page.tsx`에서 `home-buying-funds-calculator/page.tsx`의 분리 패턴을 따른다. JS 비활성 상태에서 질문과 글 링크를 확인하고, 활성 상태에서 중복 없이 계산과 아코디언이 동작해야 한다. 과거 미색인의 원인이 이 구현이라고 단정하지 않는다.

**스키마별 정책**

- `WebSite`와 `Organization`의 기존 `#website`·`#organization` ID를 유지한다. `WebPage.isPartOf`와 발행자 참조를 같은 ID로 연결한다. `BreadcrumbList`는 실제 상위 경로와 이름·순서·절대 주소를 맞추고 마지막 항목의 URL 생략은 허용한다. 목록 `ItemList`는 현 페이지의 항목만 담는다. [사이트명](https://developers.google.com/search/docs/appearance/site-names)과 [탐색경로](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)는 다른 기능이다.
- `lib/seo/structured-data.ts`의 `BlogPosting.author`는 93편 모두 Person이다. 편집실 86편은 실제 운영 주체를 확인해 Organization과 소개 URL을 쓰고 관리자 6편·투자분석 1편은 작성 주체를 확인한다. 개인 필자라면 화면에 표시한 실제 이름과 프로필을 연결한다. 허구의 전문가나 검수자를 만들지 않는다. [Article 지침](https://developers.google.com/search/docs/appearance/structured-data/article)을 따른다.
- [Google 변경 이력](https://developers.google.com/search/updates)에서 FAQ 리치 결과 종료를 확인했다. [HowTo 노출도 종료됐다](https://developers.google.com/search/blog/2023/08/howto-faq-changes). 질문과 단계 안내는 사용자에게 유용하면 유지한다. `modules/tools/catalog/server.ts`와 `domain/structured-data.ts`의 일괄 생성·필수 검사를 조건부로 바꾸고 `/faq`의 질문 154건 중 고유 153건을 정리한다. 도구 상세와 중복되는 질문은 해당 도구로 연결한다. `lib/blog/markdown.ts`의 FAQ 추출은 다음 섹션과 편집자 표기 앞에서 끝내거나 자동 생성을 중단한다. `sample-prompt.md` 마지막 답변으로 회귀 검증한다.
- WebApplication 26개에서 평점·리뷰를 찾지 못했다. [Google 소프트웨어 앱 리치 결과](https://developers.google.com/search/docs/appearance/structured-data/software-app)의 요건을 충족하지 않는다. 의미상 적합한 마크업은 유지할 수 있다. 별점 확보를 목적으로 수치를 생성하지 않는다.
- `tests/contracts/tool-catalog.test.mjs`와 `public-surface.test.mjs`에서 FAQ·HowTo 존재를 일률적으로 강제하는 부분은 화면 일치 여부로 바꾼다. [구조화 데이터 정책](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)에 따라 파싱, 어휘 유효성, Google 지원 유형과 실제 노출을 각각 구분한다.

## 5. P1 검색 의도, 내부 링크와 제목

### E1. Google 결과에서 확인한 차이

2026-12-22 한국어 데스크톱 검색의 한 시점 표본이다. 지역·개인화·시점에 따라 결과가 달라진다. 표본 위치로 상시 순위를 추정하지 않는다.

- `zento.kr` 검색에서 사이트명은 도메인으로 표시됐다. 홈의 제목은 운영 title과 같았고 설명은 본문의 단지 찾기와 부대비용 안내를 사용했다. 소개·도구·블로그·FAQ·혜택은 각각 검색 결과로 확인됐다. 혜택과 도구 결과에 이전 표현이 일부 남아 있어 다음 크롤링 뒤 다시 비교한다. 브랜드 결과 아래 묶인 사이트링크로 집계하지 않았다.
- `주택 구입 비용 계산기` 검색에서 Zento는 `주택 구입 비용 계산기 – 아파트 매매 취득세 - Zento`로 표시됐다. 운영 title의 `·부대비용 계산`은 보이지 않았고 경로는 `도구`로 표시됐다. 두 검색 모두 Zento 제목 링크에서 26×26 아이콘을 확인했다. 큰 대표 썸네일 노출은 확인하지 못했다.
- 같은 검색에 노출된 [당근부동산](https://realty.daangn.com/tools/purchase-cost)은 계산 항목과 근거·자주 묻는 질문을 하나의 흐름으로 설명한다. [내집연구소](https://wizwhale.com/tools/purchase-cost/)는 비교 표본으로 가격별 사례와 제외 항목을 분리한다. Zento는 **필요 현금과 잔금까지의 부족액**을 어디서 어떻게 확인하는지 먼저 보여준다. 경쟁 페이지의 특정 구성이 순위의 원인인지는 알 수 없다.

### E2. 대표 목적별 이동 경로

운영 초기 HTML의 main 안에서 계산기 21개 중 다른 도구로 연결되는 고유 주소가 0개인 곳은 14개, 1개는 1곳, 20개는 6곳이다. 93개 글에서 직접 연결된 계산기는 8종, 글로 연결하는 계산기는 5종, 서로 연결한 계산기·글 조합은 9쌍이다. 매매와 이사 허브로 연결하는 글 본문 링크는 0개다.

| 검색자의 질문                           | 대표 경로                                                                             | 다음에 갈 수 있어야 하는 곳                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 집을 사려면 무엇부터 준비할까           | `/` → `/home-buying`                                                                  | 예산부터 정하기, 매물 가격으로 계산하기, 계약 전 체크리스트           |
| 내 소득과 현금으로 얼마까지 가능한가    | `/tools/affordable-home-price-calculator`                                             | 주담대 한도와 아파트 탐색. 부대비용 글과 대출 총이자 글에서도 진입    |
| 이 집을 사려면 현금이 얼마나 필요한가   | `/tools/home-buying-funds-calculator`                                                 | 취득세·중개보수, 부대비용 가이드, 매수 리포트                         |
| 대출은 얼마나 가능하고 매월 얼마를 내나 | `/tools/mortgage-limit-calculator`, `/tools/dsr-calculator`, `/tools/loan-calculator` | 한도 → 조건별 상환 → 이자 비교. 세 URL의 범위를 제목에서 구분         |
| 단지의 실거래와 매수 가능성은 어떤가    | `/home-buying/apartments` → `/home-buying/apartments/report`                          | 단지 미선택 상태에서도 리포트 설명과 가상 사례로 진입                 |
| 잔금과 입주일에 무엇이 필요한가         | `/moving`                                                                             | 일정·공식 신청처·플래너로 연결. 개인 일정과 금액은 색인 대상에서 제외 |

- `modules/home/ui/HousingHomeScreen.tsx`는 출발점, `app/(site)/home-buying/page.tsx`는 순서와 실제 사례를 제공하도록 구분한다. `/blog/investment`는 기존 주소를 유지하고 매매·대출 글을 선별해 연결한다. 검색어 경쟁 여부는 같은 질의에 두 URL이 실제로 번갈아 노출되는지 확인한다.
- 리포트로 연결되는 일반 링크 출처는 소개·FAQ·토지거래허가 글 3곳이다. 탐색과 매매 첫 화면에 ‘매수 자금 리포트 미리 보기’ 링크를 제공한다. 입력값 전달 버튼은 유지한다. 개인 금액·주소·자산·소득을 href, canonical, OG, 스키마, 분석 이벤트에 넣지 않는다.
- `CalculatorCategoryLinks.tsx`와 `app/(site)/tools/_components/CalculatorPage.tsx`에서 결과를 내기 전에도 다음 과업 2~4개와 관련 가이드가 보이도록 한다. 전체 도구는 `/tools`로 연결한다. 링크를 줄일 때 홈에서 세 번 안에 도달하던 기존 주소가 멀어지거나 고립되지 않는지 재측정한다.
- [사이트링크는 Google이 자동 선택한다](https://developers.google.com/search/docs/appearance/sitelinks). 제목·H1·탐색 이름·[앵커](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)를 정돈한다. 메뉴 순서나 ItemList가 검색 부가 링크를 지정하지 않는다. [종료된 검색창](https://developers.google.com/search/blog/2024/10/sitelinks-search-box)을 위해 SearchAction을 추가하지 않는다. 지역·단지 조합별 빈 URL 대량 생성도 보류한다.

### E3. 메타데이터 수정안

아래는 검증할 문안 초안이다. `lib/seo/site-section-seo.ts`, 각 `domain/manifest.ts`, `modules/tools/catalog/domain/metadata.ts`, `lib/seo/metadata.ts`에서 제목·설명·OG와 본문 도입부를 같은 범위로 맞춘다. 브랜드 접미사는 템플릿에서 한 번만 붙인다.

| 대상           | 제목 후보                                            | 설명 후보                                                                                                                 |
| -------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 홈             | Zento 주택 구입 비용과 이사 준비                     | 아파트 단지를 찾거나 매매가로 취득세와 중개보수를 계산하세요. 현금과 소득을 입력하면 예산과 월 상환액도 살펴볼 수 있어요. |
| 아파트 탐색    | 서울·경기 아파트 실거래가 조회와 매수 비용 계산      | 서울 25개 구와 경기 지원 지역에서 단지를 찾고, 면적별 최근 거래와 매수에 필요한 현금을 확인하세요.                        |
| 주택 구입 비용 | 주택 구입 비용 계산기 – 취득세부터 필요 현금까지     | 매매가와 대출금을 입력하면 취득세, 중개보수, 등기 비용을 합쳐 집을 살 때 필요한 현금을 보여드립니다.                      |
| 매수 리포트    | 아파트 매수 자금 리포트 – 잔금 부족액과 월 여유 자금 | 계약부터 입주까지 필요한 돈과 대출 상환 후 남는 생활비를 확인하세요. 가상 사례로 먼저 살펴볼 수 있습니다.                 |

- 홈의 현재 설명은 매매가 하나로 DSR·청약까지 계산한다고 읽힐 수 있다. 탐색은 서울만 언급하지만 `data/apartments/districts/index.json`에 서울 25개·경기 32개 시군구 코드가 있다. 경기 전역 지원으로 확대 해석하지 않는다. 탐색의 WebPage·WebApplication, FAQ와 화면 안내도 확인한다.
- `/blog/consumer`는 발행된 9편의 품질·안전 비교 중심으로, `/blog/lotto`는 실제 1편의 AI 추천 활용 범위로 설명을 정정한다. 로또 도구에 페이지 기능을 설명하는 H1을 추가한다. 목록 후속 페이지는 페이지별 title과 canonical을 유지하고 요약이 유용할 때만 설명을 구분한다.
- Google은 [제목 링크](https://developers.google.com/search/docs/appearance/title-link)와 [스니펫](https://developers.google.com/search/docs/appearance/snippet)을 본문 등에서 구성할 수 있다. 글자 수나 meta keywords 개수를 통과 조건으로 두지 않는다. 기존 유입이 있는 비용 계산기는 내용 오류를 먼저 고치고 제목 실험은 별도 배포한다.

## 6. F·G 운영과 이미지 개선

### 사이트맵·색인 관리

1. `lib/seo/sitemap.ts`, `app/(meta)/sitemap.ts`, `modules/tools/catalog/domain/structured-data.ts`가 실제 본문·계산 변경일을 사용하도록 한다. 대출은 12월 14일 `1aa75ce`에서 변경했지만 운영 dateModified는 3월 6일, DSR은 12월 11일 `08556b0` 이후에도 3월 12일이다. `publishedAt`·정책 확인일·실질 수정일을 분리한다. 글과 도구의 수정일을 화면, JSON-LD, XML에서 대조한다. 근거 없는 날짜는 생략한다. [Google은 priority와 changefreq를 무시한다](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
2. `/mortgage-rates`는 운영에서 11월 공시를 표시하지만 자동 갱신 확인 전에는 noindex와 사이트맵 제외를 유지한다. GitHub에서 `collect-mortgage-rates.yml` 최근 3회는 성공했고 `deploy-netlify.yml`은 수동 비활성 상태였다. 변경이 있는 수집 실행 → 커밋 → 실제 배포 경로 → 운영 표시월을 추적한다. 다른 배포 경로의 존재와 최신 변경 반영은 별도 확인한다. 워크플로를 임의로 켜지 않는다.
3. 은행 공시와 시장 지표의 실제 가용 범위, 자료 지연·누락 시 안내, 출처와 회복 과정을 확인한다. 통과하면 금리 페이지의 메타·WebPage 설명, robots, sitemap, 테스트·계약표를 함께 전환한다. 실패 시 현 정책 유지, 공개 후 장기 중단 시 이전 정책으로 복구한다. 단기 지연 때마다 색인을 토글하지 않는다.
4. [사이트맵 보고서](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Azento.kr)에서 마지막 읽기 날짜와 발견 수를 기록하고 [페이지 색인 보고서](https://support.google.com/webmasters/answer/7440203)를 해당 XML로 필터한다. 알려진 전체 URL에는 종료·이전 주소가 섞인다. 미색인 목록은 URL 검사에서 최근 크롤링, 참조 페이지, 선택된 canonical과 렌더링을 확인한다. 실제 수정과 배포를 검증한 뒤 [핵심 URL만 재크롤링 요청](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)한다.
5. `app/rss.xml/route.ts`의 lastBuildDate는 피드 내용의 실질 변경일을 사용하고 stale-while-revalidate의 유효시간을 명시한다. 운영 응답은 Cache-Control이 public으로 관측돼 CDN 동작도 대조한다. 블로그 HTML에서 RSS 자동 발견 링크를 제공한다. `app/(site)/blog/page.tsx`의 매 페이지 전량 noscript 링크는 현재 페이지 카드와 페이지 이동만으로 모든 글을 방문할 수 있는지 확인한 뒤 축소한다. 검색·필터는 유지한다.

### 검색 이미지·아이콘과 속도

- 홈의 고유 아이콘 링크 7개와 Organization 로고는 모두 200이다. [파비콘](https://developers.google.com/search/docs/appearance/favicon-in-search), 게시자 로고, 공유용 카드, 본문 대표 이미지를 각각 검증한다. `max-image-preview:large`는 현재 141개 모두에 설정돼 있다.
- 글 93편 모두 `BlogPosting.image`와 `og:image`가 같은 동적 블로그 카드 URL을 쓴다. 72편은 HTML 이미지가 이 카드 1장뿐이다. `content/posts/investment`의 부대비용·채권 글에 비용 구성표와 매입액 대비 할인 비용 도표를 먼저 적용한다. 실제 수치를 본문 표와 맞추고 한글 대체 텍스트와 설명을 제공한다.
- `components/blog/PostContent.tsx`, `lib/seo/og.ts`, `lib/seo/og-renderer.tsx`, `app/api/og/{blog,tools,custom}`에서 실제 본문 이미지가 있으면 우선하도록 검토한다. 제목 카드 fallback은 유지한다. [Google 이미지 지침](https://developers.google.com/search/docs/appearance/google-images)에 따라 내용에 맞는 선명한 이미지를 사용하고 글자 위주 카드는 줄인다. 원본에서 1:1·4:3·16:9 크롭과 모바일 공유 미리보기를 확인한다. 이미지 발견 문제가 남을 때만 실제 sitemap 엔트리에 images를 추가한다. 미사용 `generateImageSitemapXml`은 빈 문자열을 반환한다.
- [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals)는 모바일·데스크톱 실사용자 75백분위 LCP 2.5초 이하, INP 200ms 이하, CLS 0.1 이하를 목표로 한다. 데이터가 부족하면 홈·계산기·탐색·대표 글을 같은 모바일 조건에서 각각 3회 측정해 중앙값을 배포 전후 비교한다. Lighthouse 실험값으로 실사용 INP를 판정하지 않는다.

## 7. 배포와 검증 체크리스트

- [ ] **수정 전** 실패하는 동작 검사를 먼저 만든다. 외부 경계만 대체하고 실제 페이지 응답과 사용자가 볼 수 있는 상태를 검증한다. 기존 `node --test lib/seo/*.test.mjs lib/seo/*.test.ts tests/contracts/{places-shutdown,public-surface,tool-catalog}.test.mjs` 59건은 모두 통과했다. 이 검사는 운영 308 반복을 잡지 못한다.
- [ ] **자동 검증** `tests/e2e/seo/indexing.spec.ts`와 `pagination-routes.spec.ts`에서 첫 페이지·후속·오류·중복 쿼리, 정확한 canonical과 JSON-LD URL, JS 전후의 질문·링크를 확인한다. 사이트맵의 모든 URL을 파싱해 중복·비정상 응답·noindex·차단·잘못된 대표 URL·미래 날짜가 0인지 확인한다. 건수 141은 현재 기준선이며 고정 상수가 아니다.
- [ ] **검색 표시 검사** [Schema Markup Validator](https://validator.schema.org/)와 [Rich Results Test](https://search.google.com/test/rich-results)에서 홈·비용 도구·아파트·글·목록을 표본 검사한다. 지원 대상의 신규 오류는 0건이어야 한다. 미지원 유형과 실제 앱 리뷰가 없어 충족하지 못하는 요건은 별도 기록한다.
- [ ] **구현 PR** `pnpm format:check`, `pnpm type-check`, `pnpm lint:check`, `pnpm test:architecture`, `pnpm test:contracts`, `pnpm test:integration`, 관련 단위 테스트, `pnpm test:e2e`, `pnpm build`를 실행한다. URL·노출 계약 변경 시 `docs/architecture/public-contract-matrix.md`, `project-map.md`, `AGENTS.md`와 `rules/changelog.md`를 대조한다.
- [ ] **배포 직후** A·B의 운영 검사와 사이트맵·RSS·관련 이미지 검사를 수행한다. apex 실패, 반복 이동, 대량 noindex 또는 잘못된 canonical이 새로 생기면 해당 배포를 되돌린다. 기존 noindex 경로와 개인 입력 보호가 유지되는지 다시 확인한다.
- [ ] **7일·14일** 사이트맵 재수집과 주요 URL 발견·크롤링·색인 전환을 별도로 기록한다. 특히 리포트, 집값, 주담대 한도, 예적금을 추적한다. 카테고리·페이지네이션 미색인은 실제 글 발견에 영향을 주는지 먼저 확인한다.
- [ ] **28일 이후** 같은 검색어·기기·국가·평균 순위 구간에서 변경 전후 노출·클릭·CTR과 계산 시작·완료, 탐색→리포트 이동을 비교한다. 구성 변화와 신규 URL의 관측 기간을 명시하고 기존 로또·주차 유입도 함께 본다. 표본 부족 시 제목 교체를 확대하지 않는다.

**완료 기준은 접속 오류 해소, 검색에 공개한 설명과 실제 제품의 일치, 핵심 URL 발견 상태의 추적 가능성이다.** 순위와 부가 링크는 그 뒤에 관찰할 성과 지표다.
