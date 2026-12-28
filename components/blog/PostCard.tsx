'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import {
  BLOG_CARD_IMAGE_SIZES,
  advanceCardImageState,
  resolveBlogCardImage,
  type BlogThumbnailKind,
  type CardImageStage,
} from '@/lib/blog/thumbnail';
import {
  BLOG_CARD_VIEW_DWELL_MS,
  buildBlogPostKey,
  type BlogListType,
} from '@/lib/blog/analytics';

export interface BlogCardTrackingMeta {
  postKey: string;
  categorySlug: string;
  listType: BlogListType;
  page: number;
  position: number;
  thumbnailKind: BlogThumbnailKind;
}

export interface PostCardTrackingProps {
  listType: BlogListType;
  page: number;
  position: number;
  onCardView: (meta: BlogCardTrackingMeta) => void;
  onCardClick: (meta: BlogCardTrackingMeta) => void;
}

interface PostCardProps {
  slug: string;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  tags: string[];
  category: string;
  categorySlug: string;
  ogImage?: string;
  thumbnail?: string;
  isFirstCard?: boolean;
  useThumbnail?: boolean;
  tracking?: PostCardTrackingProps;
}

interface PostCardImageProps {
  primarySrc: string;
  fallbackSrc: string | null;
  isThumbnail: boolean;
  isFirstCard: boolean;
}

function PostCardImage({
  primarySrc,
  fallbackSrc,
  isThumbnail,
  isFirstCard,
}: PostCardImageProps) {
  const [stage, setStage] = useState<CardImageStage>('primary');

  if (stage === 'failed') {
    return null;
  }

  const activeSrc =
    stage === 'fallback' && fallbackSrc ? fallbackSrc : primarySrc;
  const renderAsCover = stage === 'primary' && isThumbnail;

  return (
    <Image
      src={activeSrc}
      alt=""
      fill
      className={
        renderAsCover
          ? 'object-cover object-center'
          : 'object-contain object-center p-2'
      }
      sizes={BLOG_CARD_IMAGE_SIZES}
      loading={isFirstCard ? 'eager' : undefined}
      fetchPriority={isFirstCard ? 'high' : undefined}
      onError={() => {
        setStage(prev => advanceCardImageState(prev, Boolean(fallbackSrc)));
      }}
    />
  );
}

/**
 * 블로그 포스트 카드 컴포넌트
 * 포스트 목록에서 개별 포스트를 표시합니다
 */
export function PostCard({
  slug,
  title,
  date,
  author,
  excerpt,
  tags,
  category,
  categorySlug,
  ogImage,
  thumbnail,
  isFirstCard = false,
  useThumbnail = true,
  tracking,
}: PostCardProps) {
  const formattedDate = new Date(date).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const resolved = resolveBlogCardImage(
    {
      slug,
      categorySlug,
      thumbnail,
      ogImage,
    },
    { useThumbnail }
  );

  const imageContainerRef = useRef<HTMLDivElement>(null);
  const trackingRef = useRef(tracking);

  useEffect(() => {
    trackingRef.current = tracking;
  }, [tracking]);

  const postKey = buildBlogPostKey(categorySlug, slug);
  const trackingListType = tracking?.listType;
  const trackingPage = tracking?.page;
  const trackingPosition = tracking?.position;
  const thumbnailKind = resolved.thumbnailKind;

  useEffect(() => {
    if (
      !trackingListType ||
      trackingPage === undefined ||
      trackingPosition === undefined
    ) {
      return;
    }

    const element = imageContainerRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      return;
    }

    let timerId: number | null = null;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const observer = new IntersectionObserver(
      entries => {
        const [entry] = entries;
        if (!entry) return;

        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (timerId !== null) return;
          timerId = window.setTimeout(() => {
            timerId = null;
            trackingRef.current?.onCardView({
              postKey,
              categorySlug,
              listType: trackingListType,
              page: trackingPage,
              position: trackingPosition,
              thumbnailKind,
            });
          }, BLOG_CARD_VIEW_DWELL_MS);
        } else {
          clearTimer();
        }
      },
      { threshold: [0, 0.5, 1] }
    );

    observer.observe(element);

    return () => {
      clearTimer();
      observer.disconnect();
    };
  }, [
    categorySlug,
    postKey,
    thumbnailKind,
    trackingListType,
    trackingPage,
    trackingPosition,
  ]);

  const handleClick = () => {
    if (!tracking) return;
    tracking.onCardClick({
      postKey,
      categorySlug,
      listType: tracking.listType,
      page: tracking.page,
      position: tracking.position,
      thumbnailKind,
    });
  };

  return (
    <Link
      href={`/blog/${categorySlug}/${slug}`}
      className="block group"
      onClick={handleClick}
    >
      <Card className="overflow-hidden h-full transition-all hover:shadow-lg hover:border-primary">
        {/* 목록 썸네일 / 기존 OG 이미지 */}
        <div
          ref={imageContainerRef}
          className="relative aspect-[16/10] overflow-hidden bg-muted m-4 rounded-lg"
          aria-hidden="true"
        >
          <PostCardImage
            key={`${resolved.primarySrc}|${resolved.fallbackSrc ?? ''}`}
            primarySrc={resolved.primarySrc}
            fallbackSrc={resolved.fallbackSrc}
            isThumbnail={resolved.isThumbnail}
            isFirstCard={isFirstCard}
          />
        </div>

        <div className="px-6 py-2">
          {/* 카테고리 배지 */}
          <div className="mb-2">
            <Badge variant="outline" className="text-xs">
              {category}
            </Badge>
          </div>

          {/* 제목 */}
          <h2 className="text-2xl font-bold mb-2 text-foreground group-hover:text-primary-text transition-colors">
            {title}
          </h2>

          {/* 메타 정보 */}
          <div className="flex items-center gap-3 text-sm text-muted-foreground mb-3">
            <time dateTime={date}>{formattedDate}</time>
            <span>•</span>
            <span>{author}</span>
          </div>

          {/* 요약 */}
          <p className="text-foreground mb-4 line-clamp-3">{excerpt}</p>

          {/* 태그 */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map(tag => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}
