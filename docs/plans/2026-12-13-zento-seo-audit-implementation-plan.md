# Zento SEO 감사 기반 최적화 구현 계획

기준 스펙: `docs/specs/2026-12-13-zento-seo-audit-and-optimization-spec.md`  
작성일: `2026-12-13`

## 작업 패키지 및 변경 범위

1. **기술 SEO 기반 정비**
   - `public/asset/manifest.json`: 앱 이름·설명·실존 `/asset/*.png` 아이콘 경로 및 픽셀 크기 정정.
   - `app/layout.tsx`: 아이콘 `192x192` 링크 실물 일치, `SITE_VERIFICATION_CONFIG.google` 조건부 출력.
   - `config/env/public.ts`, `config/site.ts`, `config/env/public.test.mjs`: 선택적 `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` 환경변수 지원.
   - `app/rss.xml/route.ts`: XML 문자 이스케이프(`escapeXml`) 및 RFC-822 규격 `<author>` 형식 적용.
2. **로또 서브페이지 색인 및 스키마 정비**
   - `app/tools/lotto/round/[round]/page.tsx`: `robots: { index: false, follow: true }`, 타이틀·설명 개선, `"데이터: 샘플"` → 실제 연도·`동행복권` 출처 표기.
   - `app/tools/lotto/stats/page.tsx`: 타이틀·설명 개선 및 실제 데이터 연도(`2002~2026`)·회차 수 동적 표기.
   - `modules/tools/catalog/domain/structured-data.ts`: `buildToolSubPageStructuredData`에서 서브페이지 전용 `WebApplication` URL·이름·설명 사용 및 부모 `FAQPage`/`HowTo` 중복 제거.
3. **섹션·블로그 카테고리·`/benefits`·`/faq`·JSON-LD 최적화**
   - `lib/seo/site-section-seo.ts`, `modules/tools/catalog/domain/metadata.ts`: 전 섹션 타이틀·설명·키워드 및 8개 블로그 카테고리 전용 메타데이터 생성기(`createBlogCategoryMetadataInput`) 구현.
   - `types/seo.ts`, `lib/seo/structured-data.ts`: `Organization`/`WebSite` `@id` 부여, `createItemListSchema` 이미지 경로 `resolveBlogPostOgImage` 연동.
   - `app/page.tsx`, `app/moving/page.tsx`, `app/blog/[category]/page.tsx`: 홈 `WebPage`, 이사 `HowTo`, 블로그 카테고리 `ItemList` JSON-LD 추가 및 블로그 중복 `<footer>` 제거.
   - `app/benefits/page.tsx`, `components/benefits/BenefitsHub.tsx`: `생활·육아·주거 혜택·지원금` 확장, 오탈자·종료된 `places` 문구 제거, 주거·세제 혜택 도구 바로가기 섹션 추가.
   - `app/faq/page.tsx`, `app/about/page.tsx`: 전체 17개 부동산·금융 도구 + `pomodoro` FAQ 및 빠른 이동 링크 보강.
4. **21개 도구 `domain/manifest.ts` SEO 전면 개선**
   - `name`/`shortName`은 UI 호환성을 위해 유지하고 `seoTitle`, `description`, `keywords`, `estimatedTime`, `relatedTools`, `faq` 보강.
5. **크롤링성·양방향 내부 링크·블로그 마크다운 정비**
   - `components/blog/BlogContent.tsx`, `app/blog/page.tsx`: `/blog/[category]` 크롤링 링크 추가 및 중복 `<footer>` 제거.
   - `modules/home/domain/home-content.ts`: 홈 대표 도구 그룹의 `.slice(0, 3)` 제한 해제로 청약·세금 그룹 노출.
   - `content/posts/ai-image-creator/sample-prompt.md`, `content/posts/investment/hbf-ai-memory-investment.md`: 중복 H1 및 편집 프롬프트 잔재 제거.
   - `content/posts/investment/*.md` ↔ `app/tools/*/page.tsx`: 신규 부동산 계산기와 핵심 투자 가이드 간 양방향 내부 링크 추가.
6. **계약·테스트·문서 동기화 및 전체 검증**
   - `tests/contracts/public-surface.test.mjs`, `tests/contracts/tool-catalog.test.mjs`, `lib/seo/site-section-seo.test.ts`, `tests/e2e/seo/indexing.spec.ts`, `docs/architecture/public-contract-matrix.md` 갱신.
   - `pnpm format:check`, `pnpm type-check`, `pnpm lint:check`, `pnpm test:architecture`, `pnpm test:contracts`, `pnpm test:integration`, 관련 `node --test`, `pnpm test:e2e`, `pnpm build` 순차 검증.
