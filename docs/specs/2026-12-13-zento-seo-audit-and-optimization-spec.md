# Zento (`zento.kr`) SEO 감사 보고서 및 최적화 스펙

기준일: `2026-12-13`  
감사 방법론: `coreyhaines31/marketingskills/seo-audit` v2.3.1 (`SKILL.md`, `technical-seo.md`, `on-page-and-content.md`, `title-tags.md`)  
대상 범위: 전체 공개 라우트(`app/**`), SEO 인프라(`lib/seo/**`, `config/**`), 도구 카탈로그 및 21개 매니페스트(`modules/tools/**`), 블로그 포스트 92건(`content/posts/**`), PWA/RSS/Sitemap/Robots/JSON-LD

---

## 1. Executive Summary

### 1.1 전반적 SEO 건강도 평가

Zento는 `2026-12-10` 주거·생활비 플랫폼 전환 이후 핵심 기술적 SEO 기반(동적 `sitemap.xml`, `robots.txt`, 페이지별 고유 `canonical`, `no-store`/`noindex` 분리, `E9` 개인금액 URL 비노출 계약, `BlogPosting`/`WebApplication`/`FAQPage`/`HowTo`/`BreadcrumbList` JSON-LD, 전용 OG 이미지 시스템)을 안정적으로 갖추고 있다.

그러나 **`2026-12-10 ~ 2026-12-13` 사이 신규 부동산 계산기 11종이 빠르게 추가되고 기존 육아 리브랜딩 자산과 공존하면서** 다음과 같은 검색 성과 저해 요인이 누적되었다.

### 1.2 최우선 개선 과제 Top 5

1. **로또 회차별 1,202개 대량 페이지(`/tools/lotto/round/[round]`) 색인 희석 및 허위 데이터 표기** (`Priority: High`)
   - 사이트맵에는 미포함이지만 HTML 메타가 `index, follow`로 열려 있고, 모든 회차 페이지가 부모 `/tools/lotto`의 `FAQPage`·`HowTo`·`WebApplication.url` 스키마를 중복 출력하며 `"데이터: 샘플"`, `"2009년 ~ 2023년"`이라는 잘못된 문구(실제 `lib/lotto/lotto_draws.json`은 2002~2026년 1,202회차 동행복권 데이터)를 노출한다.
2. **신규 부동산 계산기 9종의 `seoTitle` 누락 및 빈약한 메타 키워드·FAQ** (`Priority: High`)
   - 21개 도구 중 9개(`rent-tax-credit-calculator`, `jeonse-guarantee-calculator`, `rental-yield-calculator`, `purchase-policy-loan-eligibility`, `jeonse-policy-loan-eligibility`, `subscription-score-calculator`, `subscription-priority-checker`, `gift-tax-calculator`, `inheritance-tax-calculator`)에 검색 의도형 `seoTitle`이 없고, `keywords` 4~5개·`faq` 2~3개·`estimatedTime` 누락 상태이다.
3. **`/benefits` 및 `/faq` 페이지의 도메인 정합성·내부 연결 누락** (`Priority: High`)
   - `/benefits`가 구 육아 리브랜딩 문구·오탈자(`"카테고리별 는"`, `"육아 혜택 입니다."`)와 종료된 `places` 언급을 유지하고 있으며, `/faq`의 `FINANCE_TOOL_FAQ_GROUPS`가 17개 부동산·금융 도구 중 5개만 수록하고 있다.
4. **블로그 카테고리 메타데이터 일반화, 크롤링 링크 부재 및 마크다운 누수** (`Priority: High`)
   - `/blog/[category]`가 전 카테고리 동일한 일반 템플릿 메타데이터와 `ItemList` 스키마 부재 상태이며, `/blog`의 `CategoryFilter`가 `<button>`으로만 동작해 크롤러가 카테고리 허브로 이동하기 어렵다. 또한 `content/posts/ai-image-creator/sample-prompt.md`에 본문 중복 `# H1`과 편집 프롬프트 잔재(`## JSON-LD`, `## Humanizer 검수 결과`, `## 최종 체크리스트`)가 노출되고 있다.
