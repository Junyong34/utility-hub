---
title: 시흥 더베이54 아쿠아리움 장소·블로그 추가 - Plan
type: feat
date: 2026-08-02
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-plan-bootstrap
execution: code
---

# 시흥 더베이54 아쿠아리움 장소·블로그 추가 - Plan

## Goal Capsule

시흥 거북섬의 신규 시설인 더베이54 아쿠아리움(검색명·가칭)을 Zento의 경기 남부 장소 탐색에 추가하고, 부모가 방문 직전에 확인할 위치·입장료·주차·아이 동반 정보를 한 편의 `/blog/places` 가이드로 제공한다. place의 최종 시설명은 U1에서 운영사 표기를 확인한 뒤 확정한다.

계획의 우선순위는 다음과 같다.

1. 운영사 1차 자료, 준공식 티켓 판매처, 개인 방문 관찰을 서로 다른 신뢰 수준으로 표시한다.
2. 장소 seed가 주소·운영시간·가격·주차 같은 운영 사실의 기준이 되고, 블로그는 같은 place ID를 참조한다.
3. 이미지 재게시 권리가 확인되지 않으면 외부 사진을 복제하지 않고 자체 가격표·주차 안내·편집 일러스트를 사용한다.
4. 기존 Places·Blog 라우트, 자동 OG, sitemap, RSS, JSON-LD 체계를 그대로 활용한다.

다음 조건에서는 공개를 중단한다.

- `reservationRequired`에 넣을 값을 운영사 또는 승인된 판매처 자료로 확인하지 못한 경우
- 주소·시설명처럼 장소 식별에 필요한 정보가 상충한 채 해소되지 않은 경우
- 준공식 소스를 장소 상세에서 공식 정보로 오표시하는 문제가 남은 경우
- 이미지의 소유권·재사용 허가를 증명하지 못했는데 해당 외부 이미지를 사용해야만 발행할 수 있는 경우

## Product Contract

### Summary

이번 변경은 기존 `PlaceSource`와 `places` 블로그 카테고리를 확장하는 콘텐츠 작업이다. 새 장소는 경기 남부의 `experience + animal` 실내 유료 상업시설로 분류하고, 한 편의 단일 장소 가이드에서 입장료·주차·관람 팁을 출처 수준별로 설명한다.

조사 시점에 운영사 공식 홈페이지나 공식 SNS는 찾지 못했다. 맘맘과 투어비스 티켓 판매 페이지가 상품명, `17,000원` 표시 정상가, `11,900원` 오픈 특가, 2026년 8월의 판매·사용 기간을 교차 뒷받침한다. 따라서 즉시 `official_verified`로 승격하지 않고, 필수 운영 항목을 추가 확인한 뒤 `semi_verified`로 발행하는 경로를 기본으로 한다.

### Problem Frame

사용자가 제공한 네이버 방문기에는 위치, 주차 동선, 가격 이미지, 전시 구성과 아이 반응이 잘 정리되어 있지만 개인 방문기는 운영 사실이나 이미지 재사용 권한의 근거가 아니다. 반대로 티켓 판매 페이지는 가격·유효기간을 제공하지만 운영사 1차 소스가 아니며, 실제 입구 층과 예약 필요 여부 같은 항목은 충분히 설명하지 않는다.

저장소에도 두 가지 표시 문제가 있다.

- `semi_verified`는 발행 가능하지만 장소 상세가 모든 `sourceUrl`을 `공식 정보 확인`으로 표시한다.
- `reservationRequired: false`는 미확인이 아니라 `예약 없음`으로 렌더링되므로 추정값을 넣을 수 없다.

또한 `placeIds`는 블로그의 연관 메타데이터일 뿐 본문에 장소 링크를 자동으로 만들지 않는다. 장소 상세에서 일반 가이드를 노출하려면 기존 `blogReviewHighlights`를 사용하거나 UI를 확장해야 한다. 이번 작업은 기존 하이라이트 모델을 사용하되 섹션 문구를 `관련 글·후기`로 일반화해, 직접 방문하지 않은 편집 가이드를 후기처럼 오인하지 않게 한다.

### Requirements

#### R1. 필드별 출처와 발행 게이트

구현 직전에 `docs/research/2026-08-02-thebay54-aquarium-fact-pack.md`를 기준으로 운영 정보를 다시 확인한다. 운영사 1차 출처가 없으면 확인 가능한 항목만 `semi_verified`로 저장하며, 필수값인 예약 필요 여부를 추정하지 않는다. 운영사 문의 또는 승인된 판매 조건에서도 예약 여부를 확인하지 못하면 장소와 블로그를 공개하지 않는다.

#### R2. 장소 데이터 등록

`content/places/gyeonggi-south/index.ts`에 고유 ID `gyeonggi-south-siheung-thebay54-aquarium`을 추가한다. 기존 아쿠아리움과 같은 `category: experience`, `themes: [animal]`, `indoorOutdoor: indoor`, `priceType: paid`, `operatorType: commercial` 분류를 사용한다. 추천 연령은 공식 이용 제한이 아니라 편집 분류임을 전제로 보수적인 `3-6y`, `6-10y`를 사용한다.

