# 블로그와 도구의 브레드크럼·콘텐츠 관리

## 글을 추가할 때

원문은 `content/posts/<categorySlug>/<slug>.md`에 둔다. 파일명과 폴더가 공개 경로 `/blog/<categorySlug>/<slug>`에 쓰인다. [블로그 구조](./implementation/blog-page-structure.md)에서 라우트와 로더를 확인한다.

### Frontmatter와 썸네일

발행할 글은 다음 필드를 확인한다.

- `title` (문자열)
- `date` (`YYYY-MM-DD` 권장)
- `author`
- `excerpt`
- `tags` (배열)
- `category`
- `categorySlug`
- `ogImage` (옵션 — 공유·상세·JSON-LD용)
- `thumbnail` (신규 글 권장 — 목록 카드 전용 16:10 썸네일 경로, 공유 `ogImage`와 분리)

예시:

```yaml
thumbnail: '/images/blog/my-new-post/thumbnail-v1.webp'
```

- 목록 썸네일 파일 위치: `public/images/blog/<slug>/thumbnail-v1.webp` (1200×750px WebP, 150KB 이하, 이미지 내 문자·숫자·로고 없음). 교체 시 `thumbnail-v2.webp`처럼 버전을 올린다.
- 이관 전 글은 `thumbnail`이 없어도 기존 `resolveBlogPostOgImage()` 경로로 폴백된다.
- 등록 후 검증: `pnpm test:integration` (`tests/integration/blog/thumbnails.test.mjs`, `tests/integration/blog/thumbnail-pipeline.test.mjs`)으로 경로 형식·실재 여부·해상도·용량·중복 및 장면 설계표(`scripts/blog/thumbnail-scenes.json`) 1:1 커버리지를 확인한다.
- 배치 생성·변환: `pnpm generate-blog-thumbnails -- --status`로 현황을 보고, `GEMINI_API_KEY`가 있으면 `--batch=<group>` 또는 `--all`로 일괄 생성·변환·frontmatter 반영한다. 수동 생성 이미지는 `--import-dir=<dir>`로 변환한다.

> `lib/blog/posts.ts`에서 `category`/`categorySlug`는 frontmatter 우선, 없으면 경로 기반 추출로 보완됨.
> **운영 안정성 측면에서 누락보다 명시를 권장**.

### 카테고리와 글 경로

- 새 카테고리는 `lib/blog/categories.ts`의 `BLOG_CATEGORY_NAMES`와 `PUBLISHED_BLOG_CATEGORY_SLUGS`에 반영한다. 카테고리 목록과 필터, `proxy.ts`의 첫 페이지 리디렉션, 사이트맵과 내부 링크를 확인한다.
- 목록·카테고리의 경로는 `lib/blog/breadcrumb.ts`에서 만든다. 상세 화면은 `BlogPostHeader`가 `BlogBreadcrumb`에 카테고리와 글 제목을 전달한다. `lib/seo/structured-data.ts`의 `createBlogPostStructuredData`가 만드는 순서도 홈 → 블로그 → 카테고리 → 글 제목이다.
- 기존 주차 글의 slug를 바꿀 때는 `content/places/parking-redirects.ts`와 `placeIds`를 대조한다. 종료된 장소 URL에서 새 주소로 한 번만 이동해야 한다.

## 도구를 추가할 때

[도구 등록 가이드](./implementation/create-tools-page.md)에 따라 manifest와 카탈로그를 등록한다. `modules/tools/catalog/public.ts`의 `getToolBreadcrumbItems`는 화면 경로를 만들고 `getToolStructuredDataBreadcrumbs`는 구조화 데이터에 넣을 경로를 만든다. 하위 페이지는 도구명 뒤에 하위 제목을 붙인다.

## 발행 전 확인

1. `shared/ui/breadcrumb.tsx`에 홈이 중복되지 않고 마지막 항목이 현재 페이지를 나타내는지 본다.
2. 브라우저에서 보이는 경로, canonical, JSON-LD의 제목과 URL을 대조한다. 글의 목록 썸네일과 공유 OG, 사이트맵과 RSS 등재 여부도 확인한다.
3. `pnpm test:contracts`, `pnpm test:integration`, `pnpm test:e2e:changed`를 실행한다. 글을 숨기면 `published: false`가 상세·목록·API·피드에 모두 적용되는지 확인한다.
