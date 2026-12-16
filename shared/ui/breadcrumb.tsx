import Link from 'next/link';
import type { BreadcrumbLink } from '../contracts/navigation.ts';

interface BreadcrumbProps {
  items: BreadcrumbLink[];
  className?: string;
}

/**
 * 빵부스러기 네비게이션 컴포넌트
 * SEO에 유용하며 사용자 경험 개선
 */
export function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground ${className}`}
    >
      {/* 홈 링크 */}
      <Link
        href="/"
        className="shrink-0 transition-colors hover:text-foreground"
      >
        홈
      </Link>

      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <div key={index} className="flex min-w-0 items-center gap-1.5">
            <span aria-hidden="true" className="shrink-0">
              /
            </span>

            {item.url && !isLast ? (
              <Link
                href={item.url}
                className="transition-colors hover:text-foreground wrap-anywhere"
              >
                {item.name}
              </Link>
            ) : (
              <span
                className={
                  isLast
                    ? 'font-medium text-foreground wrap-anywhere'
                    : 'wrap-anywhere'
                }
                aria-current={isLast ? 'page' : undefined}
              >
                {item.name}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}

/**
 * 블로그 포스트용 Breadcrumb
 * lib/blog/breadcrumb.ts의 헬퍼 함수를 사용하여 일관성 유지
 */
export function BlogBreadcrumb({
  categoryName,
  categorySlug,
  postTitle,
}: {
  categoryName: string;
  categorySlug: string;
  postTitle?: string;
}) {
  const items: BreadcrumbLink[] = [
    { name: '블로그', url: '/blog' },
    { name: categoryName, url: `/blog/${categorySlug}` },
  ];

  if (postTitle) {
    items.push({ name: postTitle });
  }

  return <Breadcrumb items={items} />;
}

/**
 * 카테고리/태그용 Breadcrumb
 */
export function CategoryBreadcrumb({
  categoryName,
  categoryUrl,
}: {
  categoryName: string;
  categoryUrl?: string;
}) {
  return (
    <Breadcrumb
      items={[
        { name: '블로그', url: '/blog' },
        { name: categoryName, url: categoryUrl },
      ]}
    />
  );
}