#### R3. 운영 사실의 단일 기준

주소, 운영시간, 지속 가능한 가격 정보, 주차 가능 여부, 예약 여부는 place seed가 소유한다. 상충하거나 방문기에서만 확인된 층수, 3시간 제한, 유모차·수유실, 평균 체류시간은 seed의 확정 필드에 넣지 않는다. 개인 방문기의 관찰은 `externalBlogLinks`와 블로그 본문에서 출처를 밝혀 소개한다.

#### R4. 출처 수준의 정직한 표시

장소 상세의 링크·검증일 문구는 `sourceType`과 `verificationStatus`에 따라 공식·준공식을 구분한다. `semi_verified` 장소가 `공식 정보 확인` 또는 `공식 확인`으로 보이지 않아야 한다. 기존 `VERIFICATION_STATUS_LABELS`와 `SOURCE_TYPE_LABELS`를 재사용하고, 기존 `official_verified` 장소의 문구는 유지한다.

#### R5. 검색 의도에 맞는 블로그 글

`content/posts/places/siheung-thebay54-aquarium-guide.md`를 생성한다. 제목은 `시흥 더베이54 아쿠아리움, 아이와 가기 좋을까? 입장료·주차·관람 팁`을 기본으로 하며, 핵심 키워드는 `시흥 더베이54 아쿠아리움`, 보조 키워드는 `거북섬 아쿠아리움`, `더베이54 입장료`, `더베이54 주차`, `시흥 아이와 가볼만한 곳`이다.

#### R6. 사실과 방문 관찰의 분리

글은 기준일, 기본 정보 표, 입장료와 오픈 특가, 위치와 주차, 방문자가 본 전시·체험, 연령별 관람 포인트, 아이 동반 편의, 추천 동선, 체크리스트, 주변 장소, FAQ, 출처 순으로 구성한다. 판매처 정보는 `판매처 표기 기준`, 후기 내용은 `방문자 관찰`로 표시한다. 직접 방문하지 않았으므로 `다녀왔어요`, `직접 확인했어요` 같은 1인칭 체험 표현은 쓰지 않는다.

#### R7. 기간 한정 가격의 수명 주기

`11,900원` 오픈 특가는 판매·사용 종료일인 `2026-08-31`과 종료 후 최신 가격 확인 안내를 항상 함께 표시한다. place seed의 `priceInfo`는 가능하면 지속되는 표시 정상가를 중심으로 두고, 기간 한정 가격은 날짜가 보이는 본문 표와 자체 그래픽에서 설명한다.

#### R8. 권리 안전한 이미지

네이버 방문기, 맘맘, 투어비스와 권리 문구가 없는 공식 페이지의 이미지는 복사·다운로드·핫링크하지 않는다. 필수 자산은 Zento가 제작한 가격 안내 그래픽, 주차 확인 카드, 수조 모티프 편집 일러스트다. 실제 아쿠아리움 사진은 직접 촬영본이나 명시적 재사용 허가가 기록된 사진만 조건부로 추가한다.

#### R9. 접근 가능한 이미지 정보

가격·주차 이미지에 들어간 핵심 정보는 본문의 텍스트와 표에도 동일하게 제공한다. 모든 로컬 이미지에는 구체적인 대체 텍스트와 캡션을 붙이고, 기준일과 출처 수준을 표시한다. 지도 캡처나 외부 CDN URL을 사용하지 않는다.

#### R10. 양방향 장소·블로그 연결

블로그 frontmatter에 새 place ID를 넣고 본문에서 장소 상세 URL을 직접 연결한다. 장소 seed의 `blogReviewHighlights`에는 새 내부 글을 `Zento 편집실 정보 가이드`로 연결하고, `externalBlogLinks`에는 사용자가 제공한 네이버 방문기를 이미지 없이 링크한다. 하이라이트 섹션 제목은 정보 가이드와 방문 후기를 모두 포괄하도록 일반화한다.

#### R11. 기존 SEO·발행 체계 재사용

새 카테고리, 새 라우트, 수동 JSON-LD, 커스텀 OG를 만들지 않는다. 기존 블로그 상세가 생성하는 BlogPosting·FAQPage, 장소 상세의 Place 구조화 데이터, 기본 동적 OG, RSS, sitemap 자동 수집을 사용한다. FAQ는 `## FAQ` 아래 `### 질문` 구조로 작성한다.

#### R12. 콘텐츠 계약 검증

새 장소의 발행 상태·출처·테마·로컬 자산, 경기 남부와 전체 장소 수, 새 글의 place 연결·기준일·표·체크리스트·FAQ·내부 링크·외부 이미지 금지를 자동 검증한다. 새 블로그가 가리키는 장소가 publishable인지, 장소의 내부 하이라이트가 실제 글과 로컬 썸네일을 가리키는지도 확인한다.

