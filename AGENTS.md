# AGENTS.md

## 프로젝트와 작업 기준

[Zento](https://www.zento.kr)는 집을 사고 이사하는 데 필요한 현금과 월 상환액, 잔금·입주 비용을 계산하는 한국어 서비스다. 서비스 설명은 `config/site.ts`, 메뉴 순서(매매 비용 → 아파트 찾기 → 입주·이사 → 전체 도구 → 블로그)는 `components/layout/nav-config.ts`가 기준이다. [전환 계획](docs/plans/2026-12-10-zento-housing-cost-transition-plan.md)과 [문서 지도](docs/README.md)를 참고한다.

- 한국어로 답하고 근거와 신뢰도를 밝힌다. 모르면 "This information exceeds my knowledge.", 불확실하면 "This may not be accurate."라고 표시한다. 결론은 짧게 쓴다.
- Node.js는 `package.json`의 `engines`를 따른다. 로컬 권장 버전은 `.nvmrc`에 있다. `pnpm install --frozen-lockfile`로 설치하고 `pnpm dev`로 실행한다. 빌드와 실행은 `pnpm build`, `pnpm start`다.
- 구현 전에 설치된 `node_modules/next/dist/docs/`에서 해당 기능의 규칙을 읽는다. 라우트는 [프로젝트 지도](docs/architecture/project-map.md), 의존 방향은 [모듈 경계](docs/architecture/module-boundaries.md), 공개 동작은 [공개 계약](docs/architecture/public-contract-matrix.md)과 `tests/contracts`에서 확인한다.

## 화면과 코드 위치

- `app/(site)`는 일반 화면의 루트다. `layout.tsx`가 메타데이터·네비게이션·GA·AdSense·Providers·NuqsAdapter를 연결하고 `app/providers.tsx`가 React Query 기본값을 정한다. 홈은 `modules/home`을 중심으로 `modules/purchase-journey`(여섯 단계 히어로), `modules/apartments`(지연 지도·온디맨드 실거래), `modules/tools/loan-calculator`(공시 금리·지연 차트), `modules/tools/moving-truck-calculator`(실제 규격 5종·지연 Worker·3D) 공개 컴포넌트를 조합한다. 매매·이사 허브는 `app/(site)/home-buying`과 `app/(site)/moving`에서 조합한다.
- 아파트 지도와 매수 자금 리포트는 각각 `app/(apartments-explore)`와 `app/(purchase-report)`의 독립 레이아웃을 쓴다. 주 메뉴에는 지도만 등록하고 모바일 하단 메뉴를 함께 쓴다. 단지 상세에서는 계산 막대와 겹치지 않게 메뉴를 숨긴다. [제품 스펙](docs/specs/2026-12-15-apartment-search-and-report-spec.md)과 [실행 계획](docs/plans/2026-12-15-apartment-search-and-report-plan.md)을 확인한다. 지도는 `modules/apartments`, 리포트는 `modules/purchase-report`, 소재지 판정은 `modules/housing-region`이 맡는다.
- `/home-buying/guide`는 `modules/purchase-journey`가 맡는 아파트 매수 과정이다. 시범 공개 중이라 `noindex, nofollow`를 유지하고 사이트맵에서 제외한다. 비용 구분은 주택 구입 비용 계산기의 단계 기준을 따른다. [매수 과정 계획](docs/plans/2026-12-31-apartment-buying-journey-plan.md)을 확인한다.
- `/mortgage-rates`는 `modules/mortgage-rates`에서 공시·시장 금리를 읽는다. 주 메뉴에는 없고 대출 계산기, 매매 비용, 전체 도구에서 연결한다. 현재 `noindex, nofollow`이며 사이트맵에서 제외한다. [금리 수집 계획](docs/plans/2026-12-10-mortgage-rate-data-pipeline.md)을 참조한다.
- `/tools/home-check`와 `/tools/move-in-planner` 및 하위 화면은 `modules/tools/move-in-planner`가 맡는다. 정식 공개 전에는 `noindex, nofollow`를 유지하고 카탈로그와 사이트맵에 넣지 않는다. `/tools/og-image-studio`는 내부 제작용이다.
- `/tools/claw-machine-game`은 `app/(claw-game)`의 독립 레이아웃을 쓴다. 2026-12-31에 카탈로그에 정식 등록해 검색과 사이트맵에 공개했다. 생활 도구에서 로또 다음에 베타 표시로 나온다. 공략 글 초안은 `published: false`를 유지한다. [게임](docs/plans/2026-12-29-claw-machine-game-plan.md), [가게](docs/plans/2026-12-30-zento-claw-shop-plan.md), [퀘스트와 저장](docs/plans/2027-01-01-claw-machine-quest-plan.md), [검색 공개 조건](docs/plans/2026-12-29-claw-machine-game-seo-plan.md)을 확인한다.
- `/about`과 `/faq`는 일반 화면이다. `/benefits`는 푸터에서만 연결한다. `content/benefits`, `components/benefits`, `lib/benefits`와 기존 육아·혜택 글은 보존한다. 명시적인 요청 없이 삭제하거나 새 기능에서 의존하지 않는다.
- 장소 검색과 공개 장소 API는 종료했다. `content/places/parking-redirects.ts`와 `next.config.ts`의 주차 글 리디렉션은 유지한다. `types/place-source.ts`는 블로그와 혜택이 사용한다. 계약은 `tests/contracts/places-shutdown.test.mjs`에 있다. 새 주제는 홈·메뉴·소개·FAQ·메타데이터에서 서비스 방향과 맞는지 확인한다.

## 구현 규칙

- Next.js App Router와 React, TypeScript를 쓴다. `app`은 Next.js 진입점이다. 새 기능은 `modules/<domain>`에 두고 외부에서는 필요한 `public.ts`, `ui.ts`, `client.ts`, `server.ts`만 import한다. `domain`에서 React·Next.js·Node.js·브라우저 API·환경 변수를 읽지 않는다.
- `client`와 `server`는 서로 import하지 않는다. `ui`는 클라이언트 상태를 관리하지 않는다. `shared`와 `config`는 `app`이나 `modules`를 import하지 않는다. 새 모듈은 기존 `components`, `lib`, `hooks`, `types`에 의존하지 않는다. 이관 시 [이관 원장](docs/architecture/migration-ledger.md)에 소비자와 호환 경로 제거 근거를 기록하고 회귀 테스트로 동작을 보호한다.
- 화면은 [DESIGN.md](DESIGN.md), Tailwind CSS, shadcn/ui와 `shared/ui`를 우선한다. 차트는 Recharts, 날짜는 date-fns, 아이콘은 lucide-react, 애니메이션은 framer-motion을 쓴다. 기존 패턴을 재사용한다. 토큰을 바꾸면 `DESIGN.md`도 고치고 `pnpm design:lint`를 실행한다.
- 환경 변수는 `config/env`와 `config/runtime`에서 검증한다. 런타임에서 `process.env`를 직접 읽지 않는다. [.env.example](.env.example)과 [설정 안내](config/README.md)를 기준으로 삼고 비밀값과 `data/private`를 공개하지 않는다.

### 도구와 계산기

- [새 도구 가이드](docs/implementation/create-tools-page.md)를 따른다. `modules/tools/<tool-id>/domain/manifest.ts`가 이름·설명·FAQ·HowTo·OG 입력값을 소유한다. `public.ts`로 공개하고 `modules/tools/catalog/domain/catalog.ts`에서 등록·순서·그룹을 관리한다. 일반 도구는 `app/(site)/tools/<tool-id>/page.tsx`에서 조합한다.
- URL 상태는 nuqs를 우선 검토한다. 금액·소득·부채 등 개인 입력을 평상시 주소나 분석 이벤트에 남기지 않는다. [입력 공유 스펙](docs/specs/tools/calculator-input-sharing/README.md)에 따라 `modules/calculator-session`의 탭별 `sessionStorage`에 보관한다. 수동 입력을 보호하고 지원 도구에서 명시적으로 공유할 때만 공유 URL을 만든다. 계산기 전체 초기화로 플래너 저장값을 지우지 않는다.
- 이삿짐 톤수 계산기는 [화면 스펙](docs/specs/tools/moving-truck-calculator-screen.md)과 [규격 근거](docs/specs/tools/moving-truck-data-sources.md)를 확인한다. `packing.worker.ts`는 `new Worker(new URL(...))`로 실행한다.

### 블로그와 검색 노출

- [블로그 구조](docs/implementation/blog-page-structure.md)와 [콘텐츠 관리 가이드](docs/breadcrumb-and-content-maintenance-guide.md)를 따른다. 원문은 `content/posts/<category>`, 이미지는 `public/images/blog/<slug-or-topic>`, 로더는 `lib/blog/posts.ts`다. 카테고리 변경 시 `lib/blog/categories.ts`의 `BLOG_CATEGORY_NAMES`와 `PUBLISHED_BLOG_CATEGORY_SLUGS`, 목록·필터·내부 링크·사이트맵을 함께 확인한다.
- [SEO 감사 스펙](docs/specs/2026-12-13-zento-seo-audit-and-optimization-spec.md)을 참고한다. 공통 SEO는 `lib/seo`, 도구 SEO는 카탈로그가 맡는다. OG는 `lib/seo/og.ts`, `lib/seo/og-renderer.tsx`, `app/api/og/{custom,blog,tools}`를 확인한다. `app/robots.ts`, `app/(meta)/sitemap.ts`, `app/rss.xml/route.ts`는 별도 진입점이다.

### 데이터와 운영

- [공공데이터 API](docs/architecture/public-data-api.md)는 `modules/public-data`가 맡는다. 단지·좌표는 `pnpm collect-apartments -- --districts=<시군구코드>`로 `data/apartments/districts`에 수집한다. 실거래·관리비·주변시설은 사용자가 펼칠 때 조회한다. `app/api/apartments/{search,detail,section,district-sales}`는 POST 요청을 받는다.
- 금리는 `pnpm collect-rates`로 `data/mortgage-rates`에 수집한다. 로또는 `pnpm update-lotto`가 `lib/lotto/lotto_draws.json`과 `data/lotto/first-prizes.json`의 누락 회차를 채운다. 실행 일정은 `.github/workflows`가 기준이다. 수집 명령은 실제 데이터를 갱신하므로 일반 검증과 구분한다.
- `/api/analytics/visitors`는 `lib/analytics/ga4.ts`의 정상 캐시와 장애 시 이전 캐시를 함께 쓴다. `GA4_PROPERTY_ID`, `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY` 검증을 유지한다.

## 깃 흐름과 배포

`main`에 커밋이 들어갈 때마다 운영 배포가 한 번 돈다. 배포 횟수를 줄이기 위해 작업은 `develop`에 모으고, 배포할 때만 `main`에 넣는다.

1. **작업 시작**: `git fetch origin` 후 최신 `origin/develop`에서 작업 브랜치를 만든다. `main`에서 시작하지 않는다.
2. **작업 PR**: 대상(base)은 항상 `develop`이다. GitHub 기본값이 `main`이므로 PR을 만들 때 base를 직접 지정한다. 스쿼시로 머지한다. `develop`과 `main`에 직접 푸시하지 않는다.
3. **배포**: 사용자가 배포를 요청할 때만 `develop` → `main` PR을 하나 만든다. 본문에 포함된 작업 PR을 적고, 전체 검증과 `pnpm build`를 통과한 뒤 **Create a merge commit**으로 머지한다. 스쿼시나 리베이스로 머지하면 두 브랜치의 이력이 갈라져 다음 배포에서 충돌한다.
4. **main 변경 되돌려 받기**: 금리·로또 자동 수집은 `main`에 직접 커밋한다. 배포 PR을 만들기 전과 긴급 수정 뒤에는 `main` → `develop` PR을 만들어 merge commit으로 머지한다.
5. **긴급 수정**: 운영 장애처럼 다음 배포를 기다릴 수 없을 때만, 사용자 확인을 받고 `origin/main`에서 브랜치를 만들어 `main`에 PR을 올린다.

`develop`은 계속 쓰는 브랜치이므로 배포 PR을 머지한 뒤 삭제하지 않는다.

## 검증과 유지보수

1. 커밋 전 `pnpm format:check`, `pnpm type-check`, `pnpm lint:check`를 실행한다.
2. `pnpm test:architecture`, `pnpm test:contracts`, `pnpm test:integration`과 관련 소스 옆의 `node --experimental-strip-types --test <파일>`을 실행한다. GA4 캐시 테스트는 `node --experimental-test-module-mocks --experimental-strip-types --test lib/analytics/ga4.test.mjs`로 실행한다. 외부 네트워크 검증은 `tests/live`에서 명시적 플래그와 별도 명령으로만 실행한다.
3. UI·상호작용 변경은 `pnpm test:e2e:changed`로 확인한다. `--dry-run`은 선택 결과만, `--base=origin/develop`은 브랜치 변경까지 포함한다. 처음 실행하거나 Playwright 버전을 올린 뒤에는 `pnpm exec playwright install chromium`으로 브라우저를 설치한다.
4. 배포에 영향이 있으면 `pnpm build`를 실행한다. UI 변경 PR 전에는 `pnpm test:e2e`로 전체를 검증한다. 특정 파일 재검증은 `pnpm test:e2e <spec 경로>`를 쓴다. 기본 포트가 사용 중이면 `E2E_PORT`를 지정한다.
5. 라우트·카탈로그·카테고리·메뉴·환경 변수 변경 시 이 파일과 프로젝트 지도를 함께 확인한다. 계획은 `docs/plans`에 두고 문서 링크는 `docs/README.md`, 변경 이력은 `rules/changelog.md`에 반영한다. `CLAUDE.md`는 이 파일을 불러온다.
6. 삭제 전 import와 재노출, 동적 로딩·Worker·파일 경로 문자열, Next.js 파일 규칙, 스크립트·CI·테스트·향후 계획을 확인한다. 공개 URL과 기존 콘텐츠, 보존 근거가 있는 문서는 유지한다.

# Testing Rules

Rules for any agent (Claude Code, Codex, Cursor) writing or modifying tests in this repo.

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
