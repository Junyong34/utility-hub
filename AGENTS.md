# AGENTS.md

## Project Overview

`utility-hub`는 **Zento**([zento.kr](https://www.zento.kr))의 Next.js App Router 저장소입니다.  
Zento는 집을 사고 옮기는 사람이 필요한 현금·대출·이사 비용을 순서대로 계산하는 한국어 서비스입니다.

- 포지셔닝 기준: `config/site.ts`의 `SITE_CONFIG`
- 핵심 독자: 내집마련을 준비하는 사람
- 핵심 과업: 아파트를 찾고, 매수에 필요한 현금과 월 상환액을 계산하고, 잔금·입주·이사를 준비하기
- 노출 우선순위(`components/layout/nav-config.ts`): 매매 → 금리 → 이사 → 도구 → 블로그

전환 기준 문서는 `docs/plans/2026-12-10-zento-housing-cost-transition-plan.md`입니다. 진행 중인 아파트 지도 검색·매수 자금 리포트는 `docs/specs/2026-12-15-apartment-search-and-report-spec.md`를 기준으로 합니다.

## Product Surface

라우트의 소유자와 import 방향은 `docs/architecture/project-map.md`가 기준입니다. 아래는 작업 위치를 고르기 위한 요약입니다.

- **홈·매매·금리·이사**: `/`, `/home-buying`, `/mortgage-rates`, `/moving`
- **아파트 탐색·리포트(1차 구현 중)**: `/home-buying/apartments`, `/home-buying/apartments/report`, API `/api/apartments/{search,detail,section,district-sales}`
- **도구**: `/tools`와 `/tools/<tool-id>`. 부동산·세금·대출·청약 계산기와 이삿짐 톤수 계산기, 생활 도구(로또, 끝자리 게임)
- **블로그**: `/blog`, `/blog/[category]`, `/blog/[category]/[slug]`, `/api/posts`, `/rss.xml`
- **인형뽑기 시제품**: `/tools/claw-machine-game`은 `/tools` 생활 도구에서 로또 다음에 베타로 표시합니다. 정식 등록 전까지 `noindex`를 유지하고 사이트맵과 도구 전환 메뉴에서는 제외합니다. 단계와 공개 조건은 `docs/plans/2026-12-29-claw-machine-game-plan.md`, 가게 화면과 이야기는 `docs/plans/2026-12-30-zento-claw-shop-plan.md`
- **보조 페이지**: `/benefits`(푸터에서만 연결), `/about`, `/faq`
- **내부용 OG 제작**: `/tools/og-image-studio`, `/api/og/custom`
- **Route group**: `app/(site)`(일반 화면, 루트 layout), `app/(apartments-explore)`, `app/(purchase-report)`, `app/(claw-game)`(각자 전용 layout), `app/(meta)`(sitemap)

### 종료·보존 영역

- 장소 검색(`/places`)과 공개 장소 API는 종료됐습니다. 같은 장소의 주차 글이 있는 상세 주소는 `/blog/parking/*`로 영구 리디렉션합니다(`content/places/parking-redirects.ts` → `next.config.ts`). 계약: `tests/contracts/places-shutdown.test.mjs`
- 장소 원천과 화면 코드는 2026-12-21에 지웠고, `content/places`에는 주차 글 리디렉션 표만 남아 있습니다. 주차 글(`content/posts/parking/**`)은 계속 발행합니다.
- `content/benefits/**`, 육아·혜택 포스트와 `components/benefits`, `lib/benefits`는 이관 전 자산으로 남아 있습니다. 새 기능의 의존 대상으로 삼지 않고, 삭제는 사용자 요청이 있을 때만 합니다.
- 새 주제를 추가하면 홈, 네비게이션, 소개·FAQ, 메타데이터에서 이전 포지셔닝(육아, 아이와 갈 곳)이 남아 있지 않은지 함께 확인합니다.

## Stack

버전은 `package.json`이 기준입니다. 주요 구성:

- Next.js(App Router), React, TypeScript, Tailwind CSS 4
- shadcn/ui + Radix UI
- `@tanstack/react-query`, `nuqs`(URL state)
- Google Analytics 4 Data API, `@takumi-rs/image-response`(OG)
- 네이버 지도, 공공데이터 API(`modules/public-data`), 한국은행 ECOS(금리 수집)

요구 사항: Node.js `>= 22.0.0`(`.nvmrc`), pnpm. 명령은 `package.json`의 `scripts`를 기준으로 합니다.

## General Instructions

- 한국어로 답변합니다.
- 단계별로 생각하고, 근거와 신뢰도를 함께 제시합니다.
- 모르면 "This information exceeds my knowledge."라고 답하고, 불확실하면 "This may not be accurate."라고 표시합니다.
- 답변은 짧은 결론으로 끝냅니다.

## Where To Work

- **[구조 지도와 route owner](docs/architecture/project-map.md)** — 수정 위치를 찾을 때
- **[모듈 경계와 import 규칙](docs/architecture/module-boundaries.md)** — `modules/**`, `shared/**`, `config/**`를 만들거나 수정할 때
- **[공개 계약 매트릭스](docs/architecture/public-contract-matrix.md)** — URL, 도구, 카테고리, SEO 노출을 바꿀 때
- **[이관 ledger](docs/architecture/migration-ledger.md)** — legacy 경로(`components/**`, `lib/**`)를 옮기거나 제거할 때
- **[공공데이터 API 구조](docs/architecture/public-data-api.md)** — 실거래·관리비·주소·좌표 API를 다룰 때
- **[아파트 검색·리포트 스펙](docs/specs/2026-12-15-apartment-search-and-report-spec.md)과 [실행 계획](docs/plans/2026-12-15-apartment-search-and-report-plan.md)** — `modules/apartments`, `modules/purchase-report`, `modules/public-data`를 다룰 때
- **[계산기 입력값 공유 스펙](docs/specs/tools/calculator-input-sharing/README.md)** — 계산기 간 입력 연결, `modules/calculator-session`을 다룰 때
- **[이삿짐 톤수 계산기 화면 스펙](docs/specs/tools/moving-truck-calculator-screen.md)** — `modules/tools/moving-truck-calculator` 화면을 고칠 때
- **[도구 페이지 작성 가이드](docs/implementation/create-tools-page.md)** — 새 도구를 추가할 때
- **[블로그 구조](docs/implementation/blog-page-structure.md)와 [브레드크럼·콘텐츠 유지 가이드](docs/breadcrumb-and-content-maintenance-guide.md)** — 포스트나 카테고리를 바꿀 때
- **[SEO 감사 스펙](docs/specs/2026-12-13-zento-seo-audit-and-optimization-spec.md)** — 메타데이터, sitemap, 구조화 데이터를 바꿀 때
- **[금리 수집 계획](docs/plans/2026-12-10-mortgage-rate-data-pipeline.md)** — `modules/mortgage-rates`, `data/mortgage-rates`, `collect-rates`를 다룰 때
- **[DESIGN.md](DESIGN.md)** — UI를 만들거나 `app/globals.css` 토큰을 바꿀 때
- **[문서 지도](docs/README.md)** — 위 목록에 없는 계획·스펙을 찾을 때

신규 메뉴·실행 계획의 canonical 위치는 `docs/plans/*`입니다.

## Source of Truth

- `modules/tools/<tool-id>/domain/manifest.ts` — 도구 이름, 설명, FAQ, HowTo, OG 입력값
- `modules/tools/catalog/domain/catalog.ts` — 도구 등록 여부, 노출 순서, 그룹·섹션
- `tests/contracts/public-surface.test.mjs`, `tests/contracts/tool-catalog.test.mjs` — 공개 URL·카탈로그·SEO 회귀 계약
- `tests/architecture/import-boundaries.test.mjs` — 경계 규칙을 실행하는 테스트
- `lib/blog/posts.ts` — 포스트 로딩, 카테고리 이름 매핑(`CATEGORY_NAMES`), 태그·카테고리 집계
- `components/layout/nav-config.ts` — 상단·하단 네비게이션과 푸터 항목
- `config/site.ts`, `config/env/*` — 사이트 정보와 검증된 환경 변수 진입점
- `app/(site)/layout.tsx` — 전역 메타데이터, GA, AdSense, 네비게이션, `Providers`, `NuqsAdapter` 연결 지점
- `app/providers.tsx` — React Query 기본 캐시 정책
- `playwright.config.ts` — E2E 실행 방식과 개발 서버 부트 규칙
- `next.config.ts` — 이미지 최적화, 보안 헤더, 장소 리디렉션, 번들 분석, dev origin 정책

## Development Guidelines

### Module Boundaries

- 새 도메인 코드는 `modules/<domain>/`에 두고 필요한 레이어(`domain`, `server`, `client`, `ui`)만 만듭니다.
- 외부 소비자는 `public.ts`, `ui.ts`, `client.ts`, `server.ts` 진입점만 import합니다.
- `domain`은 React, Next.js, Node.js, 브라우저 API, 환경 변수에 의존하지 않습니다.
- `server`와 `client`는 서로를 import하지 않고, `ui`는 `client` orchestration을 import하지 않습니다.
- `shared/**`와 `config/**`는 `app/**`이나 `modules/**`를 import하지 않습니다.
- 런타임 코드는 `process.env`를 직접 읽지 않고 `config/**` 진입점을 거칩니다.
- `components/**`, `lib/**`, `hooks/**`, `types/**`는 이관 중인 legacy 경로입니다. 새 모듈에서 이 경로로 되돌아 import하지 않고, 수정할 때 facade와 회귀 테스트를 둔 뒤 옮깁니다.

### Implementation Stack

- 구현은 `React` + `TypeScript`로 합니다.
- UI는 `shadcn/ui`와 `shared/ui/*` 패턴을 먼저 씁니다.
- 차트는 `recharts`, 날짜는 `date-fns`, 아이콘은 `lucide-react`, 애니메이션은 `framer-motion`을 씁니다. 기존 패턴으로 풀 수 있으면 새 라이브러리를 추가하지 않습니다.
- 디자인 토큰을 바꾸면 `DESIGN.md`를 함께 갱신하고 `pnpm design:lint`로 검증합니다.

### Tool Work

새 도구는 아래를 함께 맞춥니다.

- `modules/tools/<tool-id>/domain/manifest.ts`와 `public.ts`
- `modules/tools/catalog/domain/catalog.ts`(등록과 순서, 그룹)
- `app/(site)/tools/<tool-id>/page.tsx`
- `modules/tools/<tool-id>/{ui,client,domain}/**`

도구 SEO는 블로그 로직이 아니라 manifest와 `modules/tools/catalog/*` 안에서 관리합니다. URL 공유가 필요한 계산기는 `nuqs`를 먼저 검토하되, 개인 금액은 URL에 싣지 않고 `modules/calculator-session`의 `sessionStorage` draft·handoff를 씁니다.

### Blog Work

- 포스트는 `content/posts/<category>/`에, 이미지는 `public/images/blog/<slug-or-topic>/`에 둡니다.
- 현재 카테고리 디렉터리: `ai-image-creator`, `benefits`, `consumer`, `investment`, `lotto`, `parenting`, `parking`, `places`
- 새 카테고리는 `lib/blog/posts.ts`의 `CATEGORY_NAMES`, 카테고리 필터·목록, sitemap·내부 링크를 함께 갱신합니다.

### SEO / OG Work

- 공통 SEO는 `lib/seo/*`에서 관리합니다.
- OG 변경은 `lib/seo/og.ts`, `lib/seo/og-renderer.tsx`, `app/api/og/**`(`custom`, `blog`, `tools`)를 함께 확인합니다.
- `robots.ts`, `app/(meta)/sitemap.ts`, `app/rss.xml/route.ts`는 분리된 진입점이므로 한 곳만 고치고 끝내지 않습니다.

### Data and Analytics

- 아파트·금리 원천 데이터는 `data/apartments`, `data/mortgage-rates`에 있고 `pnpm collect-apartments`, `pnpm collect-rates`로 갱신합니다. 탐색 화면의 단지·좌표는 `pnpm collect-apartments -- --districts=<시군구코드>`로 `data/apartments/districts`에 수집하고, 실거래가·관리비·주변시설은 사용자가 펼칠 때 조회합니다. 비공개 데이터는 `data/private`에 둡니다.
- 공공데이터·지도 키(`DATA_GO_KR_SERVICE_KEY`, `JUSO_SEARCH_KEY`, `JUSO_COORD_KEY`, `NEXT_PUBLIC_NAVER_MAP_CLIENT_ID`, `ECOS_API_KEY`)는 `.env.example`과 `config/env/*`로 확인합니다.
- GA4(`lib/analytics/ga4.ts`)는 fresh cache와 stale fallback을 함께 씁니다. 단순 fetch 함수처럼 다루지 않고 `GA4_PROPERTY_ID`, `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY`를 함께 확인합니다.
- 로또 데이터는 `pnpm update-lotto`가 당첨번호(`lib/lotto/lotto_draws.json`)와 1등 당첨 정보(`data/lotto/first-prizes.json`)의 빠진 회차를 채웁니다. GitHub Actions가 매주 토요일 밤과 일요일 아침에 실행해 `main`에 커밋합니다.

### Testing

- 구조 경계: `pnpm test:architecture`
- 공개 제품 계약: `pnpm test:contracts`
- 파일시스템·외부 경계: `pnpm test:integration`
- 순수 계산 로직: 파일 옆 `*.test.mjs`를 `node --test <path>`로 실행
- UI 흐름: `tests/e2e/<domain>/*.spec.ts` Playwright. 계산기·URL state·폼처럼 상호작용이 많은 기능을 먼저 검증합니다.
  - 작업 중과 커밋 전: `pnpm test:e2e:changed`. 커밋하지 않은 변경과 연결된 화면의 테스트만 빌드 후 실행합니다. `--dry-run`은 고른 목록만 보여 주고, `--base=main`은 브랜치에서 커밋한 변경까지 포함합니다.
  - PR 전: `pnpm test:e2e`로 전체를 한 번 실행합니다. 변경 파일 추적은 정적 분석이라 전체 실행을 대신하지 않습니다.
  - 처음 실행하거나 Playwright 버전을 올린 뒤: `pnpm exec playwright install chromium`으로 전용 브라우저를 설치합니다.
  - 실패를 고칠 때: `pnpm test:e2e <spec 경로>`로 해당 파일만 다시 실행합니다.
- 실제 외부 네트워크 검증은 `tests/live/<domain>`에 두고 명시적 환경 플래그와 별도 명령으로만 실행합니다.

## Before Committing

1. `pnpm format:check`
2. `pnpm type-check`
3. `pnpm lint:check`
4. `pnpm test:architecture`, `pnpm test:contracts`, `pnpm test:integration`
5. 관련 `node --test ...`
6. UI·상호작용 변경: `pnpm test:e2e:changed`(전체 `pnpm test:e2e`는 커밋마다 돌리지 않습니다)
7. 배포 영향이 있는 변경: `pnpm build`

## Before Opening a PR

- UI·상호작용 변경이 있으면 전체 `pnpm test:e2e`를 한 번 실행합니다.

## Maintenance

- 라우트, 카탈로그, 카테고리, 네비게이션, 환경 변수를 바꾸면 이 문서와 `docs/architecture/project-map.md`가 어긋나지 않는지 확인하고 함께 고칩니다.
- 변경 이력은 `rules/changelog.md`에 기록합니다.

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