### Acceptance Examples

- **AE1.** 운영사 공식 채널을 찾지 못했지만 승인 판매처와 운영사 문의로 시설명·주소·시간·가격·주차·예약 여부가 확인되면 `semi_verified`로 발행하고, 상세 화면은 `준공식 검증`이라고 표시한다.
- **AE2.** 예약 필요 여부를 확인하지 못하면 `false`를 추정하지 않고 place와 블로그 공개를 중단한다.
- **AE3.** 이미지 재사용 허가가 하나도 없어도 자체 제작 가격표·주차 안내·편집 일러스트와 본문 텍스트만으로 글이 완성된다.
- **AE4.** `11,900원`이 노출되는 모든 곳에는 `2026-08-31까지`라는 종료일과 종료 후 최신 가격 확인 안내가 함께 있어, 날짜가 지나도 현재 판매가로 읽히지 않는다.
- **AE5.** 블로그 본문에서 새 장소 상세로 이동할 수 있고, 장소 상세의 `관련 글·후기`에서 새 Zento 가이드로 돌아갈 수 있다.
- **AE6.** 북측 엘리베이터, 수중 터널, 유모차, 1~2시간 체류 같은 정보는 운영 사실 표가 아니라 방문자 관찰 영역에 표시된다.

### Scope Boundaries

포함 범위:

- 경기 남부 place seed 한 건
- `/blog/places` 단일 장소 가이드 한 편
- 자체 제작 정적 이미지 3개와 권리 확인된 사진의 조건부 추가
- 출처 등급과 관련 글 성격을 정확히 보여 주는 장소 상세 문구 보정
- 데이터·콘텐츠·자산·양방향 링크 계약 테스트

제외 범위:

- 별도의 더베이54 주차 글
- 새로운 장소 카테고리, 스키마, API 또는 모듈 이관
- 외부 사이트 이미지 크롤러·다운로더
- 이미지 sitemap 구현
- 가격 자동 만료 스케줄러
- 기존 경기 남부 실내 큐레이션 글의 전면 개편
- 커스텀 OG와 수동 JSON-LD

### Deferred to Follow-Up Work

- 운영사에서 공식 미디어킷 또는 서면 허가를 받은 뒤 실제 수조 사진 2~3장 추가
- 공식 주차 인증·무료 시간 정보가 충분히 쌓인 뒤 별도 주차 글 검토
- 기간 한정 콘텐츠의 자동 만료·재검수 알림 체계
- 일반 내부 가이드를 별도 콘텐츠 타입으로 보여 주는 장소 상세 UI 모델

## Planning Contract

### Key Technical Decisions

- **KTD1. 기존 `PlaceSource`를 확장하고 새 카테고리를 만들지 않는다.** `experience + animal`은 아쿠아플라넷 광교 등 기존 아쿠아리움과 일관되며, `museum` 선택 시 불필요한 전용 주차 글 계약이 생긴다. Governs R2, R12.
- **KTD2. 장소 seed가 운영 사실의 기준이다.** 블로그는 읽기 좋은 표로 운영 정보를 다시 표현하지만 frontmatter에 별도 진실값을 만들지 않고 `placeIds`로 연결한다. Governs R3, R5, R10.
- **KTD3. 준공식 발행은 허용하되 UI의 신뢰도 문구를 고친다.** 저장소 정책이 `semi_verified`를 publishable로 정의하므로 이를 막는 대신, 상세 링크와 검증일이 출처 수준을 정확히 반영하게 한다. Governs R1, R4.
- **KTD4. 알 수 없는 예약 상태는 추정하지 않는다.** 현재 boolean 모델을 nullable로 넓히는 전역 스키마 변경 대신, 운영사 확인을 이 장소의 발행 게이트로 둔다. 블로그만 place 연결 없이 먼저 발행하는 대안은 사용자가 요청한 place·blog 한 쌍과 운영 사실의 단일 기준을 깨므로 기본 경로로 채택하지 않는다. Governs R1, R3.
- **KTD5. 장소와 글은 기존 양방향 링크 모델로 연결한다.** 블로그 본문은 명시적 place URL을 사용하고, 장소는 `blogReviewHighlights`를 사용한다. 이때 섹션 문구만 `관련 글·후기`로 일반화한다. Governs R10.
- **KTD6. 이미지 권리는 출처의 공식성보다 별도로 판단한다.** 공식 사이트에 있다는 사실은 재게시 허가가 아니므로, 허가 근거가 없는 사진은 사용하지 않고 Zento 원본 그래픽으로 대체한다. Governs R8, R9.
- **KTD7. 한시 가격은 본문과 그래픽에서 날짜를 소유한다.** seed에는 비교적 지속 가능한 가격 요약을 두고, 할인 종료일을 알 수 있는 표현은 글과 가격 그래픽에 둔다. Governs R7.
- **KTD8. 기존 SEO 자동화를 유지한다.** 현재 라우트가 BlogPosting, FAQPage, Place, 기본 OG, RSS, sitemap을 자동 생성하므로 콘텐츠가 이를 중복 구현하지 않는다. Governs R11.

