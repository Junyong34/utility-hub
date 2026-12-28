'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useInfiniteQuery } from '@tanstack/react-query';
import { PostList } from './PostList';
import type { BlogCardTrackingMeta } from './PostCard';
import { CategoryFilter } from './CategoryFilter';
import { BlogHeroSection } from './BlogHeroSection';
import { BlogPaginationNav } from './BlogPaginationNav';
import type {
  BlogCategory,
  BlogPostSummary,
  PostsPageResponse,
} from '@/lib/blog/types';
import {
  BLOG_CLICK_SOURCE_STORAGE_KEY,
  buildBlogCardEventParams,
  buildBlogListViewParams,
  getBlogViewportGroup,
  serializeBlogClickSource,
  type BlogExperimentVariant,
  type BlogListType,
} from '@/lib/blog/analytics';
import { trackGaEvent } from '@/shared/client/analytics';
import { Breadcrumb } from '@/components/seo';
import { getBlogMainBreadcrumbItems } from '@/lib/blog/breadcrumb';
import { BLOG_POSTS_PER_PAGE, queryBlogPostsPage } from '@/lib/blog/pagination';
import { pageContainerClassName } from '@/shared/ui/page-container';

interface BlogContentProps {
  posts: BlogPostSummary[];
  categories?: BlogCategory[];
  fixedCategorySlug?: string | null;
  initialPage?: PostsPageResponse;
  /** Hero 섹션 표시 여부 (메인 블로그 페이지에서만 true) */
  showHero?: boolean;
}

interface ObserverState {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: (() => Promise<unknown>) | null;
}

const EMPTY_CATEGORIES: BlogCategory[] = [];

/**
 * 블로그 콘텐츠 컴포넌트
 * 카테고리 필터링, 검색, 무한스크롤을 지원합니다
 */
