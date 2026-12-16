'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { BlogBreadcrumb } from '@/components/seo';
import { BlogSwitcher } from '@/components/blog/BlogSwitcher';
import type { BlogPostOption } from '@/lib/blog/types';
import { pageContainerClassName } from '@/shared/ui/page-container';

interface BlogPostHeaderProps {
  categoryName: string;
  categorySlug: string;
  postTitle: string;
  currentSlug: string;
  posts: BlogPostOption[];
}

/**
 * 블로그 포스트 상단 헤더 컴포넌트
 * - Breadcrumb 네비게이션 (wide 시작선 정렬)
 * - 블로그 목록 이동 버튼 + 포스트 선택 SelectBox
 */
export function BlogPostHeader({
  categoryName,
  categorySlug,
  postTitle,
  currentSlug,
  posts,
}: BlogPostHeaderProps) {
  return (
    <header className="border-b border-hairline-soft bg-card/85 backdrop-blur-sm">
      <div className={pageContainerClassName('wide', 'space-y-3 py-4')}>
        <BlogBreadcrumb
          categoryName={categoryName}
          categorySlug={categorySlug}
          postTitle={postTitle}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/blog">
              <ArrowLeft aria-hidden="true" className="size-4" />
              블로그 목록
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <BlogSwitcher
              categorySlug={categorySlug}
              currentSlug={currentSlug}
              posts={posts}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