### High-Level Technical Design

```mermaid
flowchart LR
    A["운영사·판매처·방문기"] --> B["필드별 팩트팩"]
    B --> C{"발행 게이트 통과?"}
    C -- "아니오" --> D["초안 보류·미확인 항목 기록"]
    C -- "예" --> E["경기 남부 PlaceSource"]
    E --> F["장소 상세·목록·sitemap"]
    E --> G["places 블로그 frontmatter placeIds"]
    B --> G
    H["권리 확인"] --> I{"사진 재사용 가능?"}
    I -- "예" --> J["허가 사진·크레딧"]
    I -- "아니오" --> K["자체 가격표·주차 카드·편집 일러스트"]
    J --> G
    K --> G
    G --> L["블로그·RSS·자동 OG·FAQPage"]
    E <--> M["관련 글·후기 양방향 링크"]
    G <--> M
```

### Sequencing

1. U1에서 필수 운영값과 권리 상태를 잠근다.
2. U2에서 준공식 장소를 정직하게 표시할 수 있는 공통 UI 문구와 테스트를 준비한다.
3. U3에서 publishable place seed와 데이터 계약을 추가한다.
4. U4에서 자체 이미지와 글을 만들고 양방향 연결을 완성한다.
5. U5에서 SEO·sitemap·접근성·만료 조건을 통합 검증한다.

## Implementation Units

### U1. 출처 재확인과 발행 게이트 확정

**Goal:** 구현 시점의 운영 정보와 이미지 권리 상태를 필드별로 확정한다.

**Requirements:** R1, R3, R7, R8

**Dependencies:** 없음

**Files:**

- Modify if new evidence exists: `docs/research/2026-08-02-thebay54-aquarium-fact-pack.md`

**Approach:**

- 맘맘·투어비스의 가격, 판매·사용 기간, 주소, 전화, 운영시간을 재확인한다.
- 1533-4054 또는 새로 발견한 운영사 1차 채널에서 공식 시설명, 입구 층, 현장 구매와 예약 필요 여부, 3시간 조건, 주차 인증·무료 시간, 휴무·마지막 입장을 확인한다.
- 각 필드를 공식, 준공식, 방문 관찰, 미확인으로 분류하고 상충 내용을 덮어쓰지 않는다.
- 이미지마다 권리자, 원본 URL, 허용 근거, 허용 채널, 크레딧, 확인일을 기록한다. 명시적 근거가 없으면 `사용 금지`를 유지한다.

**Test scenarios:**

- Happy path: 모든 PlaceSource 필수값이 1차 또는 승인 판매 자료로 확인되어 발행 상태를 결정할 수 있다.
- Edge case: D동 2·3층과 3층 입구 표기가 계속 엇갈리면 주소는 D동까지만 확정하고 입구 층은 후기 설명으로 남긴다.
- Error path: 예약 필요 여부를 확인하지 못하면 U3과 U4의 공개 파일 생성을 진행하지 않는다.
- Rights path: 사진 허가가 하나도 없어도 자체 제작 자산 경로로 U4를 진행할 수 있다.

**Verification outcome:** 팩트팩만 읽어도 각 문장을 place seed, 판매처 정보, 방문자 관찰 중 어디에 쓸 수 있는지 판단할 수 있다.

### U2. 장소 상세의 출처·관련 글 문구 보정

**Goal:** 준공식 장소와 편집 가이드를 공식 정보·직접 방문 후기처럼 오표시하지 않는다.

**Requirements:** R4, R10

**Dependencies:** U1에서 `semi_verified` 경로를 사용할 때 필요

**Files:**

- Modify: `components/places/PlaceDetailPage.tsx`
- Modify: `components/places/PlaceBlogReviewSection.tsx`
- Test: 기존 place 상세 렌더링 테스트의 가장 가까운 파일 또는 `components/places/PlaceDetailPage.test.mjs`

**Approach:**

- `sourceType`과 `verificationStatus`를 `lib/places/source-policy.ts`의 기존 레이블로 표시한다.
- 공식 장소는 현재의 공식 링크·확인 의미를 유지하고, 준공식 장소는 `판매·운영 정보 확인`, `준공식 검증 YYYY.MM.DD`처럼 구분한다.
- 블로그 하이라이트의 섹션·접근성 문구를 `관련 글·후기`, `방문 전 읽어볼 글`로 일반화한다. 외부 방문기 영역은 계속 명시적으로 구분한다.

**Test scenarios:**

- Happy path: `official_verified + official` 장소에는 공식 레이블이 표시된다.
- Happy path: `semi_verified + semi-official` 장소에는 준공식 레이블이 표시되고 `공식 확인` 문구가 없다.
- Edge case: 내부 Zento 가이드와 외부 네이버 방문기가 함께 있어도 각각 관련 글과 외부 블로그 링크로 구분된다.
- Regression: 기존 장소 상세의 지도 링크, 출처 링크, 검증일, 하이라이트 카드 이동이 유지된다.

