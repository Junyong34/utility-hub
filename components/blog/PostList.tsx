import { PostCard, type BlogCardTrackingMeta } from './PostCard';
import type { BlogPostSummary } from '@/lib/blog/types';
import type { BlogListType } from '@/lib/blog/analytics';

interface PostListItem {
  post: BlogPostSummary;
  page: number;
}

interface PostListTrackingProps {
  listType: BlogListType;
  onCardView: (meta: BlogCardTrackingMeta) => void;
  onCardClick: (meta: BlogCardTrackingMeta) => void;
}

interface PostListProps {
  posts: BlogPostSummary[];
  items?: PostListItem[];
  useThumbnail?: boolean;
  tracking?: PostListTrackingProps;
}

/**
 * 블로그 포스트 목록 컴포넌트
 * 여러 포스트를 그리드 레이아웃으로 표시합니다
 */
export function PostList({
  posts,
  items,
  useThumbnail = true,
  tracking,
}: PostListProps) {
  const entries = items ?? posts.map(post => ({ post, page: 1 }));

  if (entries.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground text-lg">
          아직 작성된 포스트가 없습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {entries.map(({ post, page }, index) => (
        <PostCard
          key={post.slug}
          {...post}
          isFirstCard={index === 0}
          useThumbnail={useThumbnail}
          tracking={
            tracking
              ? {
                  listType: tracking.listType,
                  page,
                  position: index + 1,
                  onCardView: tracking.onCardView,
                  onCardClick: tracking.onCardClick,
                }
              : undefined
          }
        />
      ))}
    </div>
  );
}
