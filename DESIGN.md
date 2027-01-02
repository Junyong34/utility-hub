---
version: alpha
name: Zento Warm Editorial
description: >-
  집을 사고 옮기는 데 드는 돈을 순서대로 계산하는 Zento(zento.kr)의 시각적 아이덴티티와 디자인 토큰 명세.
  따뜻한 크림·아이보리 지면 위에 선명한 오렌지 액센트와 딥 잉크 타이포그래피를 결합해,
  내집마련을 준비하는 사람이 필요한 현금·대출·이사 비용을 빠르게 확인하고 결정할 수 있도록 돕는다.
colors:
  primary: '#ff6a00'
  primary-deep: '#c94b00'
  on-primary: '#fffaf0'
  primary-text: '#b84300'
  primary-action: '#c94b00'
  primary-action-active: '#a83a08'
  on-primary-action: '#fffdf8'
  canvas: '#fffdf8'
  surface: '#faf7ef'
  cream: '#fff2cd'
  cream-soft: '#fff8e7'
  cream-deeper: '#f3d997'
  asset-tile: '#f4f1ea'
  footer-cream: '#fff1c5'
  surface-code: '#17120f'
  ink: '#211712'
  slate: '#695c4c'
  on-dark: '#fffaf0'
  destructive: '#c7351f'
  hairline: '#eee3cf'
  schedule-finance: '#b42318'
  schedule-construction: '#2f5fb3'
  schedule-grout: '#7a4fc0'
  schedule-cleaning: '#0e8074'
  schedule-delivery: '#a16207'
  schedule-moving: '#d14e00'
typography:
  hero-display:
    fontFamily: PP Editorial Old
    fontSize: 5.25rem
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: -1.5px
  display-lg:
    fontFamily: PP Editorial Old
    fontSize: 4rem
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: -1px
  heading-1:
    fontFamily: PP Editorial Old
    fontSize: 3.25rem
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: -0.5px
  stat-display:
    fontFamily: PP Editorial Old
    fontSize: 3.5rem
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: -1px
  heading-2:
    fontFamily: Pretendard Variable
    fontSize: 2.25rem
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: -0.5px
  heading-3:
    fontFamily: Pretendard Variable
    fontSize: 1.75rem
    fontWeight: 500
    lineHeight: 1.25
  heading-4:
    fontFamily: Pretendard Variable
    fontSize: 1.375rem
    fontWeight: 500
    lineHeight: 1.3
  heading-5:
    fontFamily: Pretendard Variable
    fontSize: 1.125rem
    fontWeight: 500
    lineHeight: 1.4
  subtitle:
    fontFamily: Pretendard Variable
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: Pretendard Variable
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: Pretendard Variable
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: Pretendard Variable
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1.4
  micro:
    fontFamily: Pretendard Variable
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.4
  button-md:
    fontFamily: Pretendard Variable
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.3
  code-md:
    fontFamily: JetBrains Mono
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  xxl: 20px
  full: 9999px
spacing:
  xxs: 0.25rem
  xs: 0.5rem
  sm: 0.75rem
  md: 1rem
  lg: 1.25rem
  xl: 1.5rem
  xxl: 2rem
  xxxl: 2.5rem
  section-sm: 3rem
  section: 4rem
  section-lg: 6rem
  hero: 7.5rem