**Verification outcome:** UI가 seed의 실제 신뢰 수준과 글 성격을 정확하게 전달한다.

### U3. 경기 남부 place seed와 데이터 계약 추가

**Goal:** 검증된 필드만 가진 publishable 더베이54 장소를 기존 Places 데이터에 추가한다.

**Requirements:** R1, R2, R3, R10, R12

**Dependencies:** U1, 준공식 경로이면 U2

**Files:**

- Modify: `content/places/gyeonggi-south/index.ts`
- Modify: `content/places/index.test.mjs`
- Test: `content/places/link-contract.test.mjs`
- Conditional create: `public/images/places/gyeonggi-south-siheung-thebay54-aquarium.webp`

**Approach:**

- 새 ID와 `experience + animal` 분류를 추가하고, 확인되지 않은 편의 boolean·체류시간은 생략한다.
- `sourceType`과 `verificationStatus`는 U1의 실제 근거에 맞춘다. `semi_verified`일 때 source URL은 승인 판매처를 가리킨다.
- `externalBlogLinks`에는 제공된 네이버 글의 제목·URL·출처 라벨·중립 설명만 넣고 `ogImage`는 넣지 않는다.
- 대표 사진 권리가 없으면 `thumbnailImage`를 생략해 기존 category fallback을 사용한다. 자체 편집 일러스트를 대표 이미지로 쓰면 현장 사진처럼 보이지 않게 한다.
- 경기 남부 장소 수를 67에서 68, 전체를 257에서 258로 갱신하고 새 animal 장소 계약을 추가한다.

**Test scenarios:**

- Happy path: 새 ID가 경기 남부 publishable 장소에 한 번만 존재하고 animal 경험 목록에 포함된다.
- Happy path: 주소·설명·HTTPS source·최근 방문 링크를 갖고 검증 상태와 source type 조합이 정책에 맞다.
- Edge case: 로컬 thumbnail을 지정한 경우 실제 WebP 파일이 존재하고, 지정하지 않으면 fallback 경로가 깨지지 않는다.
- Rights path: 외부 방문 링크에 이미지 URL이 없다.

**Verification outcome:** `/places/gyeonggi-south/gyeonggi-south-siheung-thebay54-aquarium`이 발행 정책과 기존 데이터 계약을 충족한다.

### U4. 권리 안전한 이미지와 단일 장소 가이드 작성

**Goal:** 위치·가격·주차·아이 동반 판단을 빠르게 해결하는 검색 친화적 글을 만든다.

**Requirements:** R5, R6, R7, R8, R9, R10, R11, R12

**Dependencies:** U1, U3

**Files:**

- Create: `content/posts/places/siheung-thebay54-aquarium-guide.md`
- Create: `content/posts/places/siheung-thebay54-aquarium-guide.test.mjs`
- Modify: `content/places/gyeonggi-south/index.ts`
- Create: `public/images/blog/siheung-thebay54-aquarium-guide/01-price-guide.webp`
- Create: `public/images/blog/siheung-thebay54-aquarium-guide/02-parking-check.webp`
- Create: `public/images/blog/siheung-thebay54-aquarium-guide/03-aquarium-editorial.webp`
- Conditional create: `public/images/blog/siheung-thebay54-aquarium-guide/04-aquarium-photo.webp`
- Conditional create: additional licensed photos in the same directory

**Approach:**

- frontmatter에 `categorySlug: places`, 새 `placeIds`, `gyeonggi-south`, 보수적인 연령대, `indoor`를 기록하고 기본 자동 OG를 유지한다.
- 도입 3~5줄에서 시설 정의, 독자가 얻을 답, 신규 시설의 변동 가능성을 바로 설명한다.
- 정보 표는 `2026-08-02 기준`과 출처 수준을 보여 주며, `17,000원`은 판매처 표시 정상가, `11,900원`은 2026-08-31까지의 프로모션이라고 쓴다.
- 주차는 무료 표기까지만 준공식 사실로 쓰고, 북측 엘리베이터 동선은 방문자 관찰로 분리한다. 주차 안내 그래픽은 검증되지 않은 화살표 지도 대신 주소·D동·현장 확인 항목을 정리한 카드로 만든다.
- 전시 구성, 아이 반응, 유모차, 수유실, 1~2시간 체류는 제공 방문기의 관찰 사례로만 설명한다. 펭귄·악어 등 향후 계획은 현재 볼거리에서 제외한다.
- 장소 상세, 경기 남부 허브, animal 필터, 시흥 해양생태과학관, 경기 남부 비 오는 날 글 가운데 3~5개를 자연스럽게 연결하고, 두 시흥 시설이 별개임을 밝힌다.
- place seed의 `blogReviewHighlights`에 이 글과 자체 제작 로컬 썸네일을 `Zento 편집실 정보 가이드`로 연결한다.
- `## FAQ` 아래 직접 답하는 질문 6개를 두고, 출처·확인 수준 표와 짧은 결론으로 마무리한다.
- 각 이미지에는 대체 텍스트·캡션·기준일을 넣고, 외부 사진은 U1에서 재사용 허가가 확인된 경우에만 추가한다.
- 가격·주차 그래픽은 모바일 한 열 구성을 기준으로 만들고 320px·375px 폭에서 날짜와 핵심 문구가 확대 없이 읽히고 잘리지 않는지 확인한다. 본문 표는 기존 반응형 Markdown 표 패턴을 사용한다.
- `03-aquarium-editorial.webp`는 비사실적인 편집 그래픽으로 만들고 확인되지 않은 생물·시설을 묘사하지 않는다. 캡션은 `Zento 편집 일러스트 · 실제 전시 사진 아님`으로 고정하며 장소 대표 이미지로 재사용해도 같은 구분을 유지한다.

