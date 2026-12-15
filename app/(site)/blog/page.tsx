import type { Metadata } from 'next';
import { getAllPosts, getAllCategories } from '@/lib/blog/posts';
import { buildBlogPostPath } from '@/lib/blog/url';
import { SITE_CONFIG, generateMetadata as createMetadata } from '@/lib/seo';
import { createPageStructuredData, createItemListSchema } from '@/lib/seo';
import { JsonLdMultiple } from '@/components/seo';
import { BlogContent } from '@/components/blog/BlogContent';
import { getBlogStructuredDataBreadcrumbs } from '@/lib/blog/breadcrumb';
import { createBlogIndexMetadataInput } from '@/lib/seo/site-section-seo';
import {
  resolveBlogListPage,
  type BlogListSearchParams,
} from '@/lib/blog/list-page.server';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

interface PageProps {
  searchParams: Promise<BlogListSearchParams>;
}

/**
 * 블로그 메인 페이지 메타데이터
 * - 키워드, OG, Twitter Card 최적화
 */
export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { initialPage } = resolveBlogListPage({
    posts: getAllPosts(),
    searchParams: await searchParams,
  });

  return createMetadata(
    createBlogIndexMetadataInput(SITE_CONFIG.url, {
      page: initialPage.currentPage,
      totalPages: initialPage.totalPages,
    })
  );
}

/**
 * 블로그 목록 페이지
 * page 쿼리 기준으로 서버에서 현재 포스트 묶음을 렌더링합니다.
 */
export default async function BlogPage({ searchParams }: PageProps) {
  const posts = getAllPosts();
  const categories = getAllCategories();
  const { initialPage, canonicalPath } = resolveBlogListPage({
    posts,
    searchParams: await searchParams,
  });
  const { webPage, breadcrumb } = createPageStructuredData({
    name: '블로그',
    path: canonicalPath,
    description: '비용과 선택을 빠르게 정리하는 실전 가이드 모음입니다.',
    breadcrumbs: getBlogStructuredDataBreadcrumbs(),
  });

  // ItemList Schema: 현재 페이지에 실제 렌더링되는 목록 기준
  const itemList = createItemListSchema(initialPage.posts);

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb, itemList]} />
      <PaperPageShell className="pt-10 md:pt-24 xl:pt-32">
        {/* 메인 콘텐츠 (Hero 포함) */}
        <BlogContent
          posts={posts}
          categories={categories}
          initialPage={initialPage}
          showHero
        />

        {/* 봇을 위한 모든 포스트 링크 (숨김 처리) */}
        <noscript>
          <div className={pageContainerClassName('wide', 'space-y-8 py-12')}>
            <nav aria-label="블로그 카테고리 목록">
              <h2 className="text-xl font-bold mb-4">카테고리</h2>
              <ul className="flex flex-wrap gap-3">
                {categories.map(category => (
                  <li key={category.slug}>
                    <a
                      href={`/blog/${category.slug}`}
                      className="text-primary hover:underline"
                    >
                      {category.name} ({category.count})
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <h2 className="text-2xl font-bold mb-6">모든 블로그 포스트</h2>
              <ul className="space-y-2">
                {posts.map(post => (
                  <li key={post.slug}>
                    <a
                      href={buildBlogPostPath({
                        categorySlug: post.categorySlug,
                        slug: post.slug,
                      })}
                      className="text-primary hover:underline"
                    >
                      {post.title}
                    </a>
                    <span className="text-muted-foreground ml-2">
                      - {new Date(post.date).toLocaleDateString('ko-KR')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </noscript>
      </PaperPageShell>
    </>
  );
}