components:
  button-primary:
    backgroundColor: '{colors.primary-action}'
    textColor: '{colors.on-primary-action}'
    typography: '{typography.button-md}'
    rounded: '{rounded.md}'
    height: 40px
    padding: 10px
  button-primary-active:
    backgroundColor: '{colors.primary-action-active}'
    textColor: '{colors.on-primary-action}'
  button-cream:
    backgroundColor: '{colors.cream}'
    textColor: '{colors.ink}'
    typography: '{typography.button-md}'
    rounded: '{rounded.md}'
    height: 40px
    padding: 10px
  button-dark:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.on-dark}'
    typography: '{typography.button-md}'
    rounded: '{rounded.md}'
    height: 40px
    padding: 10px
  button-secondary:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.ink}'
    typography: '{typography.button-md}'
    rounded: '{rounded.md}'
    height: 40px
    padding: 10px
  button-disabled:
    backgroundColor: '{colors.hairline}'
    textColor: '{colors.slate}'
    typography: '{typography.button-md}'
    rounded: '{rounded.md}'
    height: 40px
    padding: 10px
  button-destructive:
    backgroundColor: '{colors.destructive}'
    textColor: '{colors.on-dark}'
    typography: '{typography.button-md}'
    rounded: '{rounded.md}'
    height: 40px
    padding: 10px
  card-base:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.ink}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.lg}'
    padding: 24px
  card-muted:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.slate}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.lg}'
    padding: 24px
  card-cream:
    backgroundColor: '{colors.cream}'
    textColor: '{colors.ink}'
    typography: '{typography.body-md}'
    rounded: '{rounded.lg}'
    padding: 32px
  asset-tile:
    backgroundColor: '{colors.asset-tile}'
    textColor: '#211712'
    rounded: '{rounded.md}'
  card-cream-soft:
    backgroundColor: '{colors.cream-soft}'
    textColor: '{colors.ink}'
    typography: '{typography.body-md}'
    rounded: '{rounded.lg}'
    padding: 32px
  badge-orange:
    backgroundColor: '{colors.primary-action}'
    textColor: '{colors.on-primary-action}'
    typography: '{typography.caption}'
    rounded: '{rounded.full}'
    padding: 4px
  badge-cream:
    backgroundColor: '{colors.cream-deeper}'
    textColor: '{colors.ink}'
    typography: '{typography.caption}'
    rounded: '{rounded.full}'
    padding: 4px
  badge-dark:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.on-dark}'
    typography: '{typography.caption}'
    rounded: '{rounded.full}'
    padding: 4px
  text-input:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.ink}'
    typography: '{typography.body-md}'
    rounded: '{rounded.md}'
    height: 44px
    padding: 12px
  code-block:
    backgroundColor: '{colors.surface-code}'
    textColor: '{colors.on-dark}'
    typography: '{typography.code-md}'
    rounded: '{rounded.md}'
    padding: 16px
  footer-region:
    backgroundColor: '{colors.footer-cream}'
    textColor: '{colors.ink}'
    typography: '{typography.body-sm}'
    padding: 32px
  schedule-marker-finance:
    backgroundColor: '{colors.schedule-finance}'
    rounded: '{rounded.full}'
    width: 8px
    height: 8px
  schedule-marker-construction:
    backgroundColor: '{colors.schedule-construction}'
    rounded: '{rounded.full}'
    width: 8px
    height: 8px
  schedule-marker-grout:
    backgroundColor: '{colors.schedule-grout}'
    rounded: '{rounded.full}'
    width: 8px
    height: 8px
  schedule-marker-cleaning:
    backgroundColor: '{colors.schedule-cleaning}'
    rounded: '{rounded.full}'
    width: 8px
    height: 8px
  schedule-marker-delivery:
    backgroundColor: '{colors.schedule-delivery}'
    rounded: '{rounded.full}'
    width: 8px
    height: 8px
  schedule-marker-moving:
    backgroundColor: '{colors.schedule-moving}'
    rounded: '{rounded.full}'
    width: 8px
    height: 8px
---

## Overview

**Zento**(`zento.kr`)의 시각적 언어는 **Warm Editorial Utility**입니다.
차갑고 기계적인 대시보드 대신, 종이 잡지처럼 편안한 따뜻한 아이보리·크림 캔버스(`#fffdf8`, `#fff2cd`) 위에 깊은 에스프레소 잉크(`#211712`)로 가독성을 세우고, 선명한 선셋 오렌지(`#ff6a00`)로 핵심 행동(CTA)과 탐색 포인트를 안내합니다.