**Test scenarios:**

- Happy path: frontmatter가 새 place ID, 지역, 연령, 실내 조건을 보존하고 post loader가 글을 읽는다.
- Happy path: 기준일, 기본 정보 표, 가격표, 주차, 체크리스트, 주변 장소, 출처, FAQ가 모두 존재한다.
- Freshness path: `11,900원`이 나타나는 모든 텍스트와 이미지 설명에 2026-08-31 유효기간이 함께 있다.
- Trust path: 판매처 정보와 방문자 관찰이 별도 섹션·라벨로 구분되고 1인칭 방문 표현이 없다.
- Link path: 본문 장소 링크가 publishable place ID를 가리키며, seed의 내부 하이라이트는 이 글 URL을 가리킨다.
- Rights path: Markdown에 외부 CDN 이미지 hotlink가 없고 모든 본문 이미지가 실제 로컬 파일이다.
- Accessibility path: 가격·주차 이미지의 핵심 내용이 본문 텍스트에도 있고 대체 텍스트가 비어 있지 않다.
- Responsive path: 320px·375px 모바일 폭에서 그래픽의 날짜·핵심 문구와 본문 표가 잘리지 않고 읽힌다.
- Trust path: 편집 일러스트가 캡션과 비사실적 표현으로 실제 전시 사진과 명확히 구분된다.
- SEO path: FAQ는 자동 추출 가능한 `## FAQ`와 `### 질문` 구조이며 수동 JSON-LD와 custom `ogImage`가 없다.

**Verification outcome:** 사진 허가 여부와 무관하게 부모가 방문 결정을 내릴 수 있는 완결된 장소 가이드가 공개된다.

### U5. 발행 표면과 만료 시나리오 통합 검증

**Goal:** place·blog·SEO 노출이 함께 작동하고 기간 한정 정보가 방치되지 않게 한다.

**Requirements:** R7, R10, R11, R12

**Dependencies:** U2, U3, U4

**Files:**

- Verify unchanged: `lib/seo/sitemap.test.mjs`
- Verify unchanged: `lib/blog/posts.test.mjs`
- Verify unchanged: `lib/blog/markdown.test.mjs`

**Approach:**

- publishable place와 새 blog URL이 sitemap에 자동 포함되는지 확인한다.
- 블로그가 RSS·기본 OG·Article·FAQPage 경로를 기존 코드로 사용하는지 확인하고 중복 스키마를 만들지 않는다.
- `11,900원`의 모든 텍스트·대체 텍스트·캡션이 `2026-08-31까지`와 종료 후 최신 가격 확인 안내를 함께 가지는 정적 계약을 새 포스트 테스트에 둔다. 자동 날짜 판단 로직은 만들지 않는다.
- 더베이54 전용 검증은 U4의 새 포스트 계약이 소유한다. 기존 blog·Markdown·sitemap suite는 회귀 게이트로 실행만 하고, 실제 누락이 드러날 때만 해당 generic 테스트를 수정한다.
- UI 상호작용을 새로 만들지 않았으므로 새 E2E는 기본 범위에서 제외한다. U2의 링크·레이블을 기존 렌더 테스트로 충분히 고정할 수 없을 때만 최소 Playwright 시나리오를 추가한다.

**Test scenarios:**

- Integration: 새 place와 blog URL이 sitemap 집합에 한 번씩 포함된다.
- Integration: 새 글이 blog loader와 RSS 대상에 포함되고 FAQ 추출기가 6개 질문을 읽는다.
- Regression: 기존 공식 장소의 source CTA와 기존 외부 방문기 카드가 계속 작동한다.
- Expiry: `11,900원`의 모든 노출이 종료일과 종료 후 최신 가격 확인 안내를 함께 가져 현재 상시 가격으로 읽히지 않는다.
- Build: 정적 파라미터 생성, Markdown 렌더링, 로컬 이미지 최적화가 production build에서 성공한다.

**Verification outcome:** 콘텐츠 추가가 공개 URL, sitemap, RSS, 구조화 데이터, 빌드 계약을 깨지 않는다.

## System-Wide Impact