5. **PWA 매니페스트 404 아이콘·RSS XML 비규격·구조화 데이터 보강** (`Priority: Medium`)
   - `public/asset/manifest.json`의 `"name": "App"`과 존재하지 않는 `/android-icon-*.png` 6개 경로, `app/(site)/layout.tsx`의 `sizes="192x192"` 크기 불일치(실제 48×48), `app/rss.xml/route.ts` XML 이스케이프 누락 및 비표준 `<author>`, `/` `WebPage` 및 `/moving` `HowTo` 스키마 부재, 블로그 페이지 내 중복 `<footer>` 랜드마크.

### 1.3 사용자 확정 전략 결정 사항

| 항목                             | 확정 방향                                                                                                                                                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1. `/benefits` 방향             | 기존 육아 혜택 카드를 유지하되 **`생활·육아·주거 혜택·지원금`**으로 확장·정비, 정책대출·월세 세액공제·생애최초 취득세 감면·혼인·출산 증여공제 도구 연결, 종료된 `places` 언급 및 오탈자 제거 (색인 유지)                          |
| A2. `/tools/lotto/round/[round]` | 1,202개 회차 페이지를 **`noindex, follow`** 처리하여 주제 희석·중복 스키마 차단, `/tools/lotto` 및 `/tools/lotto/stats`는 색인 유지, 실제 `동행복권`·`2002~2026` 데이터 표기 복구 및 서브페이지 중복 `FAQPage`/`HowTo` 제거       |
| A3. 메타데이터·계약 개편         | 전체 섹션 + 21개 도구 `domain/manifest.ts` + 블로그 8개 카테고리 메타데이터 전면 최적화 및 `tests/contracts/public-surface.test.mjs`, `tests/contracts/tool-catalog.test.mjs`, `docs/architecture/public-contract-matrix.md` 갱신 |
| A4. 블로그 콘텐츠·내부 링크      | 기존 92개 포스트 전체 색인 유지, 카테고리 맞춤 SEO 메타데이터 + `/blog` 크롤링 링크 추가 + 중복 H1/편집 잔재 제거 + 부동산 도구 ↔ 관련 가이드 양방향 내부 링크 강화                                                               |

---

## 2. Technical SEO Findings

### T-01. 로또 회차별 1,202개 페이지 Index Bloat 및 허위 데이터 표기

- **Issue**: `/tools/lotto/round/1~1253`(1,202개 SSG 경로)이 `index, follow` 상태로 남아 있으며, 화면에 `"데이터: 샘플"`, `/tools/lotto/stats`에 `"2009년 ~ 2023년 회차 데이터"`가 하드코딩되어 있다.
- **Impact**: High (주거·부동산 중심 도메인에서 1,200여 개 박약한 로또 회차 페이지가 색인 경쟁력 및 크롤링 품질 신호를 희석; 부정확한 연도·샘플 표기로 E-E-A-T 훼손)
- **Evidence**: `app/(site)/tools/lotto/round/[round]/page.tsx`, `app/(site)/tools/lotto/stats/page.tsx`, `lib/lotto/lotto_draws.json` (1회 2002년 ~ 1253회 2026년, `source: "동행복권"`, 총 1,202건 확인)
- **Fix**:
  1. `app/(site)/tools/lotto/round/[round]/page.tsx` 메타데이터에 `robots: { index: false, follow: true }` 적용.
  2. 회차 페이지 상단 문구를 `추첨 연도: {roundData.drawYear}년 · 출처: {roundData.source ?? '동행복권'}`로 수정.
  3. `/tools/lotto/stats` 페이지의 데이터 기준 안내를 `rounds` 배열에서 실제 최소/최대 연도(`2002년 ~ 2026년`)와 회차 수(`1,202개 회차`), `동행복권 당첨 데이터`로 동적 표기.
- **Priority**: 1 (Critical)

### T-02. PWA Web App Manifest 및 아이콘 크기 불일치·404 경로