- **핵심 사용자**: 내집마련을 준비하는 사람 (아파트 탐색, 필요한 현금·월 상환액 계산, 잔금·이사 준비)
- **정보 우선순위**: `매매` -> `금리` -> `이사` -> `도구` -> `블로그`
- **시각 원칙**: 검색과 비교를 방해하는 과도한 장식을 피하고, 표준 카드·명확한 계층·충분한 여백으로 빠른 의사결정을 돕습니다.
- **구현 소스 오브 트루스**: CSS 변수 및 테마 매핑은 `app/globals.css`, 공통 프리미티브는 `shared/ui/*`에 위치합니다.

## Logo

브랜드의 한 문장은 **"집 살 때 드는 돈, 순서대로"**입니다. 로고 **지붕 Z**는 집 실루엣의 양옆을 파내 Z를 만든 심볼과 `Zento` 글자로 구성합니다.

- **원본**: 도형과 색은 `config/brand.ts`의 `BRAND_MARK` 한 곳에서 관리합니다. 값을 바꾸면 `pnpm generate-brand`로 파비콘·앱 아이콘(`app/favicon.ico`, `public/asset/*`)과 섹션 OG 이미지(`public/og-images/*`)를 다시 만듭니다.
- **화면**: 헤더와 푸터는 `@components/layout/logo.tsx`의 `Logo`를 씁니다. 심볼은 `primary` 배경에 `on-primary` 도형, 글자는 `ink`(`text-foreground`)입니다.
- **16px**: 가로 획을 픽셀 격자에 맞춘 `smallPath`를 씁니다. 기본 도형을 줄여 쓰지 않습니다.
- **Do** 심볼 옆에 `Zento`를 첫 글자까지 온전히 쓰고, 좁은 곳에서는 심볼만 씁니다.
- **Don't** 글자 로고의 Z를 심볼로 바꾸지 않습니다(`2ento`로 읽힘). 윗변을 꺾은 선으로 바꾸거나, 기울이거나, 그라데이션·그림자를 넣지 않습니다.

## Colors

팔레트는 순백(`#ffffff`)과 순흑(`#000000`)을 지양하고, 웜 뉴트럴(Warm Neutral) 기반 위에 오렌지·선샤인 계열을 강조색으로 사용합니다.

### Brand & Accent

- **Primary (`#ff6a00`)**: 로고, 활성 표시선, 포커스 링, 진행 막대, 차트 1번 시리즈처럼 글자가 올라가지 않는 강조에 사용합니다.
- **Primary Action (`#c94b00`)**: 핵심 CTA, 배지, 선택된 항목처럼 글자나 아이콘이 올라가는 오렌지 배경입니다. 누르거나 올렸을 때는 `primary-action-active (#a83a08)`를 씁니다.
- **On Primary Action (`#fffdf8`)**: Primary Action 위의 텍스트와 아이콘 색상입니다. 라이트 4.60:1, 다크 6.91:1이며 `tests/contracts/color-contrast.test.mjs`가 4.5:1을 확인합니다.
- **Primary Text (`#b84300`)**: 밝은 배경 위의 오렌지 글자, 링크, 상태를 나타내는 아이콘에 `text-primary-text`로 사용합니다. 크림 계열 배경에서도 4.5:1을 넘으며 다크 값이 따로 있어 `dark:text-primary`를 붙이지 않습니다. `text-primary`는 글자 옆 장식 아이콘에만 씁니다.
- **Primary Deep (`#c94b00`)**: 테두리, 지도 표시, 차트 계열에 사용합니다. 크림 배경 위에서 4.5:1에 못 미치므로 글자에는 쓰지 않습니다.
- **On Primary (`#fffaf0`)**: 로고 심볼처럼 Primary 위에 놓는 도형 색상입니다. 글자에는 쓰지 않습니다.
- **Sunshine 보조 팔레트** (`app/globals.css`): `--sunshine-300 (#ffd58a)`, `--sunshine-500 (#ffb238)`, `--sunshine-700 (#f47b20)`, `--sunshine-800 (#dd5f0e)`, `--sunshine-900 (#a83a08)`, `--yellow-saturated (#ffd21f)`는 히어로 선셋 그라데이션(`--hero-sunset-gradient`), 스트라이프 밴드(`--sunset-stripe-gradient`), Recharts 차트 시리즈에 사용합니다.

