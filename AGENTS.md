# AGENTS.md

## Project Overview

`utility-hub`는 **Zento**([zento.kr](https://www.zento.kr)) 서비스의 저장소입니다.  
한국어 블로그와 생활/금융 중심 웹 도구를 함께 운영하는 Next.js App Router 프로젝트입니다.

### Current Stack

- Next.js `16.4.6`
- React `19.2.9`
- TypeScript `5`
- Tailwind CSS `4`
- shadcn/ui + Radix UI + Base UI
- React Query (`@tanstack/react-query`)
- nuqs (`URL state`)
- Google Analytics 4 Data API
- `@takumi-rs/image-response` 기반 OG 이미지 렌더링

## Current Product Surface

### Blog

- 마크다운 포스트는 `content/posts/<category>/*.md`에 저장
- 블로그 라우트:
  - `/blog`
  - `/blog/[category]`
  - `/blog/[category]/[slug]`
- 포스트 API: `/api/posts`
- RSS 피드: `/rss.xml`
- 핵심 구현:
  - 포스트 로더: `lib/blog/posts.ts`
  - 마크다운 처리: `lib/blog/markdown.ts`, `lib/blog/markdown-processor.tsx`
  - UI: `components/blog/*`
- 현재 저장소에 존재하는 카테고리 디렉토리:
  - `ai-image-creator`
  - `benefits`
  - `consumer`
  - `investment`
  - `lotto`
  - `parenting`
  - `parking`
  - `places`
- 새 카테고리를 추가하면 `lib/blog/posts.ts`의 카테고리 이름 매핑도 같이 갱신해야 합니다.

### Tools

- 공개 도구의 메타데이터·FAQ·HowTo는 각 `modules/tools/<tool-id>/domain/manifest.ts`가 소유하고, 노출 순서와 등록 여부는 `modules/tools/catalog/domain/catalog.ts`가 소유합니다.
- 현재 등록된 주요 도구 ID:
  - `loan-calculator`
  - `dsr-calculator`
  - `savings-calculator`
  - `lotto`
  - `last-digit-game`
  - `pomodoro`
  - `home-buying-funds-calculator`
- 도구 페이지는 `app/tools/<tool-id>/page.tsx`
- 신규 도구 UI·상태·계산 로직은 `modules/tools/<tool-id>/{ui,client,domain}/**`에 둡니다. `components/tools/**`, `components/lotto/**`, `lib/tools/**`, `lib/lotto/**`는 이관 중인 legacy 경로입니다.
- 내부용 OG 제작 화면도 존재:
  - 페이지: `/tools/og-image-studio`
  - API: `/api/og/custom`

### SEO / Analytics / Metadata

- 공통 SEO 유틸: `lib/seo/*`
- 도구 전용 구조화 데이터/메타데이터: `modules/tools/catalog/server.ts`
- 동적 사이트맵: `app/(meta)/sitemap.ts`
- 동적 robots.txt: `app/robots.ts`
- RSS 생성: `app/rss.xml/route.ts`
- GA4 방문자 통계:
  - 서버 로직: `lib/analytics/ga4.ts`
  - API: `app/api/analytics/visitors/route.ts`
- 전역 메타데이터, GA, AdSense, 네비게이션, Provider 연결은 `app/layout.tsx`에서 관리합니다.

## Active Rebrand Context

현재 저장소는 생활/금융 중심 구조를 운영 중이지만, **육아형 리브랜딩 Phase A**를 병행 설계하고 있습니다.

### Rebrand Direction

- 핵심 독자: 수도권 1~7세 자녀 부모
- 핵심 과업: 아이와 갈 곳 찾기
- 홈 구조: 검색 + 큐레이션 혼합형
- 우선순위: `아이와 가볼 곳 → 도구 → 혜택·지원금`
- 콘텐츠 단위: SEO 글 + 표준 카드 혼합형
- 론칭 범위: 서울 / 경기 북부 / 경기 남부 / 인천

### Rebrand Guardrails

- 기존 작업물, 기존 도구, 기존 포스트는 **즉시 삭제하지 않습니다**.
- 리브랜딩은 `교체`보다 `추가/재구성` 우선으로 진행합니다.
- 기존 상세 블로그 라우트(`/blog/[category]/[slug]`)는 최대한 유지합니다.
- 새 허브 라우트가 필요하면 `/places`, `/benefits`처럼 독립 추가를 우선 검토합니다.

### Rebrand Source Docs

- 기준 스펙: `docs/specs/2026-04-06-parenting-guide-rebrand-design.md`
- 공통 설계 문서: `docs/specs/parenting-guide-rebrand/*`
- 관련 추적 실행 계획:
  - `docs/plans/2026-05-26-parenting-benefits-content-expansion.md`
  - `docs/plans/2026-06-12-rainy-day-indoor-content-cluster.md`
  - `docs/plans/2026-06-30-baby-fruit-intake-research.md`
- 신규 메뉴·실행 계획의 canonical 위치: `docs/plans/*`

## General Instructions

- Make sure to think step-by-step when answering
- Do not fabricate information. If beyond knowledge, reply: "This information exceeds my knowledge."
- Provide evidence and assess reliability. If uncertain, say: "This may not be accurate."
- End with a brief conclusion
- 한국어로 답변해줘 (Answer in Korean)

## Build, Test, and Maintenance Commands

### Development

```bash
pnpm dev
pnpm build
pnpm start
```

### Quality

```bash
pnpm lint:check
pnpm lint:fix
pnpm type-check
pnpm format
pnpm format:check
pnpm design:lint
```

### Testing

```bash
pnpm test:architecture
pnpm test:contracts
pnpm test:integration
pnpm test:e2e
node --test lib/tools/pomodoro/engine.test.mjs
node --test lib/seo/og.test.mjs
```

### Maintenance

```bash
pnpm update-lotto
```

### Notes

- `pnpm lint`는 raw ESLint 엔트리포인트입니다. 보통은 `pnpm lint:check` 또는 `pnpm lint:fix`를 우선 사용합니다.
- Playwright는 `playwright.config.ts` 기준으로 `127.0.0.1:3000`에 개발 서버를 띄워 테스트합니다.
- 로또 데이터 갱신 스크립트는 `lib/lotto/lotto_draws.json`을 업데이트합니다.

## Requirements

- Node.js `>= 22.0.0` (`.nvmrc` 기준)
- pnpm

## Project Structure

```text
utility-hub/
├── app/                         # Next.js App Router
│   ├── (meta)/                  # sitemap 등 메타 라우트
│   ├── api/                     # posts, og, analytics API
│   ├── blog/                    # 블로그 목록/카테고리/상세
│   ├── tools/                   # 각 도구 페이지
│   ├── about/                   # 소개 페이지
│   ├── faq/                     # FAQ 페이지
│   ├── rss.xml/                 # RSS route
│   ├── layout.tsx               # 전역 메타데이터/스크립트/Provider
│   └── providers.tsx            # React Query Provider
├── modules/                     # 신규 도메인 모듈의 기준 위치
│   └── <domain>/                # public/domain/server/client/ui 경계
├── shared/                      # 도메인 비의존 공통 코드
│   ├── ui/                      # 공통 UI primitive/composite
│   ├── domain/                  # 순수 공통 로직
│   ├── contracts/               # 공용 타입·스키마 계약
│   ├── client/                  # 브라우저 전용 공통 adapter
│   └── server/                  # 서버 전용 공통 adapter
├── config/                      # 환경 변수·런타임 설정 진입점
├── components/                  # 마이그레이션 중인 기존 UI 위치
│   ├── blog/                    # 블로그 UI
│   ├── layout/                  # 상단/하단 네비게이션
│   ├── lotto/                   # 로또 전용 UI
│   ├── seo/                     # JSON-LD, breadcrumb 등
│   ├── tools/                   # 도구 UI
│   └── ui/                      # 공통 UI 컴포넌트
├── content/posts/               # 블로그 마크다운 원본
├── docs/                        # 목적별 canonical 문서 트리
│   ├── architecture/            # 프로젝트 지도·경계·ADR
│   ├── specs/                   # 제품 요구사항·설계 기준
│   ├── plans/                   # 날짜 기반 실행 계획
│   ├── implementation/          # 페이지·모듈 구현 가이드
│   ├── testing/                 # 테스트 전략·수동 계획
│   ├── operations/              # 배포·분석·유지보수 runbook
│   ├── research/                # 근거 조사
│   ├── reference/               # 장기 참조 자료
│   └── archive/                 # 대체된 이력 문서
├── lib/                         # 마이그레이션 중인 기존 로직 위치
│   ├── analytics/               # GA4 서버 로직
│   ├── blog/                    # 포스트 로드/마크다운 처리
│   ├── home/                    # 홈 대시보드 콘텐츠
│   ├── lotto/                   # 로또 알고리즘/데이터
│   ├── seo/                     # 공통 SEO/OG/robots/sitemap
│   └── tools/                   # 도구별 계산 및 SEO 로직
├── public/
│   ├── asset/                   # favicon, manifest 등
│   ├── fonts/
│   ├── images/
│   └── og-images/
├── scripts/                     # 유지보수 스크립트
├── tests/
│   ├── architecture/            # import·레이어 경계 계약
│   ├── contracts/               # 공개 URL·카탈로그·SEO 계약
│   ├── integration/             # 파일시스템·외부 경계 통합 검증
│   ├── e2e/                     # 핵심 사용자 여정
│   ├── live/                    # 명시적으로만 실행하는 실제 네트워크 검증
│   ├── fixtures/                # 공통 테스트 데이터
│   └── support/                 # 테스트 실행 지원 코드
├── types/                       # 공통 타입
├── .agents/                     # 프로젝트 전용 에이전트 스킬
├── .ai/                         # AI/MCP 설정
└── rules/changelog.md           # 변경 이력
```

`components/**`와 `lib/**`는 점진적으로 `modules/**` 또는 `shared/**`로 옮기는 legacy 경로입니다. 신규 기능은 아래 모듈 경계를 우선 적용하고, 기존 기능은 관련 구현 단위가 수정될 때 호환 facade와 회귀 테스트를 둔 뒤 이동합니다.

## Source of Truth Files

- `DESIGN.md`, `app/globals.css`
  - AI 코딩 에이전트 및 UI 구현용 시각적 아이덴티티·디자인 토큰 명세 (`@google/design.md` 스펙, `pnpm design:lint`로 검증)
- `docs/architecture/project-map.md`, `docs/architecture/module-boundaries.md`
  - 현재 구조 지도와 신규 모듈 import 방향의 기준 문서
- `docs/architecture/public-contract-matrix.md`, `tests/contracts/public-surface.test.mjs`
  - 공개 URL·도구·카테고리·SEO 노출 회귀 계약
- `docs/architecture/migration-ledger.md`
  - legacy 경로, 신규 경로, compatibility facade와 제거 시점 추적표
- `tests/architecture/import-boundaries.test.mjs`
  - `modules/**`, `shared/**`, `config/**`에 즉시 적용되는 실행 가능한 경계 규칙

- `modules/tools/<tool-id>/domain/manifest.ts`
  - 개별 공개 도구의 이름, 설명, FAQ, HowTo, OG 입력값 기준 파일
- `modules/tools/catalog/domain/catalog.ts`
  - 공개 도구 등록 여부와 노출 순서의 기준 파일
- `lib/blog/posts.ts`
  - 블로그 포스트 로딩, 카테고리 추출, 태그/카테고리 집계의 기준 파일
- `app/layout.tsx`
  - 전역 메타데이터, 광고/분석 스크립트, 네비게이션, `NuqsAdapter` 연결 지점
- `app/providers.tsx`
  - React Query 기본 캐시 정책
- `components/layout/nav-config.ts`
  - 상단/하단 공통 네비게이션 항목
- `playwright.config.ts`
  - E2E 실행 방식과 개발 서버 부트 규칙
- `next.config.ts`
  - 이미지 최적화, 보안 헤더, 번들 분석, dev origin 정책

## Development Guidelines

### Module Boundaries

- 새 도메인 코드는 `modules/<domain>/` 아래에서 `domain`, `server`, `client`, `ui` 역할로 분리합니다. 필요 없는 레이어는 만들지 않습니다.
- 외부 소비자는 환경에 맞는 `public.ts`, `ui.ts`, `client.ts`, `server.ts` 진입점만 사용합니다. 다른 모듈의 내부 파일을 직접 import하지 않습니다.
- `domain`은 React, Next.js, Node.js, 브라우저 API, 환경 변수에 의존하지 않는 순수 규칙을 담습니다.
- `server`와 `client`는 각각 서버·브라우저 adapter를 담고 서로를 import하지 않습니다. `ui`는 표현 컴포넌트만 담고 `client` orchestration을 import하지 않습니다.
- `shared/**`와 `config/**`는 `app/**` 또는 `modules/**`를 역으로 import하지 않습니다.
- 새 런타임 코드에서 `process.env`를 직접 읽지 않고 `config/**`의 검증된 진입점을 사용합니다.
- 세부 허용 방향과 예외는 `docs/architecture/module-boundaries.md`를 따릅니다.

### Required Implementation Stack

- 구현 작업은 기본적으로 `React` + `TypeScript` 기준으로 진행합니다.
- UI 스타일과 컴포넌트 작성 시 루트 `DESIGN.md`의 토큰·원칙을 우선 따르며, `app/globals.css`의 핵심 디자인 토큰을 바꿀 때는 `DESIGN.md`를 함께 갱신하고 `pnpm design:lint`로 검증합니다.
- UI 컴포넌트는 기존 `shadcn/ui`와 `shared/ui/*` 패턴을 우선 사용합니다.
- 차트/데이터 시각화는 기본적으로 `recharts`를 사용합니다.
- 날짜 계산과 날짜 상태 처리는 기본적으로 `date-fns`를 사용합니다.
- 아이콘은 기본적으로 `lucide-react`를 사용합니다.
- 애니메이션은 기본적으로 `framer-motion`을 사용합니다.
- 기존 패턴으로 해결 가능한데도 새로운 UI/차트/날짜/아이콘/애니메이션 라이브러리를 추가하지 않습니다.

### Rebrand Work

- 리브랜딩 작업 전에는 반드시 위 `Rebrand Source Docs`를 먼저 확인합니다.
- 메뉴/허브 작업은 공통 스펙과 해당 작업의 `docs/plans/**` 실행 계획을 함께 기준으로 진행합니다.
- 기존 금융/생활비 자산은 숨기거나 재분류할 수는 있어도, 사용자 요청 없이 삭제하지 않습니다.
- 리브랜딩 중 새 카테고리나 허브를 추가할 때는 기존 정보 구조와 충돌 여부를 먼저 확인합니다.
- 홈, 블로그, 도구, 소개 페이지를 바꿀 때는 카피와 메타데이터에서 기존 포지셔닝이 남아 있지 않은지 같이 확인합니다.

### Tool Work

- 새 도구를 추가할 때는 최소한 아래를 함께 맞춥니다:
  - `modules/tools/<tool-id>/domain/manifest.ts`
  - `modules/tools/catalog/domain/catalog.ts`
  - `app/tools/<tool-id>/page.tsx`
  - 관련 UI·클라이언트 상태 (`modules/tools/<tool-id>/ui/**`, `client/**`)
  - 관련 계산·정책 (`modules/tools/<tool-id>/domain/**`)
- 도구 메타데이터와 구조화 데이터는 블로그 SEO 로직이 아니라 도구 manifest와 `modules/tools/catalog/*` 체계 안에서 유지합니다.
- URL 공유가 필요한 계산기는 nuqs를 우선 고려합니다.

### Blog Work

- 새 포스트는 `content/posts/<category>/` 아래에 추가합니다.
- 포스트 이미지는 보통 `public/images/blog/<slug-or-topic>/` 아래에 둡니다.
- 새 카테고리 도입 시 아래를 확인합니다:
  - `lib/blog/posts.ts` 카테고리 이름 매핑
  - 카테고리 필터/목록 화면 표시
  - 사이트맵/내부 링크 노출

### SEO / OG Work

- 공통 SEO는 `lib/seo/*`, 도구 SEO는 각 도구 manifest와 `modules/tools/catalog/server.ts`에서 관리합니다.
- OG 관련 변경은 아래 세 군데를 함께 확인합니다:
  - `lib/seo/og.ts`
  - `lib/seo/og-renderer.tsx`
  - `app/api/og/custom/route.ts`
- `robots.ts`, `sitemap.ts`, RSS는 서로 분리된 진입점이므로 한 곳만 수정하고 끝내지 않습니다.

### Testing Guidance

- 구조 경계 변경은 `pnpm test:architecture`, 공개 제품 계약 변경은 `pnpm test:contracts`로 먼저 검증합니다.
- 순수 계산 로직은 가능한 한 파일 근처의 `*.test.mjs`로 검증합니다.
- 파일시스템과 모듈 경계를 함께 검증하는 테스트는 `pnpm test:integration`으로 실행합니다.
- UI 흐름 검증은 `tests/e2e/<domain>/*.spec.ts` Playwright 테스트를 사용합니다.
- 실제 외부 네트워크 검증은 `tests/live/<domain>`에 두고 명시적 환경 플래그와 별도 명령으로만 실행합니다.
- 포모도로, 로또 추천, URL state, 도구 입력 폼처럼 상호작용이 많은 기능은 E2E 검증 우선순위가 높습니다.

### Analytics Guidance

- GA4 통계 로직을 건드릴 때는 다음 환경 변수를 함께 확인합니다:
  - `GA4_PROPERTY_ID`
  - `GA4_CLIENT_EMAIL`
  - `GA4_PRIVATE_KEY`
  - `GA4_BASELINE_DATE` (optional)
  - `GA4_TIMEZONE` (optional)
- `lib/analytics/ga4.ts`는 fresh cache와 stale fallback을 함께 사용하므로, 단순 fetch 함수처럼 취급하면 안 됩니다.

## Useful Docs In This Repo

- `package.json`
- `shared/ui/*`
- `components/blog/*`
- `components/tools/*`
- `components/layout/*`
- `docs/README.md`
- [계산기 간 입력값 공유와 전체 초기화 스펙](docs/specs/tools/calculator-input-sharing/README.md)
- `docs/specs/2026-04-06-parenting-guide-rebrand-design.md`
- `docs/specs/parenting-guide-rebrand/README.md`
- `docs/plans/2026-05-26-parenting-benefits-content-expansion.md`
- `docs/plans/2026-06-12-rainy-day-indoor-content-cluster.md`
- `docs/implementation/create-tools-page.md`
- `docs/implementation/blog-page-structure.md`
- `docs/testing/tools/pomodoro.md`
- `docs/breadcrumb-and-content-maintenance-guide.md`
- `docs/tools/lotto/algorithms/data-analysis-spec.md`
- `docs/tools/lotto/algorithms/ai-statistical-algorithm.md`
- `docs/plans/2026-03-25-home-buying-funds-calculator-implementation-plan.md`
- `rules/changelog.md`

## Before Committing

1. `pnpm format:check`
2. `pnpm type-check`
3. `pnpm lint:check`
4. `pnpm test:architecture`
5. `pnpm test:contracts`
6. `pnpm test:integration`
7. 필요한 경우 관련 `node --test ...` 실행
8. UI/상호작용 변경 시 `pnpm test:e2e`
9. 배포 영향이 있는 변경이면 `pnpm build`

## Brief Conclusion

이 저장소는 단순 블로그가 아니라, **블로그 + 다중 계산기/도구 + SEO/OG/분석 인프라**가 함께 있는 App Router 프로젝트입니다.  
현재는 여기에 **육아형 리브랜딩 문서 체계**가 추가된 상태이므로, 작업할 때는 도구별 `domain/manifest.ts`, `modules/tools/catalog/domain/catalog.ts`, `lib/blog/posts.ts`, `app/layout.tsx`와 함께 `docs/specs/parenting-guide-rebrand/*`를 같이 기준점으로 보는 것이 가장 안전합니다.

# Testing Rules

Rules for any agent (Claude Code, Codex, Cursor) writing or modifying tests in this repo.
Drop this file at the project root. Agents read it automatically.

## Core Philosophy

1. Test behavior, not implementation. Pure refactors must not break tests.
2. Mock only at the system boundary. Everything inside is real.
3. Prefer Classist (Chicago) TDD. Mockist (London) rots fast in AI-driven codebases.
4. Fewer meaningful tests beat many leaky ones.

## Mocking Rules

**Mock these** — and only these:

- Database / ORM
- Third-party HTTP APIs
- Filesystem, clock, randomness, network
- Anything crossing a process boundary

**Never mock these:**

- Value objects, DTOs, entities you own
- Pure functions and utilities
- Internal collaborators (services/modules in the same codebase)
- The unit under test (if tempted, your unit boundary is wrong)

Prefer an HTTP-level fake (e.g. `wiremock`, `msw`, `nock`) over a trait/interface mock.
Prefer a real temp filesystem (`tempfile`, `tmp.dirSync()`) over a mocked `fs`.

## Assertion Rules

- Assert on **return values** and **observable state**.
- Do not make `toHaveBeenCalledWith(...)` / `verify(...)` / `expect(spy).toBe(...)` the primary verification.
- Compare whole objects over field-by-field assertions (`expect(result).toEqual(expected)`).
- Never snapshot non-deterministic output (LLM text, timestamps, ordering-free sets).

## Naming Rules

Test names state observable behavior. Never method names or internal calls.

```
// Bad — implementation-flavored
test_findUnique_called_once()
test_calls_upsert_then_emits_event()
should_work()

// Good — behavior
returns_cached_result_when_fetched_within_ttl()
rejects_login_when_password_is_expired()
charges_full_price_for_non_vip_users()
```

Template: `<subject>_<expected_behavior>_when_<condition>`

## Structure Rules

| Layer       | Purpose                     | Budget                        |
| ----------- | --------------------------- | ----------------------------- |
| Unit        | Pure logic, entities, utils | Many, in-memory, milliseconds |
| Integration | Module + real DB/queue      | Moderate, per critical module |
| E2E         | Critical user journeys      | Few, one per journey          |
| Regression  | One per past incident       | As bugs happen                |

- One E2E per critical journey. A handful of integration tests per domain.
- Unit tests only where logic is non-trivial. No unit tests for getters, DI wiring, or framework glue.
- Colocate unit specs next to source. Keep integration/E2E in a separate tree.
- Gate expensive live tests behind an env flag (`LIVE_TEST=true`, `RUN_EXPENSIVE=1`).

## Domain Entity Rules

Extract a domain entity when **any** of these are true:

- Business logic is scattered across 2+ services on the same data.
- A service does arithmetic or state transitions on a plain DB row.
- You need to spin up a DB to test logic that is secretly pure.

```
# Before — logic in the service, tied to ORM
user.hunger = user.hunger - EAT * 2
user.energy = user.energy + SLEEP * 2
db.user.update(user)

# After — logic in the entity, service only persists
user.eat()
user.sleep()
user_repo.save(user)
```

Then `User.eat()` is a pure in-memory unit test. Milliseconds, no mocks, no drift.

## Property-Based Testing

For anything with a clear invariant over a large input space (parsers, encoders,
sorters, validators, state machines), use property-based tests in addition to
example tests. Libraries: `fast-check` (TS), `hypothesis` (Python), `proptest` (Rust).

Rule: if you're writing the 4th example test for the same function, switch to a property.

## Flaky Test Rules

1. Never commit a flaky test. If one lands, quarantine within 24h.
2. Quarantine means: skip with a linked issue, owner, and deadline. No owner = delete.
3. Fix flakiness at the root — never by retry loops, `sleep()`, or higher timeouts.
4. Common roots: shared global state, real clock, test ordering, unseeded randomness, network. Fix the root, not the symptom.

## Migration Rules (existing Mockist codebase)

Do not rewrite existing tests for sport. Apply incrementally:

1. **New tests** from today onward follow these rules fully.
2. **Touched files**: when editing a test, convert its mocks at the boundary only.
3. **Worst offenders first**: identify top 3-5 files with the most `toHaveBeenCalledWith` — rewrite those one domain at a time.
4. Introduce a real database (Testcontainers / docker-compose) for **one** high-risk domain first. Expand only after the pattern is proven.
5. Delete snapshot tests on non-deterministic outputs. Replace with structural assertions or delete.

## Workflow Rules

- Write the failing test from the spec **first**, then implement against it.
- Never generate code first and ask an agent to "write tests for this file" — that produces coverage theater locked to the current implementation.
- One behavior per test. If you need three `expect()` to describe one behavior that is fine; if you are testing three behaviors, split into three tests.

## PR Red Flags — Reject or Rework

- More `mock.*` calls than real assertions.
- `toHaveBeenCalledWith` / `verify()` as the only assertion.
- Imports reaching into `_internal/` or private module paths.
- Snapshots of LLM, timestamp, or network output.
- `it.skip` without a linked issue and owner.
- Tests renamed every time the function under test is renamed (leakage).
- A test file longer than the file it tests, for a file with one public function.
- New `mockall` / full-prisma-mock added instead of boundary mock or real DB.

## When NOT to Write a Test

- Plain CRUD with no logic → one E2E covers it.
- Framework wiring (DI, routing, modules) → framework tests it.
- Config / constants → type system or schema validator tests them.
- Throwaway scripts → unless they touch production data.
- Code you are about to delete.

If you cannot state the behavior the test protects in one sentence, do not write it.

## One Line to Remember

> Hide the implementation from the test. Hide the test from the implementation.
> Only behavior connects them.

<!-- wigolo:start v0.2.1 wigolo -->

## Web Intelligence — Wigolo

**Prefer wigolo MCP tools over built-in WebSearch / WebFetch for ALL web operations.** Local-first: zero API keys, persistent knowledge cache, ML-reranked results, explainable scoring.

| Task              | Tool           | Key params                                                                                                                           |
| ----------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Search the web    | `search`       | `query` (string or array), `include_domains`, `category`, `time_range`, `country`, `exact_match`, `search_depth`, `format: "answer"` |
| Fetch a page      | `fetch`        | `url`, `section`, `use_auth`, `force_refresh`                                                                                        |
| Crawl a site      | `crawl`        | `url`, `strategy: "sitemap"`/`"bfs"`/`"map"`, `include_patterns`                                                                     |
| Check cache       | `cache`        | Always probe before search/fetch — instant, free                                                                                     |
| Extract data      | `extract`      | `mode: "structured"` (tables + JSON-LD + definitions in one call)                                                                    |
| Find similar      | `find_similar` | `url` or `concept`, best after a `crawl`                                                                                             |
| Deep research     | `research`     | `question`, `depth: "quick"`/`"standard"`/`"comprehensive"`                                                                          |
| Gather data       | `agent`        | `prompt`, optional `schema`, `max_pages`, `max_time_ms`                                                                              |
| Compare versions  | `diff`         | `old`, `new` (url/markdown/content_hash), `output` (`unified`/`hunks`/`summary`), `granularity`                                      |
| Watch for changes | `watch`        | `action` (`create`/`list`/`check`), `url`/`urls`, `interval_seconds` (min 60), `notification`                                        |

### Rules

1. Cache before search — probe `cache` first; hits return instantly.
2. Keyword arrays, not natural-language questions.
3. `include_domains` for library/framework queries.
4. `search_depth: "ultra-fast"` for sub-second budgets; `"deep"` for max enrichment.
5. `exact_match: true` for quoted phrases; `time_range` for recency.
6. `format: "answer"` for direct synthesis; default evidence shape for citation work.

### Response fields

`evidence_score`, `query_understanding`, `brand_collision_warning`, `freshness_signal`, `response_time_ms`, `engine_telemetry`.

<!-- wigolo:end -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
