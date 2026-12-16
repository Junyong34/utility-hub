import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '../globals.css';
import { Logo } from '@/components/layout/logo';
import { Providers } from '../providers';

export const metadata: Metadata = {
  title: {
    default: '아파트 단지 탐색 · 매수 자금 확인 | Zento',
    template: '%s | Zento',
  },
  description:
    '관심 아파트를 찾고 전용면적과 매수 희망 가격 기준으로 부대비용과 대출 조건을 미리 확인합니다.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffdf8',
};

/**
 * 아파트 탐색 전용 루트 레이아웃.
 * AdSense 광고 스크립트와 기존 사이트 전역 플로팅 버튼을 주입하지 않는다.
 */
export default function ApartmentsExploreRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-canvas text-foreground antialiased">
        <Providers>
          <header className="sticky top-0 z-40 border-b border-hairline-soft bg-canvas/95 backdrop-blur">
            <div className="flex h-14 w-full items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */}
                <a href="/" aria-label="Zento 홈" className="flex">
                  <Logo className="text-lg" />
                </a>
                <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold text-foreground">
                  단지 탐색 · 시범
                </span>
              </div>
              <nav
                aria-label="탐색 보조 이동"
                className="flex items-center gap-4 text-xs font-medium text-muted-foreground sm:text-sm"
              >
                <a
                  href="/home-buying"
                  className="transition-colors hover:text-foreground"
                >
                  매매 준비
                </a>
                <a
                  href="/tools"
                  className="transition-colors hover:text-foreground"
                >
                  계산기 모음
                </a>
              </nav>
            </div>
          </header>
          <main className="lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