- **Issue**: `public/asset/manifest.json`의 `"name"`이 `"App"`이고, 선언된 6개 아이콘 경로(`/android-icon-36x36.png` ~ `/android-icon-192x192.png`) 모두 실제 `public/` 루트에 존재하지 않아 404가 발생한다. `app/(site)/layout.tsx`의 `<link rel="icon" sizes="192x192" href="/asset/android-icon-48x48.png" />`도 실제 48×48px 파일을 192×192로 선언하고 있다.
- **Impact**: Medium (브라우저·검색엔진 파비콘/PWA 메타 수집 오류 및 불필요한 404 로그)
- **Evidence**: `public/asset/manifest.json`, `app/(site)/layout.tsx`, `sips -g pixelWidth -g pixelHeight public/asset/*.png` 실행 결과 (`android-icon-48x48.png` 48×48, `apple-icon.png` 192×192, `apple-icon-152x152.png` 152×152, `logo.png` 1024×1024)
- **Fix**: `manifest.json`을 Zento 한국어 앱 정보 및 실존하는 `/asset/*.png` 아이콘 경로·실제 픽셀 크기로 교체하고, `app/(site)/layout.tsx` 아이콘 선언도 실제 크기에 맞춘다.
- **Priority**: 2 (Medium)

### T-03. RSS 2.0 XML 이스케이프 누락 및 비표준 `<author>` 형식

- **Issue**: `app/rss.xml/route.ts`에서 `<title>${SITE_CONFIG.name}</title>`, `<description>${SITE_CONFIG.description}</description>`, `<category>${tag}</category>`가 XML 이스케이프 없이 출력되며, `<author>${post.author}</author>`가 RSS 2.0 규격(이메일 주소 포함)을 충족하지 않는다.
- **Impact**: Medium (태그/설명 내 `&`, `<`, `>` 포함 시 피드 파서 오류 유발 가능)
- **Evidence**: `app/rss.xml/route.ts`
- **Fix**: `escapeXml()` 헬퍼로 XML 텍스트 노드를 안전하게 이스케이프하고 `<author>wnsdyd21@gmail.com (${escapeXml(post.author)})</author>` 형식으로 정규화한다. (기존 계약 테스트의 `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">` 문자열은 보존)
- **Priority**: 3 (Medium)

### T-04. Google Search Console 인증 메타 환경변수 지원 누락

- **Issue**: `SITE_VERIFICATION_CONFIG`에 `naver`만 있고 Google Search Console HTML 메타 태그용 환경변수 연결이 주석 처리되어 있다.
- **Impact**: Low–Medium (도메인 DNS 외 메타태그 검증 필요 시 배포 코드 수정 없이 적용 불가)
- **Evidence**: `config/site.ts`, `config/env/public.ts`, `lib/seo/metadata.ts` lines 100–105
- **Fix**: `config/env/public.ts`에서 선택적 `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`을 읽어 `SITE_VERIFICATION_CONFIG.google`에 노출하고, 값이 설정된 경우에만 `app/(site)/layout.tsx` `<head>`에 `<meta name="google-site-verification" ... />`를 렌더링한다.
- **Priority**: 4 (Low)

### T-05. 페이지네이션 대체 링크 처리 점검

2026-12-30에 미사용 헬퍼를 제거했다. 페이지별 canonical과 HTML 링크는 유지한다. 아래는 감사 당시 기록이다.

- **Issue**: `lib/seo/metadata.ts`의 `generatePaginationMetadata`가 사용되지 않고 있으며, `alternates`에 비표준 키를 `as any`로 넣는 레거시 패턴이 존재한다.
- **Impact**: Low (Google은 2019년 이후 `rel="prev/next"`를 색인 신호로 사용하지 않으며, 현재 Zento는 self-referencing `canonical` + `<BlogPaginationNav>` 크롤링 가능한 `<a>` 링크 + 사이트맵 페이지네이션 엔트리로 표준 대응 중)
- **Evidence**: `lib/seo/metadata.ts` lines 152–193, `tests/e2e/seo/pagination-routes.spec.ts`
- **Fix**: 현재의 self-canonical + HTML `<a>` 페이지네이션 구조를 유지하고, 불필요한 `as any` 비표준 `alternates` 확장은 도입하지 않는다.
- **Priority**: 4 (Low)