### Surfaces & Neutrals

- **Canvas (`#fffdf8`)**: 기본 페이지 및 기본 카드 배경. 눈부심을 줄인 따뜻한 화이트입니다.
- **Surface (`#faf7ef`)**: 보조 섹션, Muted 블록, 입력 비활성 배경에 사용합니다.
- **Cream (`#fff2cd`) / Cream Soft (`#fff8e7`) / Cream Deeper (`#f3d997`)**: 큐레이션 강조 카드, CTA 배너, 폼 패널, 보조 배지 등 정보 구획을 부드럽게 강조할 때 사용합니다.
- **Footer Cream (`#fff1c5`)**: 하단 사이트 푸터 영역 전용 배경입니다.
- **Surface Code (`#17120f`)**: 코드 블록과 사진형 다크 카드(`card-photographic`) 배경입니다.
- **Hairline (`#eee3cf`)**: 기본 경계선. `app/globals.css`에는 `--hairline-soft (#f3eadb)`, `--hairline-strong (#d6c2a0)`, `--beige-deep (#dfc99e)`가 단계별로 정의되어 있습니다.

### Text & Semantic

- **Ink (`#211712`)**: 본문과 헤드라인의 기본 전경색입니다.
- **Slate (`#695c4c`)**: 보조 설명, 메타 정보, 카드 설명 텍스트(`--muted-foreground`)에 사용합니다.
- **On Dark (`#fffaf0`)**: 다크 버튼·코드 블록·다크 배지 위의 전경색입니다.
- **Destructive (`#c7351f`)**: 오류 상태 및 삭제·경고 액션에 사용합니다.

### Schedule Category Colors

입주·이사 플래너 일정 분류 6개에만 쓰는 색입니다(`app/globals.css`의 `--schedule-*`, Tailwind `bg-schedule-*`·`border-schedule-*`). 일정 칩의 왼쪽 막대·점·달력 표시처럼 작은 면적에만 쓰고, **항상 분류 이름 텍스트와 함께** 표시합니다. 색만으로 분류를 구분하지 않으며, 칩의 글자는 기본 전경색(`ink`)을 유지합니다.

| Token                   | 분류      | Light     | Dark      |
| :---------------------- | :-------- | :-------- | :-------- |
| `schedule-finance`      | 잔금·대출 | `#b42318` | `#ff8a75` |
| `schedule-construction` | 시공      | `#2f5fb3` | `#86a9ff` |
| `schedule-grout`        | 줄눈·탄성 | `#7a4fc0` | `#c3a6ff` |
| `schedule-cleaning`     | 청소      | `#0e8074` | `#4fd1bf` |
| `schedule-delivery`     | 배송      | `#a16207` | `#f0b44c` |
| `schedule-moving`       | 이사·기타 | `#d14e00` | `#ff9a4d` |

### Dark Mode Reference

`.dark` 클래스 활성화 시(`app/globals.css`), 웜 다크 팔레트로 전환됩니다:

| Token                                      | Light                 | Dark                  |
| :----------------------------------------- | :-------------------- | :-------------------- |
| `primary` / `primary-deep`                 | `#ff6a00` / `#c94b00` | `#ff7a18` / `#f05f00` |
| `on-primary`                               | `#fffaf0`             | `#1f140d`             |
| `primary-text`                             | `#b84300`             | `#ff7a18`             |
| `primary-action` / `primary-action-active` | `#c94b00` / `#a83a08` | `#ff7a18` / `#f05f00` |
| `on-primary-action`                        | `#fffdf8`             | `#1f140d`             |
| `canvas` / `surface`                       | `#fffdf8` / `#faf7ef` | `#14100d` / `#1f1914` |
| `cream` / `cream-soft`                     | `#fff2cd` / `#fff8e7` | `#332314` / `#271d16` |
| `asset-tile`                               | `#f4f1ea`             | `#d8d2c8`             |
| `ink` / `slate`                            | `#211712` / `#695c4c` | `#fff6e8` / `#c9b695` |
| `destructive`                              | `#c7351f`             | `#ff755f`             |

