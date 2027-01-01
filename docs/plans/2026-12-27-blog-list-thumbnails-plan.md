# 블로그 목록 썸네일 제작 기준과 클릭률 검증 계획

2026-12-27 · 공개 글 95편 모두 적용(2027-01-01 확인), 클릭률 비교는 남음 · 대상은 [블로그 목록](http://localhost:3000/blog)과 카테고리·검색 결과다. 새 글의 썸네일 규칙은 [콘텐츠 관리 가이드](../breadcrumb-and-content-maintenance-guide.md)를 따른다. 아래 단계별 수치는 계획 당시 기록이다.

**추천안은 16:10 크림색 바탕에 종이로 만든 듯한 두 사물을 한 장면에 담는 방식이다.** 큰 사물로 글의 소재를, 작은 사물로 독자가 확인할 일을 보여 준다. 제목은 카드 아래에 HTML로 한 번만 쓴다. 같은 줄에서 어느 글을 열지 고르는 시간을 줄이고, 본문까지 읽는 클릭을 늘리는 게 목표다.

**적합도 8/10.** 기존 카드 비율과 [Zento 색상](../../DESIGN.md)을 유지할 수 있고, 같은 주택 세금 글도 달력·서류·지도로 구별할 수 있다. 주차 글 52편을 서로 다르게 만들 편집 비용이 들고, 이 화풍의 클릭 효과는 검증 전이다.

![주택 공제 변경, 연말정산, 토지거래허가, 공항 주차를 그린 네 칸짜리 종이 일러스트 시안](./2026-12-27-blog-list-thumbnails/concept.png)

위 그림은 화풍을 비교하는 한 장의 시안이다. 실제로는 글마다 한 장씩 만든다. 오른쪽 위 체크리스트는 주택이라는 단서가 약해 연필을 집 모양 클립으로 바꿔 본다. 오른쪽 아래 구름은 빼고, 네 장 모두 위아래 여백을 더 둔다.

## 1. 지금 목록에서 무엇이 반복되는가

[데스크톱 1440px](./2026-12-27-blog-list-thumbnails/before-desktop.png) · [모바일 390px](./2026-12-27-blog-list-thumbnails/before-mobile.png) · [주차 카테고리](./2026-12-27-blog-list-thumbnails/before-parking.png)

- 로컬 `getAllPosts()`에서 비공개 글을 제외한 8개 카테고리 95편을 집계했다. 93편(97.9%)이 자동 OG, 2편은 `ogImage`로 지정한 부대비용·국민주택채권 차트다. 첫 20편은 자동 18편과 차트 2편이다. 주차 52편은 모두 자동이다.
- [PostCard](../../components/blog/PostCard.tsx)는 [공유 이미지 선택 함수](../../lib/seo/og-policy.ts)를 호출한다. [자동 OG](../../app/api/og/blog/[category]/[slug]/route.ts)는 제목·요약·분류·태그 등을 1200×630 한 장에 담는다. 카드 안에서는 작은 글씨가 되고, 아래에서 같은 정보를 다시 읽는다. 이미지의 `alt`도 링크 안 제목과 같다.
- Playwright로 첫 카드의 이미지 상자를 쟀다. 화면 390px에서 324×203px, 768px에서 314×196px, 1440px에서 307×192px이었다. 여기에 `p-2`와 `object-contain`이 적용돼 데스크톱에서 실제 OG 그림은 약 291×153px로 줄어든다. 768px에서는 브라우저가 폭 828px짜리를 요청했다(DPR 1). 현재 `sizes`가 이 지점에서도 100vw를 선언한다.
- 기존 파일도 확인했다. 공개 글과 같은 이름의 `public/images/blog/<slug>/` 폴더가 48개, 주차 글의 `03-representative-view.webp`가 39개 있다. 첫 20편 중 같은 이름의 폴더는 4개뿐이다. 본문 첫 그림을 자동 선택하면 차트와 안내도가 섞이고, 파일이 없는 글도 남는다.

화면과 파일 집계에 대한 신뢰도는 높다. **현재 목록 클릭률과 이탈 원인은 확인되지 않았다.** [공용 분석 모듈](../../shared/client/analytics.ts)에 블로그 카드 노출·선택 이벤트가 없어 페이지 조회 수로 효과를 추정하지 않는다.

## 2. 조사에서 가져온 기준

세 명의 서브에이전트가 각각 클릭 연구, 국내 화면, 접근성·검색 지침을 조사했다. 국내 사례는 조사 시점 데스크톱 1280px 표본이다. 링크의 글 순서는 바뀔 수 있다.

| 근거                                                                                                     | 직접 확인한 내용                                                                                                                                                                                                                                        | Zento에 적용할 판단                                                                                |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [토스피드](https://toss.im/tossfeed)                                                                     | 최신 글 8건은 그림 아래에 제목과 날짜를 두었다. [사다리 그림이 쓰인 글](https://toss.im/tossfeed/article/findyoursafezone-5a)도 큰 배너와 목록에서 제목 위치가 달랐다.                                                                                  | 배포 채널마다 이미지의 역할을 나눈다.                                                              |
| [KB의 생각](https://kbthink.com/)                                                                        | 인기 글 5건은 제목 옆에 작은 정사각형 그림을 뒀다. [월세 공제](https://kbthink.com/year-end-tax/monthly-rent.html)는 집·계산기·서류, [미성년자 청약](https://kbthink.com/realestate/basics/youth-housing-subscription-account.html)은 집·열쇠가 보였다. | 같은 집을 다뤄도 독자의 행동을 구분할 사물을 고른다.                                               |
| [뱅크샐러드 머니피드](https://www.banksalad.com/articles/home)                                           | 주제별 추천 6건은 제목을 그림 안에 그대로 반복하지 않았다. [생활비 절약](https://financialshopping-cdn.banksalad.com/240715_1_99a1e94c9a.jpg)은 수도꼭지에서 동전이 떨어지는 장면이다.                                                                  | 사물 둘 사이의 관계가 읽히게 그린다.                                                               |
| [NN/g 시선 추적](https://www.nngroup.com/articles/photos-as-web-content/)                                | 제품 차이를 보여 주는 사진과 장식용 사진의 주목도에 차이가 있었다.                                                                                                                                                                                      | 주차 글마다 똑같은 자동차 아이콘을 두는 방식은 피한다. 이 연구는 쇼핑 화면을 포함한 시선 관찰이다. |
| [미국 지역 뉴스 7곳의 무작위 실험, 그림 3](https://academic.oup.com/jcmc/article/26/5/265/6360038)       | 기사 안 추천 링크에 그림이 있을 때 텍스트만 있을 때보다 클릭이 많았다.                                                                                                                                                                                  | 기존 OG와 종이 일러스트를 비교한 연구는 아니다. 내부 목록에서 직접 비교한다.                       |
| [Chartbeat 이미지 실험 7천여 건](https://chartbeat.com/resources/research/testing-images-homepage-data/) | 클릭률과 클릭 이후 참여를 함께 조사했다. 발표한 상승률은 승자를 고른 실험에 한정된다.                                                                                                                                                                   | 예상 상승률을 가져오지 않는다. 목록 전체에서 실제 읽기로 이어지는지도 센다.                        |

세 서비스의 공통점은 **목록에서 제목을 그림 밖에 둔 것**이다. 16:10, 종이 질감, 색 배합은 Zento의 기존 카드와 브랜드에 맞춘 편집 제안이다.

## 3. 매번 같은 방식으로 만드는 법

| 항목    | 제작 기준                                                                                                                                                   |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 파일    | 1200×750px WebP 한 장. 원본 150KB 이하를 목표로 하고 배포 시 실제 전송량은 별도로 잰다.                                                                     |
| 구도    | 중앙에 주요 사물 하나, 관련 사물 하나. 두 사물이 겹치거나 상호작용하게 한다. 전체 폭의 약 70~80%를 쓰고 사방 8% 안쪽에 중요한 모양을 둔다.                  |
| 재질·빛 | 무광 종이를 겹친 입체감, 약간 위에서 본 사선 구도, 왼쪽 위에서 들어오는 빛과 짧은 오른쪽 아래 그림자. 작은 장식은 뺀다.                                     |
| 색      | `cream-soft #fff8e7` 바탕, `ink #211712` 윤곽, `cream-deeper #f3d997` 보조 면, `primary #ff6a00` 한 곳 강조. 새 UI 토큰은 만들지 않는다.                    |
| 문구    | 제목·연도·가격·혜택 수치·로고·태그·버튼을 넣지 않는다. 조건과 예외는 수정 가능한 제목과 요약에 남긴다. 장소 실사나 실제 경로처럼 보이는 가상 지도도 피한다. |

### 글별 편집 예시

| 글                                                                                                 | 독자가 확인할 일                     | 장면                                     |
| -------------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------------- |
| [2027년 주택 공제 변경](../../content/posts/investment/housing-tax-deduction-changes-2027.md)      | 언제부터 달라지나                    | 넘어가는 달력 앞의 작은 집               |
| [2026년 귀속 연말정산](../../content/posts/investment/year-end-tax-housing-deductions-2026.md)     | 어떤 항목을 챙길까                   | 네 칸 체크리스트를 집 모양 클립으로 고정 |
| [토지거래허가](../../content/posts/investment/land-transaction-permit-guide.md)                    | 해당 구역인가                        | 돋보기로 접힌 지도 한 구획을 확대        |
| [아파트 매매 부대비용](../../content/posts/investment/apartment-purchase-extra-costs-checklist.md) | 집값 외에 무엇을 내나                | 현관 열쇠에 긴 영수증이 매달린 모습      |
| [국민주택채권](../../content/posts/investment/national-housing-bond-cost-guide.md)                 | 매입액과 실부담은 왜 다를까          | 채권 증서에서 작은 조각이 분리되는 모습  |
| [김포공항 주차](../../content/posts/parking/gimpo-airport-nearby-parking-guide.md)                 | 비행기를 타러 갈 때 어디에 차를 둘까 | 자동차 뒤로 이륙하는 작은 비행기         |

**가장 어려운 검수는 주차 목록 첫 줄이다.** [구리](../../content/posts/parking/gyeonggi-north-guri-insect-ecology-center-parking.md)는 차와 진입 게이트, [양주](../../content/posts/parking/gyeonggi-north-yangju-insect-museum-parking.md)는 전화기와 작은 차, [시흥](../../content/posts/parking/gyeonggi-south-siheung-bugsrium-parking.md)은 현장 이정표와 차로 구별한다. 각각 본문의 진입 방법·방문 전 문의·현장 표지 확인에서 고른 소재다. 양주와 시흥은 공식 요금 확인이 안 된 글이므로 무료 표시나 정산 완료 그림을 쓰지 않는다. 장소명은 제목이 맡는다.

### 발행자가 재사용할 지시문

> 가로 16:10 블로그 썸네일 한 장. [주요 사물]과 [보조 사물]이 [동작]하는 모습. 크림색 바탕에 무광 종이를 겹쳐 만든 입체 일러스트. 짙은 갈색과 모래색, 한 곳에만 오렌지 강조. 조금 위에서 본 사선 구도, 왼쪽 위 빛, 오른쪽 아래 짧은 그림자. 중앙에 두 사물을 모으고 사방에 여백을 둔다. 폭 300px에서도 두 실루엣이 구별돼야 한다. 글자·숫자·로고·테두리·장식·추가 사물은 넣지 않는다.

1. 본문에서 독자의 질문 하나를 고른다. 편집자가 장면을 한 문장으로 정하고 위 지시문과 승인된 예시 한 장을 함께 쓴다.
2. 300px로 줄여 최신 글 앞뒤 두 편, 같은 카테고리 앞뒤 두 편과 나란히 본다. 모양이 반복되면 주된 사물이나 동작을 바꾼다. 색만 바꾸지 않는다.
3. 본문에 없는 혜택·장소·수치가 암시되는지 사람이 점검한다. 파일을 저장하고 목록 미리보기와 상세 공유 미리보기를 각각 확인한다. 요청 시점에 생성 모델을 호출하지 않는다.

## 4. 구현 순서와 변경 범위

### 1단계 — 시험할 글과 기준값 확정

- [x] 우선 현재 첫 6편과 주차 첫 3편을 1열·2열·3열로 시안 검수한다. 자동 OG와 수동 차트 두 경우가 모두 포함된다. 제목을 가렸을 때 옆 그림과 구별되고 제목을 보였을 때 본문과 모순이 없어야 한다. (투자 6편 시안 확보·검수 완료, 육아 3편·주차 7편은 이미지 생성 할당량 초기화 후 검수 예정)
- [x] 기존 목록에 5절의 노출·클릭 측정을 먼저 붙여 현재 클릭률과 주간 표본을 확인한다. (코드 계측 반영 완료, 운영 기준값 수집은 배포 후 진행)
- [ ] 시험 대상은 시작 시점의 첫 페이지 20편으로 확정한다. 상위 10편(`01`~`10`: 투자 6, 아이와 갈 곳 1, 소비자 정보 1, 혜택·지원금 2)을 먼저 적용했으며, 나머지 10편(`11`~`13` 육아, `14`~`20` 주차)은 할당량 초기화 후 생성·적용한다.

### 2단계 — 목록과 공유 이미지 분리

먼저 실패하는 테스트로 **같은 글이 목록에서는 새 썸네일을, 공유와 상세에서는 종전 이미지를 유지한다**는 동작을 고정한다.

| 변경 지점                                                                                         | 구현할 동작                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [글 메타데이터](../../lib/blog/types.ts), [로더](../../lib/blog/posts.ts)                         | 선택 필드 `thumbnail?: string`을 추가한다. `readAllPosts`와 `getPostBySlug`가 같은 필드를 읽는다. 파일은 `public/images/blog/<slug>/thumbnail-v1.webp`에 둔다. 교체 시 파일명을 올린다.                                                      |
| [글 목록 API](../../app/api/posts/route.ts), [BlogContent](../../components/blog/BlogContent.tsx) | 서버 첫 화면·검색·탭·카테고리·무한 스크롤이 같은 요약 데이터를 쓴다. 별도 이미지 조회 API나 브라우저의 파일 존재 확인 요청을 추가하지 않는다.                                                                                                |
| [PostList](../../components/blog/PostList.tsx), [PostCard](../../components/blog/PostCard.tsx)    | 기존 1·2·3열, 링크, 제목, 요약, 태그와 이미지 상자를 유지한다. 새 그림만 `next/image`의 `fill`과 `object-cover`로 안쪽 패딩 없이 채운다. 기존 OG는 잘리지 않게 현재 표시 방식을 유지한다.                                                    |
| 이미지 선택과 오류 처리                                                                           | 전환 대상은 `thumbnail` 우선, 미지정 글과 대조군은 기존 `resolveBlogPostOgImage`를 쓴다. 잘못된 로컬 경로·누락 파일·규격 오류는 발행 검사에서 잡는다. 런타임 전송 실패 시 한 번만 기존 이미지로 전환하고, 재실패하면 상자와 제목을 남긴다.   |
| 제작·검수 문서                                                                                    | [블로그 구조](../implementation/blog-page-structure.md)와 [콘텐츠 유지 가이드](../breadcrumb-and-content-maintenance-guide.md)에 선택 순서, 파일 검사와 신규 발행 예시를 추가한다. 새 글에는 썸네일을 준비하고 이관 전 글만 누락을 허용한다. |

예를 들어 주택 공제 변경 글에 다음 줄만 추가한다. 기존 `ogImage` 값은 건드리지 않는다.

```yaml
thumbnail: '/images/blog/housing-tax-deduction-changes-2027/thumbnail-v1.webp'
```

- **접근성** — 같은 링크 안에서 제목이 목적을 모두 설명할 때 그림은 [W3C 예시 2](https://www.w3.org/WAI/tutorials/images/decorative/#example-2-decorative-image-as-part-of-a-text-link)에 따라 `alt=""`로 처리한다. 그림에만 있는 필수 정보는 보이는 텍스트로 옮긴다. 기존 차트가 추가 정보를 주는 경우 대체 설명을 따로 검토한다.
- **크기와 성능** — [반응형 이미지 지침](https://web.dev/learn/design/responsive-images)에 따라 16:10 공간을 먼저 확보한다. 현재 여백 기준 `sizes` 초안은 아래와 같다. 768px부터 2열, 1024px부터 3열, 1120px 이상에서 고정 폭이다. 실제 `currentSrc`로 확인하고 첫 화면의 LCP 후보만 우선 로드 대상으로 검토한다.

```text
(min-width: 1120px) 308px, (min-width: 1024px) calc((100vw - 198px) / 3), (min-width: 768px) calc((100vw - 140px) / 2), (min-width: 640px) calc(100vw - 82px), calc(100vw - 66px)
```

**이번에 유지할 계약** — [상세 페이지](<../../app/(site)/blog/[category]/[slug]/page.tsx>)의 상단 이미지와 [본문 중복 생략](../../components/blog/PostContent.tsx), `og:image`, Twitter, `BlogPosting.image`, OG 생성 API, RSS와 사이트맵을 유지한다. 실험 중 [목록 ItemList](../../lib/seo/structured-data.ts)도 대조군과 동일하게 유지한다. 채택 후에는 전체·카테고리의 `ItemList.image`를 실제 카드 선택 결과에 맞춰 절대 URL로 갱신하고 검색 계약을 검증한다.

[기존 SEO 계획의 본문 대표 이미지 작업](./2026-12-22-zento-seo-audit-and-implementation-plan.md)과 구분한다. [Google Discover](https://developers.google.com/search/docs/appearance/google-discover)의 16:9 대형 이미지 권장은 외부 미리보기용이다. [Google 검색](https://developers.google.com/search/docs/appearance/google-images)이 선택하는 이미지나 검색 클릭률은 이번 목록 실험의 판정 지표에서 제외한다.

### 3단계 — 비교 후 확대

- [ ] 5절의 결과를 보고 첫 20편부터 적용한다. 같은 글은 카테고리·검색·다음 페이지 어디서나 같은 파일을 쓴다. 새 글이 들어오면 발행 시점부터 포맷을 적용한다.
- [ ] 다음으로 투자 카테고리 잔여분과 주차 첫 페이지를 완성하고 나머지는 목록 노출 순으로 묶어 전환한다. 지금 글 수 기준 첫 20편 이후 75편이 남는다. 매 묶음마다 전체 및 카테고리별 누락·중복 파일 수를 확인한다.
- [ ] 모든 공개 글에 썸네일이 있고 새 글의 누락을 발행 전에 잡으면 전환 완료다. 실험 분기와 임시 대상 목록을 제거한다. 회귀가 생기면 카드 선택을 기존 OG 경로로 되돌리고 파일과 원문은 보존한다.

#### 잔여 85편 일괄 생성·적용 도구

전체 95편의 고유 장면 설계표를 [scripts/blog/thumbnail-scenes.json](../../scripts/blog/thumbnail-scenes.json)에 정의했고, 자동 생성·변환·frontmatter 반영 CLI([scripts/blog/generate-thumbnails.mjs](../../scripts/blog/generate-thumbnails.mjs))를 준비했다. 우선순위 그룹은 `done-top10`(10), `batch-1-top20`(10), `batch-2-non-parking`(30), `batch-3-parking-major`(20), `batch-4-parking-rest`(25)다.

```bash
# 진행 현황 확인
pnpm generate-blog-thumbnails -- --status

# 1) 개인 GEMINI_API_KEY(.env)로 그룹별/전체 일괄 생성·변환·적용
pnpm generate-blog-thumbnails -- --batch=batch-1-top20
pnpm generate-blog-thumbnails -- --all --concurrency=2

# 2) 별도 생성한 이미지 파일(<slug>.{jpg,png,webp}) 일괄 변환·적용
pnpm generate-blog-thumbnails -- --print-batch=batch-1-top20
pnpm generate-blog-thumbnails -- --import-dir=/path/to/generated
pnpm generate-blog-thumbnails -- --montage=/tmp/thumbnails-review.png
```

95편 전체 적용을 마치면: (1) `tests/integration/blog/thumbnails.test.mjs`에서 전체 95편 `thumbnail` 필수 검사를 활성화하고, (2) 목록 `ItemList.image`를 실제 카드 이미지 절대 URL로 전환한 뒤 검색·SEO 계약을 검증한다.

## 5. 클릭이 실제 읽기로 이어졌는지 확인하기

**목록 방문자 중 글을 한 편이라도 연 사람의 비율이 높아졌는지 본다.** 특정 카드로 클릭이 몰리면서 다른 글의 클릭이 줄어드는 경우도 함께 살핀다.

1. [공용 GA4 전송 함수](../../shared/client/analytics.ts)에 `blog_list_view`, `blog_card_view`, `blog_card_click`, `blog_post_read`를 추가한다. 공개 글 키, 목록 종류, 페이지, 위치, 실험군만 허용한다. 검색어·자유 입력·개인 금액은 전송하지 않는다. [운영 호스트 제한](../../shared/client/google-tag.ts)은 유지한다.
2. **주 지표**는 기본 `/blog` 첫 페이지를 본 세션 중 첫 20편에서 한 편 이상 클릭한 세션 비율이다. 첫 목록 진입 시 한 번만 배정하고 같은 세션은 같은 군을 유지한다. 검색·필터 후 클릭, 카테고리 직접 진입과 무한 스크롤 추가분은 별도 집계한다.
3. **진단 지표**는 카드별 고유 클릭 수 ÷ 고유 노출 수다. 썸네일 영역이 50% 이상 1초 보이면 노출로 센다. 더 빠른 클릭과 키보드 선택도 노출을 먼저 한 번 기록한다. 같은 목록 방문·글 키로 중복을 막고 위치와 모바일·데스크톱을 나눠 본다.
4. **읽기 지표**는 대상 목록 방문 세션 중 클릭한 글에서 탭이 보이는 상태로 15초 이상 머물고 본문 25%까지 도달한 세션 비율로 제안한다. 클릭 출처를 탭 안에 잠시 보관해 같은 글의 상세 진입에 한 번만 연결한다. 직접 유입을 제외하고 새 탭 등 연결하지 못한 클릭은 별도 보고한다. 이는 읽기의 대리 지표다.
5. 기준값으로 의미 있는 최소 개선 폭과 필요 표본을 정하고 종료일·허용할 읽기 감소 폭을 사전에 기록한다. 표본이 충분하면 같은 기간에 세션을 50:50으로 나눠 A는 현행, B는 첫 20편 전부 새 이미지로 노출한다. 양쪽 제목·순서·카드 크기는 같다. 첫 렌더에서 한 버전만 내려가도록 하고 캐시 혼선이나 두 이미지 동시 요청이 없는지 확인한다.
6. 주 지표 차이의 95% 신뢰구간이 0을 넘고 개선 폭이 사전 목표를 충족하며 읽기와 로딩이 허용 범위 안이면 확대한다. 클릭만 늘고 읽기가 악화되면 장면과 본문이 맞는지 재검토한다. 표본이 부족하면 무리하게 실험 인프라를 추가하지 않는다. 같은 글·요일·위치의 전후 수치와 과제별 첫 선택 성공 여부를 기록하고, 클릭 개선은 미확정으로 남긴다.

표본이 적을 때는 두 목록을 처음 보는 사람에게 나눠 보여 주고 “올해 연말정산 서류를 챙기려면 어느 글을 열겠어요?”처럼 답이 한 편으로 좁혀지는 과제를 준다. 첫 선택·선택까지 걸린 시간·헷갈린 그림을 기록한다. 두 세금 글을 서로 혼동하면 달력과 체크리스트의 차이를 먼저 고친다. 이 검사는 오해를 찾는 데 쓰고 운영 클릭률과 구분한다.

## 6. 구현 완료 전에 확인할 것

- [x] 파일 검사에서 등록된 WebP의 경로·실재 여부·비율·크기와 중복을 확인한다. 발행 제외 글은 집계에서 빼고 미지정·수동 OG·자동 OG 글의 결과를 각각 검증한다. (`tests/integration/blog/thumbnails.test.mjs`)
- [x] `/blog`, `/blog/investment`, `/blog/parking`, `/blog?page=2`, 검색·탭 전환과 추가 로드에서 같은 글의 그림과 링크가 유지된다. 모바일 390px, 768px, 1024px, 1440px에서 밝은 화면과 어두운 화면, 키보드 이동과 링크 이름을 확인한다. (`tests/e2e/blog/thumbnails.spec.ts`)
- [x] 브라우저에서 이미지 실패를 재현해 무한 재요청·상자 높이 변화가 없는지 확인한다. 도표를 쓰는 두 편과 자동 OG 한 편의 상세·공유·구조화 데이터가 유지된다.
- [x] 실제 네트워크 경계에서 계측을 검증한다. 재스크롤·뒤로 가기·빠른 선택의 중복과 누락을 살핀다. (운영 모바일 실측 전송량·LCP·CLS 전후 3회 비교는 배포 후 별도 기록)
- [x] 관련 단위 테스트와 `pnpm test:integration`, `pnpm test:contracts`, `pnpm test:architecture`, 블로그 E2E 및 기존 SEO E2E, `type-check`·대상 파일 lint·포맷·빌드를 확인한다. (전체 PR 전 E2E 및 기존 `LastDigitGameTool.tsx:616` lint 오류는 범위 외로 남김)

<details>
<summary>네 칸 시안 제작 기록 · 내장 imagegen 원문</summary>

One 16:10 landscape editorial contact sheet, exactly 2 columns by 2 rows of equal landscape panels, fine pale beige dividing lines at the middle, full bleed, no outer border. Four distinct thumbnails for a Korean housing and everyday finance blog. Art direction: refined cut-paper editorial still lifes, tangible stacked matte paper, clean bold silhouettes, angled three-quarter view, subtle tactile shadows cast to lower right. Flat pale cream #fff8e7 background in every panel, ink brown #211712 details, ivory paper, warm sand #f3d997, one vivid tangerine #ff6a00 accent per scene. Identical scale, centered cluster with breathing room, fills about 70% of each panel, clear at 300px. Top left: a desk flip calendar with a page curling over, a miniature orange-roofed home in front. Top right: a clipboard with four simple check marks and an orange pencil. Bottom left: a folded parcel map with one orange highlighted land plot and a magnifying glass inspecting it. Bottom right: a compact orange car with a small passenger airplane ascending behind it. No writing, letters, numbers, captions, logos, watermark, labels, extra ornaments, faces or people anywhere.

</details>
