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
  currentSlug: string;
  posts: BlogPostOption[];
}

/**
 * 블로그 포스트 상단 헤더 컴포넌트
 * - Breadcrumb 네비게이션
 * - 뒤로가기 버튼
 * - 블로그 포스트 선택 SelectBox
 */
export function BlogPostHeader({
  categoryName,
  categorySlug,
  currentSlug,
  posts,
}: BlogPostHeaderProps) {
  return (
    <header className="border-b border-hairline-soft bg-card/85 backdrop-blur-sm">
      <div className={pageContainerClassName('wide', 'py-4')}>
        {/* 뒤로가기 버튼과 Breadcrumb */}
        <div className="flex items-center gap-3 mb-4">
          <Link href="/blog" aria-label="블로그 목록으로">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <BlogBreadcrumb
            categoryName={categoryName}
            categorySlug={categorySlug}
          />
        </div>

        {/* 블로그 포스트 선택 SelectBox */}
        <BlogSwitcher
          categorySlug={categorySlug}
          currentSlug={currentSlug}
          posts={posts}
        />
      </div>
    </header>
  );
}