## Typography

한글 UI 가독성과 에디토리얼 인상을 분리하기 위해 3개 폰트 패밀리를 역할별로 사용합니다.

- **UI Sans (`Pretendard Variable`, fallback `Noto Sans KR`)**: 로컬 웹폰트(`app/(site)/layout.tsx`)로 로드하여 런타임 외부 요청 없이 빠른 렌더링을 보장합니다. 본문(`body-md`), 카드, 폼, 버튼, H2~H5 제목에 사용합니다.
- **Editorial Serif (`PP Editorial Old`, fallback `Georgia, serif`)**: 히어로 디스플레이(`hero-display`), 대형 지표(`stat-display`), 최상위 페이지 타이틀(`heading-1`)에 제한적으로 사용하여 에디토리얼 무게감을 부여합니다.
- **Code Mono (`JetBrains Mono`)**: 코드 블록(`code-md`)과 고정폭 숫자/기술 표기에 사용합니다.
- **반응형 스케일**: `767px` 이하 모바일 뷰포트에서는 `hero-display`, `display-lg`, `heading-1`을 `2.5rem`, `heading-2`를 `1.875rem`으로 축소해 화면 이탈을 방지합니다.

## Layout

- **모바일 우선 + 반응형 하단 내비게이션**: 데스크톱에서는 상단 `DesktopNav`, 모바일에서는 하단 고정 `BottomNav`를 노출합니다. 계산 화면과 아파트 매수 과정(`hasInlineSiteControls`)에서는 입력칸과 계산기 버튼을 가리지 않도록 고정하지 않고 푸터 끝에 둡니다. 공유 버튼도 띄우지 않고 본문 위쪽에 둡니다. 아파트 탐색은 독립 레이아웃이지만 목록과 지도에 `BottomNav`를 함께 쓰고, 계산 막대가 고정되는 단지 상세에서는 숨깁니다. `<main>`에 `pb-24 md:pb-0` 여백을 확보합니다.
- **데스크탑 2단계 컨테이너 스케일**: 모든 공개 페이지와 푸터는 수평 패딩 `px-4 sm:px-6`을 공통으로 두고 아래 너비만 사용합니다(`@shared/ui/page-container.tsx`).
  - `wide` (`max-w-[70rem]`, `1120px`, 패딩 제외 실폭 `1072px`로 상단 `DesktopNav`의 `67rem`과 정렬): 홈, 매매 준비, 금리 정보, 이사 준비, 도구 메인, 블로그 목록·상세, 혜택, 소개, 입주·이사 플래너, 다열/복합 도구, 하단 푸터
  - `workspace` (`max-w-[120rem]`, `1920px`): 3D 이삿짐 톤수 계산기의 도구 전환 막대, 제목·설명과 작업 영역을 같은 양끝에 맞춥니다. 하단 안내 글은 `wide`를 유지합니다. 전체 보기에서는 작업 영역의 최대 너비 제한을 풀고 좌우 패딩은 유지합니다.
  - `narrow` (`max-w-3xl`, `48rem` / `768px`, 패딩 제외 실폭 `720px`): FAQ, 단일 컬럼 계산기(`CalculatorPage` 계열)
- **간격 리듬**: 컴포넌트 내부는 `xs(0.5rem)`~`xxl(2rem)` 스케일을 사용하고, 페이지 섹션 간 구분은 `section-sm(3rem)`, `section(4rem)`, `section-lg(6rem)`, 히어로 상하 여백은 `hero(7.5rem)`을 기준으로 정렬합니다.
- **정보 구조 우선순위**: 홈은 매수 과정 여섯 단계 히어로(대표 계산기·매매가 입력 바로가기) -> 아파트 찾기(동의 전 도식·목록, 동의 후 지도·온디맨드 실거래) -> 매매 비용(3항목 비중 막대·면적 구분) -> 대출과 금리(공시 범위·상환 차트) -> 입주·이사(실제 규격 5종·지연 3D) -> 더 많은 계산기(4종)·읽어볼 가이드(2건) 순으로 배치합니다. 짧은 가로형·확대 화면(`max-height: 480px`)에서는 홈 하단 메뉴를 본문 흐름에 두어 단계 버튼을 가리지 않게 합니다.
- **가로 스크롤 필터 레일**: 지역/연령 필터 칩이 넘칠 때는 `.places-filter-rail-track`과 양 끝 블러 엣지 마스크로 스크롤 가능성을 암시합니다.