---

## 3. Structured Data (JSON-LD) Findings

### S-01. 도구 서브페이지(`buildToolSubPageStructuredData`) 스키마 중복·오염

- **Issue**: `/tools/lotto/stats`와 1,202개 `/tools/lotto/round/[round]`가 부모 도구 `lotto`의 `FAQPage`, `HowTo`, `WebApplication`(`url: https://www.zento.kr/tools/lotto`)을 그대로 복사해 출력한다.
- **Impact**: High (동일 `FAQPage`·`HowTo`가 1,200개 이상 URL에 중복 노출되고, 페이지 URL과 `WebApplication.url` 불일치)
- **Evidence**: `modules/tools/catalog/domain/structured-data.ts` lines 256–277
- **Fix**: `buildToolSubPageStructuredData`에서 `application`의 `name`·`description`·`url`을 서브페이지 실제 값(`options.name`, `options.description`, `${site.url}${options.path}`)으로 덮어쓰고, `faq: null`, `howTo: null`로 설정해 중복 스키마 출력을 중단한다.
- **Priority**: 1 (High)

### S-02. 핵심 허브 페이지 JSON-LD 누락 및 `ItemList` 이미지 버그

- **Issue**:
  1. 홈 `/` (`app/(site)/page.tsx`)에 `WebPage` 스키마가 없다.
  2. `Organization`과 `WebSite` 스키마(`lib/seo/structured-data.ts`)에 `@id` 연결이 없다.
  3. `/moving` 4단계 이사 체크리스트에 `HowTo` 스키마가 없다.
  4. `/blog/[category]`에 `ItemList` 스키마가 없으며, `createItemListSchema`가 `post.ogImage`를 `resolveBlogPostOgImage()` 없이 단순 문자열 결합(`SITE_CONFIG.url + post.ogImage`)해 동적 `/api/og/blog/...` 이미지나 `http` URL 처리가 불완전하다.
- **Impact**: Medium
- **Evidence**: `app/(site)/page.tsx`, `app/(site)/moving/page.tsx`, `app/(site)/blog/[category]/page.tsx`, `lib/seo/structured-data.ts` lines 22–46, 292–315
- **Fix**:
  - `Organization`(`#organization`)·`WebSite`(`#website`) `@id` 부여
  - `/`에 `WebPage` JSON-LD 추가
  - `/moving`에 4단계 `HowTo` JSON-LD 추가
  - `/blog/[category]`에 `ItemList` JSON-LD 추가 및 `createItemListSchema`에서 `resolveBlogPostOgImage` 사용
- **Priority**: 2 (Medium)

---

## 4. On-Page SEO, Title Tags & Keyword Findings

### 4.1 Title & Metadata Audit Table (Sections & Blog Categories)

> **규칙**: `app/(site)/layout.tsx`의 `template: '%s | Zento'`가 자동 적용되므로, 아래 Proposed title에는 `| Zento` 접미사를 중복 기재하지 않는다. 핵심 검색 키워드를 앞쪽에 배치한다.

