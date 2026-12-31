import Link from 'next/link';
import { Home } from 'lucide-react';
import { NAV_ITEMS } from '@/components/layout/nav-config';
import { NavItemLink } from '@/components/layout/nav-item-link';
import { Button } from '@/shared/ui/button';

/**
 * 404 Not Found 페이지
 * 루트에 있어야 없는 주소와 각 경로의 `notFound()`에 모두 쓰인다.
 * 라우트 그룹 안에 두면 Next.js 기본 영어 화면이 대신 나온다.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 pt-20 pb-16 md:pt-28">
      <div className="w-full max-w-md text-center">
        <p className="text-7xl font-bold text-hairline" aria-hidden="true">
          404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">
          페이지를 찾을 수 없습니다
        </h1>
        <p className="mt-2 text-muted-foreground">
          요청하신 페이지가 존재하지 않거나 이동되었습니다.
        </p>

        <Button asChild className="mt-8">
          <Link href="/">
            <Home aria-hidden="true" />
            홈으로 돌아가기
          </Link>
        </Button>

        <nav
          aria-label="주요 메뉴"
          className="mt-10 border-t border-hairline-soft pt-6"
        >
          <p className="mb-3 text-sm text-muted-foreground">
            다음 메뉴에서 찾아보세요
          </p>
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            {NAV_ITEMS.map(item => (
              <li key={item.href}>
                <NavItemLink
                  item={item}
                  className="text-sm font-medium text-primary-text hover:underline"
                >
                  {item.name}
                </NavItemLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