## Elevation & Depth

평면적인 지면 감각을 기본으로 하며, 그림자는 최소화하고 경계선(`hairline-soft`, `hairline`, `beige-deep`)과 배경 톤 차이(`canvas` vs `surface` vs `cream`)로 계층을 구분합니다.

- **Subtle (`--elevation-subtle`)**: `rgb(0 0 0 / 0.04) 0 1px 2px 0` — 가벼운 인터랙션 요소
- **Card (`--elevation-card`)**: `rgb(0 0 0 / 0.04) 0 4px 12px 0` — 강조 상품/기능 카드(`.card-feature-product`)
- **Mockup (`--elevation-mockup`)**: `rgb(0 0 0 / 0.08) 0 12px 24px -4px` — 프리뷰·목업 프레임
- **Modal (`--elevation-modal`)**: `rgb(0 0 0 / 0.12) 0 16px 48px -8px` — 다이얼로그 및 오버레이

## Shapes

모서리 반경은 컴포넌트 크기에 비례해 일관되게 적용합니다.

- **`xs (4px)` / `sm (6px)`**: 작은 보조 요소, 체크박스, 인라인 태그
- **`md (8px)`**: 버튼(`Button`), 텍스트 입력(`Input`), 텍스트 영역, 코드 블록
- **`lg (12px)`**: 기본 카드(`Card`), 폼 패널, CTA 배너, 기본 `--radius`
- **`xl (16px)` / `xxl (20px)`**: 대형 피처 패널, 시트/모달 컨테이너
- **`full (9999px)`**: 배지(`Badge`), 필터 칩, 필(pill) 형태 컨트롤

## Motion & Micro-interaction

모션은 `framer-motion` 또는 가벼운 CSS 전환을 사용하며, 과도한 바운스 대신 빠르고 절제된 피드백을 지향합니다.