| Page / Route                 | Current title                                             | Proposed title                                                          | Reason                                                                 |
| ---------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `/`                          | `주거·생활비 – 매매 준비, 주담대 금리, 입주·이사 준비`    | `주택 매매·전월세 비용 계산기 – 취득세·주담대 한도·이사 준비`           | 검색 의도가 높은 핵심 계산기·실행 키워드 전면 배치                     |
| `/home-buying`               | `매매 준비 – 평수·필요한 현금·월 상환액 계산`             | `아파트·주택 매매 준비 – 평수 환산·취득세·필요 현금·대출 상환 계산`     | "매매 준비" + "아파트/주택/취득세/평수" 구체 키워드 결합               |
| `/moving`                    | `입주·이사 준비 – 계약부터 전입신고까지 4단계 체크리스트` | `입주·이사 준비 체크리스트 – 잔금·등기·전입신고 4단계 가이드`           | 핵심 검색어("입주·이사 준비 체크리스트", "등기", "전입신고") 전진 배치 |
| `/tools`                     | `도구 모음`                                               | `부동산·주거비 계산기 및 생활 도구 모음 – 취득세·대출·전월세·청약·세금` | 너무 일반적인 `"도구 모음"`을 21개 실제 계산기 검색어로 구체화         |
| `/benefits`                  | `육아 혜택·지원금`                                        | `생활·육아·주거 혜택·지원금 – 정부·지자체 지원 및 세제 혜택 정리`       | 주거·세제(정책대출·월세 세액공제·취득세 감면)와 기존 육아 지원금 통합  |
| `/blog`                      | `블로그`                                                  | `주거·부동산·생활 실전 가이드 블로그`                                   | 일반명사 `"블로그"` 탈피, 주요 클러스터 키워드 반영                    |
| `/blog/investment`           | `투자 카테고리`                                           | `부동산·금융·투자 실전 가이드 – 취득세·매매 부대비용·대출·채권 정리`    | 카테고리별 검색 의도에 맞춘 전용 타이틀·설명 적용                      |
| `/blog/parking`              | `주차 카테고리`                                           | `전국 주요 시설·병원·박물관 주차장 요금·무료 주차·할인 가이드`          | 52개 주차장 글의 실제 검색 쿼리("주차장 요금·무료 주차·할인") 반영     |
| `/blog/benefits`             | `혜택·지원금 카테고리`                                    | `정부·지자체 혜택·지원금 신청 조건 및 공식 출처 가이드`                 | generic `"카테고리"` 제거                                              |
| `/blog/parenting`            | `육아 카테고리`                                           | `영유아 육아·보육·돌봄 실전 체크리스트 및 생활 가이드`                  | 검색 의도 구체화                                                       |
| `/blog/places`               | `아이와 갈 곳 카테고리`                                   | `수도권 아이와 가볼 만한 곳·실내 나들이 장소 비교 가이드`               | 지역·타깃 키워드 명시                                                  |
| `/blog/consumer`             | `소비자 정보 카테고리`                                    | `생활 소비자 정보·환불·절약·서비스 비교 가이드`                         | 검색 의도 구체화                                                       |
| `/blog/lotto`                | `로또 카테고리`                                           | `로또 당첨 통계·확률 분석 및 구매 방법 가이드`                          | 검색 의도 구체화                                                       |
| `/blog/ai-image-creator`     | `AI 카테고리`                                             | `AI 이미지 생성·광고 비주얼 프롬프트 작성 실전 가이드`                  | 검색 의도 구체화                                                       |
| `/about`                     | `Zento 소개`                                              | `Zento 서비스 소개 – 주거·부동산 계산기 및 입주·이사 가이드 운영 기준`  | 브랜드 + 핵심 가치 명시                                                |
| `/faq`                       | `자주 묻는 질문`                                          | `자주 묻는 질문 (FAQ) – 부동산·대출·세금 계산기 및 입주·이사 안내`      | 핵심 주제 범위 명시                                                    |
| `/tools/lotto/stats`         | `로또 번호 통계 추천`                                     | `로또 번호 통계·출현 빈도 분석 – 핫넘버·콜드넘버 조회`                  | 실제 제공 기능(출현 빈도, 핫/콜드넘버) 중심 개선                       |
| `/tools/lotto/round/[round]` | `로또 N회 번호 분석`                                      | `로또 N회 당첨번호·보너스 번호·패턴 분석`                               | 검색 패턴 반영 (메타 robots는 `noindex, follow`)                       |

### 4.2 Tool Manifest Title & Metadata Audit Table (21 Tools)

