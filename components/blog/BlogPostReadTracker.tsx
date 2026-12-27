'use client';

import { useEffect } from 'react';
import {
  BLOG_CLICK_SOURCE_STORAGE_KEY,
  BLOG_READ_VISIBLE_MS,
  buildBlogPostReadParams,
  hasReachedReadDepth,
  parseAndMatchBlogClickSource,
} from '@/lib/blog/analytics';
import { trackGaEvent } from '@/shared/client/analytics';

interface BlogPostReadTrackerProps {
  postKey: string;
  categorySlug: string;
  articleSelector?: string;
}

/**
 * 목록 카드 클릭에서 이어진 상세 읽기(가시 체류 15초 + 본문 25% 도달)를 1회 기록한다.
 */
export function BlogPostReadTracker({
  postKey,
  categorySlug,
  articleSelector = 'article',
}: BlogPostReadTrackerProps) {
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem(BLOG_CLICK_SOURCE_STORAGE_KEY);
    } catch {
      return;
    }

    const clickSource = parseAndMatchBlogClickSource(raw, postKey, Date.now());
    if (!clickSource) {
      return;
    }

    try {
      window.sessionStorage.removeItem(BLOG_CLICK_SOURCE_STORAGE_KEY);
    } catch {
      // 제거 실패해도 이번 마운트 내에서는 sent 플래그로 중복 전송을 막는다.
    }

    let visibleElapsedMs = 0;
    let visibleStartedAt: number | null = null;
    let dwellTimerId: number | null = null;
    let dwellReached = false;
    let depthReached = false;
    let sent = false;

    const clearDwellTimer = () => {
      if (dwellTimerId !== null) {
        window.clearTimeout(dwellTimerId);
        dwellTimerId = null;
      }
    };

    const cleanup = () => {
      clearDwellTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('scroll', checkDepth);
      window.removeEventListener('resize', checkDepth);
    };

    const tryEmit = () => {
      if (sent || !dwellReached || !depthReached) return;
      sent = true;
      trackGaEvent(
        'blog_post_read',
        buildBlogPostReadParams({
          postKey,
          categorySlug,
          listType: clickSource.listType,
          page: clickSource.page,
          position: clickSource.position,
          experimentVariant: clickSource.experimentVariant,
          thumbnailKind: clickSource.thumbnailKind,
          viewportGroup: clickSource.viewportGroup,
        })
      );
      cleanup();
    };

    const pauseDwell = () => {
      if (visibleStartedAt !== null) {
        visibleElapsedMs += Math.max(0, Date.now() - visibleStartedAt);
        visibleStartedAt = null;
      }
      clearDwellTimer();
      if (visibleElapsedMs >= BLOG_READ_VISIBLE_MS) {
        dwellReached = true;
        tryEmit();
      }
    };

    const startOrResumeDwell = () => {
      if (sent || dwellReached) return;
      if (document.visibilityState !== 'visible') return;
      if (visibleStartedAt !== null) return;

      const remainingMs = Math.max(0, BLOG_READ_VISIBLE_MS - visibleElapsedMs);
      if (remainingMs === 0) {
        dwellReached = true;
        tryEmit();
        return;
      }

      visibleStartedAt = Date.now();
      dwellTimerId = window.setTimeout(() => {
        dwellTimerId = null;
        visibleElapsedMs = BLOG_READ_VISIBLE_MS;
        visibleStartedAt = null;
        dwellReached = true;
        tryEmit();
      }, remainingMs);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startOrResumeDwell();
      } else {
        pauseDwell();
      }
    };

    const checkDepth = () => {
      if (sent || depthReached) return;
      const article = document.querySelector(articleSelector);
      if (!article) return;

      const rect = article.getBoundingClientRect();
      if (
        hasReachedReadDepth({
          articleTop: rect.top,
          articleHeight: rect.height,
          viewportHeight: window.innerHeight,
        })
      ) {
        depthReached = true;
        window.removeEventListener('scroll', checkDepth);
        window.removeEventListener('resize', checkDepth);
        tryEmit();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('scroll', checkDepth, { passive: true });
    window.addEventListener('resize', checkDepth, { passive: true });

    startOrResumeDwell();
    checkDepth();

    return cleanup;
  }, [articleSelector, categorySlug, postKey]);

  return null;
}