- **Places 데이터:** 경기 남부와 전체 집계가 각각 1 증가한다. 기존 ID·정렬·필터 의미는 바뀌지 않는다.
- **Places UI:** source 신뢰도 문구와 블로그 섹션 제목만 일반화한다. 라우트·데이터 타입은 바꾸지 않는다.
- **Blog:** 새 Markdown 한 편이 기존 loader, SSG, RSS, OG, FAQ 추출 흐름에 자동 편입된다.
- **SEO:** 새 place와 blog URL이 기존 sitemap 수집기로 노출된다. 별도 metadata 코드 변경은 없다.
- **자산:** 로컬 WebP 3개가 기본이며, 대표·현장 사진은 권리 게이트를 통과할 때만 늘어난다.
- **운영:** 상업시설 정보는 30일 갱신 대상이며, 8월 프로모션은 종료일과 종료 후 최신 가격 확인 안내를 붙여 기간 한정 기록으로 유지한다.
- **개인정보:** 직접 촬영 사진을 쓸 경우 얼굴, 타인의 아동, 차량번호를 게시 전에 제거하거나 식별 불가능하게 처리한다.

## Risks & Dependencies

| 위험                                    | 영향                                  | 완화                                                                           |
| --------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------ |
| 운영사 1차 채널 부재                    | 공식 명칭·예약·주차를 단정하기 어려움 | 준공식으로 표시하고 필수값 확인 전 공개 중단                                   |
| 판매처가 같은 공급 피드를 사용할 가능성 | 교차 확인 강도를 과대평가             | 독립된 공식 출처로 세지 않고 준공식 판매 정보의 반복 확인으로만 취급           |
| D동 2·3층과 3층 입구 상충               | 잘못된 찾아가기 안내                  | 주소는 D동까지만 확정하고 현장 표지 우선 안내                                  |
| 오픈 특가 만료                          | 오래된 가격으로 사용자 오도           | 종료일과 종료 후 최신 가격 확인 안내를 모든 노출에 결합                        |
| 무료 주차 범위 미확인                   | 무제한 무료로 오해                    | `무료 표기`까지만 쓰고 인증·시간은 당일 확인 안내                              |
| 사진 저작권 불명                        | 게시 중단·권리 침해                   | 외부 사진 없이 완성 가능한 자체 자산을 기본 경로로 사용                        |
| 방문기 관찰의 사실 승격                 | 유모차·체류·전시 운영 과장            | 운영 사실 표와 방문 관찰 섹션을 분리                                           |
| `semi_verified` 공식 오표시             | 신뢰 모델 훼손                        | U2에서 source status 기반 문구와 회귀 테스트 추가                              |
| 블로그만 먼저 공개                      | 미발행 place로 연결되는 깨진 흐름     | U1 → U3 → U4 순서와 publishable place 계약 강제                                |
| seed·본문·그래픽의 수동 중복            | 가격 갱신 시 표면별 불일치            | 팩트팩을 갱신 근거로 삼고 새 포스트 계약에서 금액·종료일·안내 문구를 함께 검증 |

## Verification Contract

### Focused gates

| Gate              | Command                                                                     | Expected result                                          |
| ----------------- | --------------------------------------------------------------------------- | -------------------------------------------------------- |
| Place data        | `node --test content/places/index.test.mjs`                                 | 경기 남부 68, 전체 258, 새 animal place와 자산 계약 통과 |
| Place links       | `node --test content/places/link-contract.test.mjs`                         | HTTPS source와 링크 계약 통과                            |
| New post contract | `node --test content/posts/places/siheung-thebay54-aquarium-guide.test.mjs` | 사실 경계, 날짜, 링크, FAQ, 로컬 이미지 계약 통과        |
| Blog loader       | `node --test lib/blog/posts.test.mjs`                                       | frontmatter와 새 slug 로드 성공                          |
| Markdown/FAQ      | `node --test lib/blog/markdown.test.mjs`                                    | FAQ와 이미지 Markdown 처리 성공                          |
| Sitemap           | `node --test lib/seo/sitemap.test.mjs`                                      | 새 place와 blog URL 포함                                 |

### Repository gates

| Gate             | Command                  | Expected result                                 |
| ---------------- | ------------------------ | ----------------------------------------------- |
| Formatting       | `pnpm format:check`      | 변경 파일 형식 오류 없음                        |
| Types            | `pnpm type-check`        | PlaceSource·frontmatter·컴포넌트 타입 오류 없음 |
| Lint             | `pnpm lint:check`        | UI·콘텐츠 관련 lint 오류 없음                   |
| Architecture     | `pnpm test:architecture` | 새 경계 위반 없음                               |
| Public contracts | `pnpm test:contracts`    | 공개 URL·SEO 계약 회귀 없음                     |
| Integration      | `pnpm test:integration`  | 파일시스템·콘텐츠 통합 계약 통과                |
| Production       | `pnpm build`             | SSG, Markdown, 이미지, sitemap 빌드 성공        |

