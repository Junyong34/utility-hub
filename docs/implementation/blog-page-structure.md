# 블로그 페이지 구조

원문은 `content/posts/<category>/<slug>.md`에 있다. `lib/blog/posts.ts`는 파일을 재귀 탐색하고 gray-matter로 frontmatter를 읽는다. 개발 중에는 변경을 바로 읽고 배포 환경에서는 전체 목록을 캐시한다. `published: false`는 목록과 상세, 정적 경로, API, 사이트맵, RSS에서 제외한다.

## 요청별 흐름

| URL                       | 진입점                                       | 처리                                                                                                |
| ------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `/blog`                   | `app/(site)/blog/page.tsx`                   | 전체 글과 카테고리를 읽어 현재 페이지를 서버에서 렌더링한다.                                        |
| `/blog/[category]`        | `app/(site)/blog/[category]/page.tsx`        | `getAllCategories()`에서 경로를 만들고 `getPostsByCategory()`로 글을 거른다. 없는 카테고리는 404다. |
| `/blog/[category]/[slug]` | `app/(site)/blog/[category]/[slug]/page.tsx` | `getAllPostSlugs()`로 경로를 만들고 `getPostBySlug(slug, category)`로 확인한다. 없는 글은 404다.    |
| `/api/posts`              | `app/api/posts/route.ts`                     | `category`와 `search`로 필터링한 뒤 `queryBlogPostsPage()`로 `page`와 `limit`을 적용한다.           |
| `/rss.xml`                | `app/rss.xml/route.ts`                       | 발행된 글로 피드를 생성한다.                                                                        |

## 목록과 경로

- `lib/blog/categories.ts`의 `BLOG_CATEGORY_NAMES`는 표시 이름, `PUBLISHED_BLOG_CATEGORY_SLUGS`는 공개 목록 주소의 기준이다. 실제 발행 폴더와 일치해야 한다. `category`와 `categorySlug`는 frontmatter를 우선하고 값이 없으면 경로로 보완한다.
- `lib/blog/list-page.server.ts`가 페이지 번호를 검증한다. 기본 20개씩 표시하고 중복·비정규·범위 밖 번호는 404로 처리한다. `?page=1`은 `proxy.ts`와 `lib/blog/redirect-first-page.ts`에서 대표 주소로 영구 이동한다. 다른 쿼리 값은 보존한다. API의 페이지 보정과 구분한다.
- `components/blog/BlogContent.tsx`, `CategoryFilter.tsx`, `PostList.tsx`, `PostCard.tsx`, `BlogPaginationNav.tsx`가 목록을 구성한다. 목록과 카테고리 JSON-LD의 `ItemList`가 화면의 글과 일치하는지 확인한다.
- 홈은 `app/(site)/page.tsx`에서 글을 읽고 `modules/home/public.ts`의 `selectHomeGuides`와 `selectHomeStageOptions`로 노출할 글을 고른다. `homeFeatured`는 기존 글과 API 응답에 남아 있는 선택 필드다.

## 본문과 검색 노출

1. `components/blog/BlogPostHeader.tsx`는 경로와 같은 카테고리의 글 전환 메뉴를 표시한다. 본문 아래 이전·다음 글은 `getAdjacentPosts`가 전체 목록에서 선택한다.
2. `PostContent.tsx`와 `lib/blog/markdown-processor.tsx`가 본문을 처리한다. 목차와 제목 앵커, 표, 코드, 이미지, `<street-view>` 같은 사용자 정의 요소를 함께 확인한다.
3. `lib/blog/markdown.ts`의 `extractFaqItems()`가 본문에서 FAQ를 찾는다. 상세 페이지는 `Article`과 `BreadcrumbList`를 제공하며 FAQ가 있을 때만 `FAQPage`를 추가한다.
4. `lib/seo/og-policy.ts`는 글의 `ogImage`를 우선하고 없으면 동적 OG 경로를 사용한다. 목록 카드의 `thumbnail`은 별도 필드다. `lib/seo/sitemap.ts`는 카테고리·페이지·글 주소를 수집한다.

발행 절차는 [콘텐츠 관리](../breadcrumb-and-content-maintenance-guide.md), 응답 계약은 [공개 계약](../architecture/public-contract-matrix.md)을 참고한다. `lib/blog/*.test.mjs`, `lib/blog/url.test.ts`, `tests/integration/blog`, `tests/e2e/blog`와 `tests/e2e/seo`에서 변경 영향을 검증한다.