export function BlogContent({
  posts,
  categories = EMPTY_CATEGORIES,
  fixedCategorySlug,
  initialPage,
  showHero = false,
}: BlogContentProps) {
  // 사용자 탭 선택 상태(메인 블로그 페이지에서만 사용)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // 검색 입력 상태 (입력 중) vs 실제 적용된 검색어 구분
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // 스크롤 하단 감지를 위한 sentinel element ref
  const observerTarget = useRef<HTMLDivElement>(null);

  // Observer 콜백에서 최신 로딩 상태를 읽기 위한 ref
  const observerStateRef = useRef<ObserverState>({
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: null,
  });

  // 카테고리 페이지에서는 고정 slug를 우선 사용하고,
  // 일반 블로그 페이지에서는 사용자가 선택한 카테고리를 사용
  const isFixedCategoryMode = Boolean(fixedCategorySlug);
  const effectiveCategory = isFixedCategoryMode
    ? fixedCategorySlug
    : selectedCategory;

  // 카테고리명 조회를 O(1)로 처리하기 위한 인덱스
  const categoryNameBySlug = useMemo(
    () => new Map(categories.map(category => [category.slug, category.name])),
    [categories]
  );
  const selectedCategoryName = selectedCategory
    ? categoryNameBySlug.get(selectedCategory)
    : null;

  // 카테고리 + 검색어 필터링된 포스트 (initialData 계산용)
  const filteredPosts = useMemo(() => {
    let result = effectiveCategory
      ? posts.filter(post => post.categorySlug === effectiveCategory)
      : posts;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        post =>
          post.title.toLowerCase().includes(q) ||
          post.excerpt?.toLowerCase().includes(q) ||
          post.tags.some(tag => tag.toLowerCase().includes(q))
      );
    }
    return result;
  }, [effectiveCategory, posts, searchQuery]);

  const hasClientSideFilter = Boolean(
    (!isFixedCategoryMode && selectedCategory) || searchQuery.trim()
  );

  const activeInitialPage = useMemo(() => {
    if (!hasClientSideFilter && initialPage) {
      return initialPage;
    }

    return queryBlogPostsPage(filteredPosts, {
      page: 1,
      limit: BLOG_POSTS_PER_PAGE,
    });
  }, [filteredPosts, hasClientSideFilter, initialPage]);

  // 검색어 적용 시 카테고리 쿼리 키 포함
  const queryKey = [
    'posts',
    effectiveCategory,
    searchQuery,
    activeInitialPage.currentPage,
  ];

  // 무한스크롤을 위한 React Query
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
    isError,
  } = useInfiniteQuery<PostsPageResponse>({
    queryKey,
    queryFn: async ({ pageParam = 1 }) => {
      const currentPage = typeof pageParam === 'number' ? pageParam : 1;
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: BLOG_POSTS_PER_PAGE.toString(),
      });
      if (effectiveCategory) {
        params.set('category', effectiveCategory);
      }
      if (searchQuery.trim()) {
        params.set('search', searchQuery.trim());
      }
      const response = await fetch(`/api/posts?${params}`);
      if (!response.ok) throw new Error('Failed to fetch posts');
      return (await response.json()) as PostsPageResponse;
    },
    getNextPageParam: lastPage => {
      return lastPage.hasMore ? lastPage.currentPage + 1 : undefined;
    },
    initialPageParam: activeInitialPage.currentPage,
    initialData: {
      pages: [activeInitialPage],
      pageParams: [activeInitialPage.currentPage],
    },
  });

  useEffect(() => {
    observerStateRef.current = {
      hasNextPage,
      isFetchingNextPage,
      fetchNextPage,
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Intersection Observer로 무한스크롤 구현
  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        const [target] = entries;
        if (!target || !target.isIntersecting) return;

        const {
          hasNextPage: canLoadMore,
          isFetchingNextPage: isFetching,
          fetchNextPage: fetchNext,
        } = observerStateRef.current;

        if (!canLoadMore || isFetching || !fetchNext) return;
        fetchNext();
      },
      { threshold: 0.5 }
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const allLoadedItems = useMemo(
    () =>
      data?.pages.flatMap(page =>
        page.posts.map(post => ({ post, page: page.currentPage }))
      ) ?? [],
    [data?.pages]
  );
  const allLoadedPosts = useMemo(
    () => allLoadedItems.map(item => item.post),
    [allLoadedItems]
  );
  const totalPosts = data?.pages[0]?.total ?? activeInitialPage.total;
  const shouldShowPaginationNav =
    !hasClientSideFilter && activeInitialPage.totalPages > 1;

  const listType: BlogListType = searchQuery.trim()
    ? 'search'
    : effectiveCategory
      ? 'category'
      : 'all';
  const trackedCategorySlug = effectiveCategory ?? 'all';
  const trackedPage = activeInitialPage.currentPage;
  const experimentVariant: BlogExperimentVariant = activeInitialPage.posts.some(
    post => Boolean(post.thumbnail?.trim())
  )
    ? 'thumbnail_v1'
    : 'og_baseline';
  const visitKey = `${listType}|${trackedCategorySlug}|${trackedPage}`;

  const sentListViewsRef = useRef<Set<string>>(new Set());
  const viewedCardsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (sentListViewsRef.current.has(visitKey)) return;
    sentListViewsRef.current.add(visitKey);

    trackGaEvent(
      'blog_list_view',
      buildBlogListViewParams({
        listType,
        categorySlug: trackedCategorySlug,
        page: trackedPage,
        experimentVariant,
        viewportGroup: getBlogViewportGroup(window.innerWidth),
      })
    );
  }, [experimentVariant, listType, trackedCategorySlug, trackedPage, visitKey]);

  const handleCardView = useCallback(
    (meta: BlogCardTrackingMeta) => {
      const cardVisitKey = `${visitKey}::${meta.postKey}`;
      if (viewedCardsRef.current.has(cardVisitKey)) return;
      viewedCardsRef.current.add(cardVisitKey);

      trackGaEvent(
        'blog_card_view',
        buildBlogCardEventParams({
          postKey: meta.postKey,
          categorySlug: meta.categorySlug,
          listType: meta.listType,
          page: meta.page,
          position: meta.position,
          experimentVariant,
          thumbnailKind: meta.thumbnailKind,
          viewportGroup: getBlogViewportGroup(window.innerWidth),
        })
      );
    },
    [experimentVariant, visitKey]
  );

  const handleCardClick = useCallback(
    (meta: BlogCardTrackingMeta) => {
      // 1초 미만 빠른 클릭과 키보드 선택도 노출을 먼저 한 번 기록한다.
      handleCardView(meta);

      const viewportGroup = getBlogViewportGroup(window.innerWidth);
      trackGaEvent(
        'blog_card_click',
        buildBlogCardEventParams({
          postKey: meta.postKey,
          categorySlug: meta.categorySlug,
          listType: meta.listType,
          page: meta.page,
          position: meta.position,
          experimentVariant,
          thumbnailKind: meta.thumbnailKind,
          viewportGroup,
        })
      );

      try {
        window.sessionStorage.setItem(
          BLOG_CLICK_SOURCE_STORAGE_KEY,
          serializeBlogClickSource({
            postKey: meta.postKey,
            listType: meta.listType,
            page: meta.page,
            position: meta.position,
            experimentVariant,
            thumbnailKind: meta.thumbnailKind,
            viewportGroup,
            clickedAt: Date.now(),
          })
        );
      } catch {
        // sessionStorage 접근이 제한된 환경에서는 조용히 무시한다.
      }
    },
    [experimentVariant, handleCardView]
  );

  const listTracking = useMemo(
    () => ({
      listType,
      onCardView: handleCardView,
      onCardClick: handleCardClick,
    }),
    [handleCardClick, handleCardView, listType]
  );

  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);
    // 검색 시 카테고리 초기화
    setSelectedCategory(null);
  };

  const handleCategorySelect = (slug: string | null) => {
    setSelectedCategory(slug);
    // 카테고리 변경 시 검색어 초기화
    setSearchInput('');
    setSearchQuery('');
  };

  return (
    <div className={pageContainerClassName('wide')}>
      {/* Hero 섹션 (메인 블로그 페이지 전용) */}
      {showHero && (
        <>
          {/* Breadcrumb */}
          <nav className="pt-0 mb-0">
            <Breadcrumb items={getBlogMainBreadcrumbItems()} />
          </nav>

          <BlogHeroSection
            totalPosts={posts.length}
            categoryCount={categories.length}
            searchQuery={searchInput}
            onSearchChange={setSearchInput}
            onSearchSubmit={handleSearchSubmit}
          />
        </>
      )}

      <div className="pb-12">
        {/* 카테고리 필터 */}
        {!isFixedCategoryMode && categories.length > 0 ? (
          <div className="mb-8 space-y-3">
            <CategoryFilter
              categories={categories}
              selectedCategory={selectedCategory}
              onCategorySelect={handleCategorySelect}
            />
            <nav
              aria-label="블로그 카테고리 페이지"
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground"
            >
              <span className="font-medium text-foreground/80">
                카테고리별 페이지:
              </span>
              {categories.map(category => (
                <Link
                  key={category.slug}
                  href={`/blog/${category.slug}`}
                  className="underline-offset-4 hover:text-primary-text hover:underline"
                >
                  {category.name}
                </Link>
              ))}
            </nav>
          </div>
        ) : null}

        {/* 포스트 개수 */}
        <div className="mb-6">
          <p className="text-muted-foreground text-sm">
            {searchQuery.trim() ? (
              <>
                &ldquo;
                <span className="font-semibold text-foreground">
                  {searchQuery}
                </span>
                &rdquo; 검색 결과:{' '}
                <span className="font-semibold text-foreground">
                  {totalPosts}
                </span>
                개의 포스트
              </>
            ) : selectedCategory ? (
              <>
                <span className="font-semibold text-foreground">
                  {selectedCategoryName}
                </span>{' '}
                카테고리:{' '}
                <span className="font-semibold text-foreground">
                  {totalPosts}
                </span>
                개의 포스트
              </>
            ) : (
              <>
                총{' '}
                <span className="font-semibold text-foreground">
                  {totalPosts}
                </span>
                개의 포스트
              </>
            )}
          </p>
        </div>

        {/* 포스트 목록 */}
        {isPending ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">로딩 중...</p>
          </div>
        ) : isError ? (
          <div className="text-center py-12">
            <p className="text-red-500">포스트를 불러오는데 실패했습니다.</p>
          </div>
        ) : (
          <>
            <PostList
              posts={allLoadedPosts}
              items={allLoadedItems}
              tracking={listTracking}
            />

            {/* Intersection Observer 타겟 */}
            <div
              ref={observerTarget}
              className="h-20 flex items-center justify-center"
            >
              {isFetchingNextPage ? (
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground" />
              ) : null}
              {!hasNextPage && allLoadedPosts.length > 0 ? (
                <p className="text-muted-foreground text-sm">
                  모든 포스트를 불러왔습니다.
                </p>
              ) : null}
            </div>

            {shouldShowPaginationNav ? (
              <BlogPaginationNav
                currentPage={activeInitialPage.currentPage}
                totalPages={activeInitialPage.totalPages}
                categorySlug={isFixedCategoryMode ? fixedCategorySlug : null}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
