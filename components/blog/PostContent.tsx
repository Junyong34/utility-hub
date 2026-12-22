import Image from 'next/image';
import { Badge } from '@/shared/ui/badge';
import { Separator } from '@/shared/ui/separator';
import { processMarkdown } from '@/lib/blog/markdown-processor';

interface PostContentProps {
  title: string;
  date: string;
  updatedAt?: string;
  author: string;
  tags: string[];
  content: string;
  ogImage?: string;
}

/**
 * 블로그 포스트 상세 콘텐츠 컴포넌트
 * 개별 포스트의 전체 내용을 표시합니다
 * unified + rehype-pretty-code를 사용하여 마크다운을 렌더링합니다
 */
export async function PostContent({
  title,
  date,
  updatedAt,
  author,
  tags,
  content,
  ogImage,
}: PostContentProps) {
  // 날짜 포맷팅
  const formattedDate = new Date(date).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedUpdatedAt = updatedAt
    ? new Date(updatedAt).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  // 마크다운 처리
  const processedContent = await processMarkdown(content);

  // 본문에 대표 이미지가 이미 삽입되어 있으면 상단 중복 배너를 생략한다.
  const shouldRenderTopImage = Boolean(ogImage && !content.includes(ogImage));

  return (
    <article className="w-full max-w-full overflow-hidden">
      {/* OG 이미지 */}
      {shouldRenderTopImage && ogImage && (
        <div className="relative w-full aspect-[2/1] mb-10 overflow-hidden rounded-lg">
          <Image
            src={ogImage}
            alt={title}
            fill
            priority
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
          />
        </div>
      )}

      {/* 헤더 */}
      <header className="mb-10">
        <h1 className="text-3xl md:text-5xl font-bold mb-4 leading-tight break-words">
          {title}
        </h1>

        {/* 메타 정보 */}
        <div className="flex items-center gap-3 text-muted-foreground mb-6">
          <time dateTime={date} className="text-sm">
            발행 {formattedDate}
          </time>
          {formattedUpdatedAt && updatedAt !== date ? (
            <>
              <span>•</span>
              <time dateTime={updatedAt} className="text-sm">
                업데이트 {formattedUpdatedAt}
              </time>
            </>
          ) : null}
          <span>•</span>
          <span className="text-sm">{author}</span>
        </div>

        {/* 태그 */}
        {tags && tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {tags.map(tag => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <Separator className="mt-6" />
      </header>

      {/* 마크다운 콘텐츠 */}
      <div className="prose prose-lg max-w-none">{processedContent}</div>
    </article>
  );
}
