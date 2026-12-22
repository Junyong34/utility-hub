import type { Metadata } from 'next';
import { getAllPosts, getAllCategories } from '@/lib/blog/posts';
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
      </PaperPageShell>
    </>
  );
}