| Tool ID                            | Current `seoTitle` (or `name`)                                     | Proposed `seoTitle`                                                     | Key Improvements                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `home-buying-funds-calculator`     | `주택 구입 비용 계산기 – 아파트 매매 취득세·부대비용 계산`         | 현행 유지                                                               | E2E 테스트 계약(`home-buying-funds-calculator-seo.spec.ts`) 및 검색 의도 부합                    |
| `pyeong-calculator`                | `평수 계산기 – ㎡ 평 환산, 전용면적·공급면적 평형 계산`            | 현행 유지                                                               | 검색 의도 부합                                                                                   |
| `rent-conversion-calculator`       | `전월세 전환 계산기 – 전세 월세 전환율, 보증금 조정 월세 계산`     | 현행 유지                                                               | 검색 의도 부합                                                                                   |
| `mortgage-limit-calculator`        | `주담대 한도 계산기 – LTV·DSR·수도권 총액 상한 통합 계산`          | 현행 유지                                                               | 검색 의도 부합                                                                                   |
| `acquisition-tax-calculator`       | `취득세 계산기 – 주택 매매 취득세·지방교육세·농특세·신고기한 계산` | 현행 유지                                                               | 검색 의도 부합                                                                                   |
| `brokerage-fee-calculator`         | `중개보수 계산기 – 매매·전세·월세 복비 상한요율 및 부가세 계산`    | 현행 유지                                                               | 검색 의도 부합                                                                                   |
| `loan-calculator`                  | `대출, 중도상환수수료 계산기`                                      | `대출 이자·중도상환수수료 계산기 – 원리금균등·원금균등 월 상환액 계산`  | `seoTitle` 추가, `applicationCategory: FinanceApplication`, `relatedTools` 연결                  |
| `dsr-calculator`                   | `DSR 계산기`                                                       | `DSR 계산기 – 2026 스트레스 DSR 및 연소득별 주담대·신용대출 한도 계산`  | `seoTitle` 추가, `relatedTools`에 `mortgage-limit-calculator` 연결                               |
| `savings-calculator`               | `예금, 적금 계산기`                                                | `예금·적금 이자 계산기 – 단리·복리·비과세 세후 만기 실수령액 계산`      | `seoTitle` 추가, `applicationCategory: FinanceApplication`, `relatedTools` 연결                  |
| `rent-tax-credit-calculator`       | `월세 세액공제 계산기`                                             | `월세 세액공제 계산기 – 2026 연말정산 월세 환급액·공제한도 계산`        | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `jeonse-guarantee-calculator`      | `전세보증보험 계산기`                                              | `전세보증보험 계산기 – HUG 전세보증금반환보증 보증료·가입조건 확인`     | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `rental-yield-calculator`          | `임대수익률 계산기`                                                | `임대수익률 계산기 – 월세 총수익률·순수익률·자기자본 수익률 계산`       | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강 (`updatedAt` 미지정 유지) |
| `purchase-policy-loan-eligibility` | `주택구입 정책대출 조건 확인`                                      | `주택구입 정책대출 조건 확인 – 2026 디딤돌·신생아 특례·보금자리론 자격` | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `jeonse-policy-loan-eligibility`   | `전세자금대출 조건 확인`                                           | `전세자금대출 조건 확인 – 2026 버팀목·청년·신혼부부·신생아 특례 자격`   | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `subscription-score-calculator`    | `청약가점 계산기`                                                  | `청약가점 계산기 – 무주택기간·부양가족·청약통장 84점 만점 자동 계산`    | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `subscription-priority-checker`    | `청약 1순위 확인`                                                  | `청약 1순위 조건 확인 – 국민주택·민영주택 지역별 예치금·납입횟수 진단`  | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `gift-tax-calculator`              | `증여세 계산기`                                                    | `증여세 계산기 – 2026 부모·자녀 증여공제 및 혼인·출산 공제 세액 계산`   | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `inheritance-tax-calculator`       | `상속세 계산기`                                                    | `상속세 계산기 – 일괄공제·배우자 상속공제·금융재산공제 예상 세액 계산`  | `seoTitle`·`estimatedTime`·`keywords` 12개·FAQ 4개·`relatedTools` 보강                           |
| `lotto`                            | `AI 로또 번호 추천`                                                | `AI 로또 번호 추천·생성기 – 당첨 통계 기반 무료 로또 번호 자동 조합`    | 중복 키워드 제거, `seoTitle`·`relatedTools` 추가                                                 |
| `last-digit-game`                  | `랜덤 스톱워치 게임`                                               | `랜덤 스톱워치 게임 – 초 끝자리 점수 대결 무료 온라인 내기 게임`        | `seoTitle`·`relatedTools` 보강                                                                   |
| `pomodoro`                         | `뽀모도로 타이머`                                                  | `무료 웹 뽀모도로 타이머 – 집중 공부·업무 시간 관리 온라인 타이머`      | `seoTitle`·`relatedTools` 보강                                                                   |