| Motion              | Duration | Timing Function                 | 용도                                                                                                                                                                               |
| :------------------ | :------- | :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `button-transition` | `180ms`  | `ease`                          | 배경·테두리·텍스트·그림자 상태 변화 즉각 피드백                                                                                                                                    |
| `input-transition`  | `160ms`  | `ease`                          | 입력 포커스 테두리 및 링(`--ring`) 강조                                                                                                                                            |
| `parenting-breathe` | `9000ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | 배경 요소 무한 미세 부유 (`prefers-reduced-motion: reduce` 시 반드시 비활성화)                                                                                                     |
| `hero-sunset`       | 연속     | 셰이더                          | 홈 히어로 노을빛 물결. 768px 이상·마우스 환경에서만 움직이고 마우스에 반응하며, 그 밖에는 정지 이미지. 위에 놓는 글자는 `ink`, 오렌지 글자와 단계 목록은 `canvas` 바탕 위에만 둔다 |

## Voice & Content Strategy

톤은 **실용형(Practical Guide)**으로 고정합니다. 감성 육아 에세이, 불안 자극, 과장된 홍보 어조를 쓰지 않습니다.

- **카피 3원칙**: 바로 찾게 한다 -> 바로 비교하게 한다 -> 바로 결정하게 한다.
- **좋은 카피 예시**: `비 오는 날 수원에서 아이와 갈 만한 곳 8곳`, `지역, 연령, 날씨, 예산 기준으로 주말 계획을 바로 정리`
- **피해야 할 카피**: `엄마들이 꼭 알아야 할 최고의 비밀 장소`, `놓치면 후회하는 역대급 육아템`
- **브랜드 표기**: 도메인은 `zento.kr`를 유지하되, 사용자 노출 화면에서는 육아 가이드 맥락에 맞춰 일관된 명칭(`육아 실전 가이드 by Zento`)을 사용하고 기존 금융/생활 도구 포지셔닝과 혼용하지 않습니다.

## Components

공통 UI는 `shadcn/ui`(`radix-nova` 스타일)와 `shared/ui/*`를 우선 사용합니다. 아이콘은 `lucide-react`, 차트는 `recharts`를 기본으로 합니다.

- **Buttons** -> `@shared/ui/button.tsx` — `button-primary`, `button-primary-active`, `button-cream`, `button-dark`, `button-secondary`, `button-disabled`, `button-destructive` (기본 높이 `40px`, 반경 `rounded.md`)
- **Cards** -> `@shared/ui/card.tsx` — `card-base`, `card-muted`, `card-cream`, `card-cream-soft` (기본 반경 `rounded.lg`, `hairline-soft` 또는 `beige-deep` 테두리)
- **Badges** -> `@shared/ui/badge.tsx` — `badge-orange`, `badge-cream`, `badge-dark` (완전한 pill 형태 `rounded.full`, `caption` 600 웨이트)
- **Inputs** -> `@shared/ui/input.tsx` — `text-input` (높이 `44px`, 모바일 자동 줌 방지를 위해 기본 `16px` / 데스크톱 `14px`, 포커스 시 `primary` 링)
- **Page Container** -> `@shared/ui/page-container.tsx` — `PageContainer`, `pageContainerClassName` (`wide` `70rem` / `narrow` `3xl`, `px-4 sm:px-6`)
- **Page Shell** -> `@shared/ui/paper-page-shell.tsx` — 종이 질감의 웜 캔버스 기반 페이지 공통 래퍼 (`variant="editorial"` 허브/목록용 크림 그라데이션+글로우·격자, `variant="calm"` 상세/계산기/플래너용 절제된 상단 틴트)

## Do's and Don'ts

- **Do** 새로운 UI를 만들 때 `app/globals.css`의 시맨틱 토큰(`bg-canvas`, `bg-cream`, `text-ink`, `text-muted-foreground`, `border-hairline-soft`)과 `shared/ui/*` 컴포넌트를 우선 사용하세요.
- **Do** 화면당 가장 중요한 행동(CTA)에만 `primary-action (#c94b00)`을 집중하고, 보조 액션은 `button-cream`, `button-secondary`, `button-dark`로 위계를 나누세요.
- **Do** 글자나 아이콘이 올라가는 오렌지 배경에는 `bg-primary-action text-on-primary-action`을 쓰세요. `#ff6a00` 위 `#fffaf0`은 약 2.76:1로 WCAG AA(4.5:1)에 못 미칩니다.
- **Do** 애니메이션에는 항상 `prefers-reduced-motion: reduce` 대응을 포함하세요.
- **Don't** 순백(`#ffffff`)이나 차가운 블루-그레이(`slate-*` 기본 Tailwind 팔레트)를 임의로 하드코딩해 따뜻한 크림·잉크 지면 톤을 깨뜨리지 마세요.
- **Don't** 기존 `shadcn/ui`, `lucide-react`, `recharts`, `framer-motion`으로 해결할 수 있는 UI에 새 디자인/아이콘/차트 라이브러리를 추가하지 마세요.
- **Don't** `shaders`(WebGPU 셰이더)를 홈 히어로 배경 말고 다른 곳에 쓰지 마세요. 엔진이 압축해도 300KB를 넘습니다. 홈에서도 정지 이미지를 먼저 보여 주고, 마우스를 쓰는 넓은 화면에서만 지연 로드하며, 멈춤 버튼과 `disableTelemetry`를 유지합니다.
- **Don't** 장소 카드와 블로그 글에 불안을 자극하거나 과장된 홍보성 문구를 넣지 마세요.