E2E는 U2의 상태별 문구와 내부 링크를 컴포넌트/통합 테스트로 관찰할 수 없는 경우에만 추가한다. 새 검색·폼·클라이언트 상태가 없으므로 기본 요구 사항은 아니다.

## Definition of Done

경로 B만 계획의 완료다. 경로 A는 추정을 피하기 위한 명시적 차단 상태이며, 구현자는 공개 파일을 만들지 않고 근거와 다음 확인 항목을 보고한 뒤 작업을 완료로 표시하지 않는다.

### 경로 A. 발행 게이트 미통과로 차단

- [ ] 팩트팩에 확인하지 못한 필수값과 시도한 출처·문의 경로가 기록되어 있다.
- [ ] publishable place seed, 블로그 Markdown, 공개 이미지 자산을 추가하지 않았다.
- [ ] 공개를 중단한 이유와 다음 확인 항목을 사용자에게 보고했다.
- [ ] 사용자 변경인 `AGENTS.md`와 그 밖의 무관한 작업트리 변경을 건드리지 않았다.

### 경로 B. Definition of Done

- [ ] 팩트팩의 발행 필수값이 확인되어 있다.
- [ ] 새 장소가 고유 ID와 `experience + animal` 분류로 경기 남부 데이터에 추가되어 있다.
- [ ] place seed에는 검증된 운영 사실만 있고 방문기 관찰이 확정 boolean·숫자로 승격되지 않았다.
- [ ] 준공식 장소가 장소 상세에서 공식 검증으로 오표시되지 않는다.
- [ ] 새 블로그 글이 place ID를 참조하고 본문에서 장소 상세로 직접 연결된다.
- [ ] 장소 상세의 관련 글 섹션에서 새 Zento 정보 가이드로 이동할 수 있다.
- [ ] 오픈 특가 금액은 모든 노출에서 종료일과 종료 후 최신 가격 확인 안내를 함께 가진다.
- [ ] 외부 블로그·판매처·권리 불명 공식 이미지를 복제하거나 핫링크하지 않았다.
- [ ] 가격·주차 그래픽의 핵심 내용이 본문 텍스트와 표에도 있으며 모든 이미지에 대체 텍스트가 있다.
- [ ] FAQ는 기존 자동 구조화 데이터 형식으로 추출되고 수동 JSON-LD·custom OG가 없다.
- [ ] focused gates와 repository gates가 모두 통과한다.
- [ ] 사용자 변경인 `AGENTS.md`와 그 밖의 무관한 작업트리 변경을 건드리지 않았다.

## Sources & Research

### Repository sources

- `docs/specs/2026-04-06-parenting-guide-rebrand-design.md`
- `docs/specs/parenting-guide-rebrand/03-content-model-and-taxonomy.md`
- `docs/specs/parenting-guide-rebrand/07-data-sourcing-and-trust-model.md`
- `content/places/README.md`
- `types/place-source.ts`
- `content/places/gyeonggi-south/index.ts`
- `content/places/index.test.mjs`
- `lib/places/source-policy.ts`
- `components/places/PlaceDetailPage.tsx`
- `components/places/PlaceBlogReviewSection.tsx`
- `content/posts/places/gyeonggi-south-rainy-day-indoor-places.md`
- `app/blog/[category]/[slug]/page.tsx`
- `lib/seo/sitemap.ts`

### External and editorial sources

- `docs/research/2026-08-02-thebay54-aquarium-fact-pack.md`
- [맘맘 더베이54 티켓 판매 페이지](https://mom-mom.net/shop/products/6a6c3096aa68b041fc82c880)
- [투어비스 더베이54 티켓 판매 페이지](https://tourvis.com/activity/product/PRD3016148575)
- [사용자가 제공한 네이버 방문기](https://m.blog.naver.com/joyoontime/224364770012)
- [오픈 전후 네이버 방문기](https://m.blog.naver.com/senyame/224363367154)

## Open Questions

### Resolved During Planning

- 분류는 `museum`이 아니라 기존 아쿠아리움과 같은 `experience + animal`을 사용한다.
- 공식 사진 재사용 허가가 없으면 자체 가격표·주차 카드·편집 일러스트로 대체한다.
- 별도 주차 글과 custom OG는 만들지 않는다.
- 장소와 글의 역방향 연결은 기존 `blogReviewHighlights`를 사용하되 섹션 문구를 일반화한다.
- 준공식 출처는 저장소 정책대로 발행할 수 있지만 UI가 이를 공식으로 오표시하지 않게 한다.

### Deferred to Implementation

- 운영사가 실제로 사용하는 최종 시설명과 입구 층
- 현장 구매 가능 여부와 `reservationRequired` 값
- 무료 주차의 시간·정산·차량 등록 방식
- 오픈 특가의 3시간 조건
- 운영사 이미지별 재사용 허가와 크레딧 방식

이 항목들은 구현자가 자유롭게 추정할 세부사항이 아니다. U1의 발행 게이트에서 근거를 확보하거나 공개를 중단해야 한다.