### 4.3 On-Page & 시맨틱 HTML 결함

- **중복 `<footer>` 랜드마크**: `app/(site)/layout.tsx`가 전역 `<SiteFooter />`를 렌더링하는 상태에서 `app/(site)/blog/page.tsx`, `app/(site)/blog/[category]/page.tsx`, `app/(site)/blog/[category]/[slug]/page.tsx`가 별도 하단 `<footer>`를 중복 렌더링한다 → 블로그 페이지 내부 중복 `<footer>` 제거.
- **`/benefits` 오탈자 및 dead copy**: `components/benefits/BenefitsHub.tsx` 내 `"카테고리별 는 먼저 열어두고"`, `app/(site)/benefits/page.tsx`의 `"육아 혜택 입니다."`, 종료된 `"장소를 고른 뒤"`, `"홈과 places 흐름을 이어받아"`, `"장소와 도구 다음 단계"` 표현을 `생활·육아·주거 혜택·지원금` 맥락으로 교체하고 주거·세제 정책 도구 링크 섹션을 추가한다.
- **`/faq` 카탈로그 불일치**: `app/(site)/faq/page.tsx`의 `FINANCE_TOOL_FAQ_GROUPS`가 17개 부동산·금융 계산기 중 5개만 표시하고 `빠른 이동` 링크도 구 도구 7개에 머물러 있다 → 전체 17개 부동산·금융 도구 + `pomodoro` FAQ 및 주요 허브·도구 링크로 확장한다.

---

## 5. Content Quality, E-E-A-T & Internal Linking Findings

### C-01. `/blog` 카테고리 허브 크롤링 링크 부재

- **Issue**: `components/blog/CategoryFilter.tsx`가 카테고리 탭을 `<button>`으로만 렌더링해 `/blog`에서 `/blog/[category]`로 이어지는 실제 `<a href>` 내부 링크가 없다(크롤러 발견 경로가 사이트맵과 상세 글 브레드크럼에만 의존).
- **Fix**: `BlogContent.tsx`에 크롤링 가능한 카테고리 페이지 `<Link href={/blog/${category.slug}}>` 내비게이션(`aria-label="블로그 카테고리 페이지"`)과 `app/(site)/blog/page.tsx` `<noscript>` 카테고리 목록을 추가한다.

### C-02. 홈 `/` 부동산 계산기 그룹 노출 제한

- **Issue**: `modules/home/domain/home-content.ts`의 `selectStageRepresentativeToolGroups`가 `.slice(0, 3)`으로 잘려 `subscription`(청약)과 `taxes`(세금) 그룹이 홈에서 완전히 누락된다.
- **Fix**: `.slice(0, 3)` 제한을 제거해 등록된 모든 `real-estate` 섹션 그룹(`purchase-costs`, `loans-rates`, `renting`, `subscription`, `taxes`)의 대표 도구가 홈에 노출되도록 개선한다.

### C-03. 블로그 마크다운 본문 중복 H1 및 편집 프롬프트 잔재

