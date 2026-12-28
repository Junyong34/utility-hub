import type { Metadata, Viewport } from 'next';
import { Home } from 'lucide-react';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';
import { NAV_ITEMS } from '@/components/layout/nav-config';
import { Button } from '@/shared/ui/button';

export const metadata: Metadata = {
  title: '페이지를 찾을 수 없습니다 | Zento',
  description: '요청하신 페이지가 존재하지 않거나 이동되었습니다.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffdf8',
};

export default function GlobalNotFound() {
  return (
    <html lang="ko">
      <body className="antialiased">
        <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-16 text-foreground">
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
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */}
              <a href="/">
                <Home aria-hidden="true" />
                홈으로 돌아가기
              </a>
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
                    <a
                      href={item.href}
                      className="text-sm font-medium text-primary-text hover:underline"
                    >
                      {item.name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </main>
      </body>
    </html>
  );
}