- **Issue**:
  - `content/posts/ai-image-creator/sample-prompt.md`: 본문 최상단 중복 `# AI로 이미지 만들기...` H1(페이지에 `PostContent`가 이미 `<h1>` 렌더링), `## 개선 본문`, 그리고 AI 발행 체크용 내부 메타 섹션(`## JSON-LD`, `## Humanizer 검수 결과`, `## 최종 체크리스트`)이 실제 독자에게 노출되고 있다.
  - `content/posts/investment/hbf-ai-memory-investment.md`: `## 개선 본문`이라는 기계적 섹션 제목이 남아 있다.
- **Fix**: 중복 `# H1`과 내부 검수/체크리스트 잔재를 제거하고, `## 개선 본문`을 독자 친화적 소제목으로 교체한다.

### C-04. 주거/금융 가이드 ↔ 신규 부동산 계산기 양방향 내부 링크 부족

- **Issue**: 기존 부동산 가이드(`content/posts/investment/*.md`)는 대부분 `home-buying-funds-calculator`, `loan-calculator`만 링크하고 있으며, 신규 특화 계산기(`acquisition-tax-calculator`, `brokerage-fee-calculator`, `mortgage-limit-calculator`, `purchase-policy-loan-eligibility`)가 양방향으로 연결되어 있지 않다. 또한 해당 계산기 페이지(`app/(site)/tools/acquisition-tax-calculator/page.tsx`, `brokerage-fee-calculator/page.tsx`, `mortgage-limit-calculator/page.tsx`, `loan-calculator/page.tsx`, `dsr-calculator/page.tsx`, `savings-calculator/page.tsx`)에서도 관련 블로그 가이드로의 SSR 내부 링크가 없다.
- **Fix**: 관련 글과 도구 페이지 양쪽에 문맥적 내부 링크를 추가해 토픽 클러스터 연결성을 높인다.

---

## 6. Evidence & Reliability Assessment

| 항목                                               | 근거                                                                           | 신뢰도                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------- |
| 라우트·메타데이터·JSON-LD·robots·sitemap 구조      | 저장소 코드(`app/**`, `lib/seo/**`, `modules/tools/**`) 직접 정독 및 실행 검증 | 높음                                              |
| 로또 데이터 범위(2002~2026년, 1,202회, 동행복권)   | `lib/lotto/lotto_draws.json` 직접 검사                                         | 높음                                              |
| `public/asset/*.png` 실제 픽셀 크기 및 404 경로    | `sips` 명령어 및 디렉토리 목록 직접 확인                                       | 높음                                              |
| 92개 블로그 포스트 메타/중복 H1/내부 링크 상태     | Node 스크립트 전수 스캔 결과                                                   | 높음                                              |
| 실 검색 노출량·CTR·GSC 색인 커버리지·CrUX 현장 CWV | Google Search Console / PageSpeed field 데이터 미연결로 미측정(unmeasured)     | 낮음 (배포 후 Search Console 전후 28일 비교 필요) |

---

## 7. Prioritized Action Plan

1. **Critical Fixes**: `/tools/lotto/round/[round]` `noindex, follow` 전환, 로또 데이터 사실 표기 정정, 서브페이지 중복 `FAQPage`/`HowTo` 제거.
2. **High-Impact Improvements**: 전체 섹션·블로그 카테고리·21개 도구 `seoTitle`/`description`/`keywords`/FAQ/JSON-LD 최적화, `/benefits`·`/faq` 도메인 정합성 정비.
3. **Quick Wins**: `manifest.json` 및 아이콘 수정, RSS XML 이스케이프, 블로그 중복 `<footer>` 제거, `sample-prompt.md`·`hbf-ai-memory-investment.md` 잔재 정리, `/blog` 카테고리 크롤링 링크 및 홈 대표 도구 그룹 확장.
4. **Long-Term Recommendations (Post-Deploy)**: Google Search Console에서 배포 전후 28일 기준 `CTR`·`색인 제외 상태`·`리치 결과 유효성` 추적, 신규 9개 부동산 계산기별 전용 심층 블로그 가이드(전세보증보험, 월세 세액공제, 청약 가점, 증여·상속세) 추가 발행.
