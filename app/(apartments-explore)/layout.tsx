import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '../globals.css';
import { BottomNav } from '@/components/layout/bottom-nav';
import { Logo } from '@/components/layout/logo';
import { JsonLdMultiple } from '@/components/seo';
import { isExternalScriptsDisabled } from '@/config/runtime/server';
import {
  SITE_CONFIG,
  SITE_VERIFICATION_CONFIG,
  WEB_ANALYTICS_CONFIG,
} from '@/config/site';
import {
  createOrganizationSchema,
  createWebSiteSchema,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createApartmentsExploreMetadataInput } from '@/lib/seo/site-section-seo';
import { createGoogleTagScript } from '@/shared/client/google-tag';
import { Providers } from '../providers';

export const metadata: Metadata = {
  ...createMetadata(createApartmentsExploreMetadataInput(SITE_CONFIG.url)),
  robots: null,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffdf8',
};

/**
 * 아파트 탐색 전용 루트 레이아웃.
 * 모바일 하단 메뉴와 방문 통계(GA4)만 공유하고, AdSense 광고 스크립트와 기존 사이트 전역 플로팅 버튼은 주입하지 않는다.
 */
export default function ApartmentsExploreRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const structuredData = [createWebSiteSchema(), createOrganizationSchema()];

  return (
    <html lang="ko">
      <head>
        {/* Favicon */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/asset/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/asset/favicon-16x16.png"
        />

        {/* Apple Touch Icon */}
        <link
          rel="apple-touch-icon"
          sizes="152x152"
          href="/asset/apple-icon-152x152.png"
        />
        <link rel="apple-touch-icon" href="/asset/apple-icon.png" />

        {/* Android / PWA Icon */}
        <link
          rel="icon"
          type="image/png"
          sizes="48x48"
          href="/asset/android-icon-48x48.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="192x192"
          href="/asset/apple-icon.png"
        />

        {/* Web App Manifest */}
        <link rel="manifest" href="/asset/manifest.json" />

        {/* MS Tile */}
        <meta name="msapplication-TileColor" content="#ff6a00" />
        <meta
          name="msapplication-TileImage"
          content="/asset/ms-icon-70x70.png"
        />
        <meta name="msapplication-config" content="/asset/browserconfig.xml" />

        {/* Search Console & Naver Site Verification */}
        {SITE_VERIFICATION_CONFIG.google ? (
          <meta
            name="google-site-verification"
            content={SITE_VERIFICATION_CONFIG.google}
          />
        ) : null}
        <meta
          name="naver-site-verification"
          content={SITE_VERIFICATION_CONFIG.naver}
        />

        {/* 구조화 데이터 (JSON-LD) */}
        <JsonLdMultiple data={structuredData} />

        {/* Google Analytics: 운영 도메인에서 페이지 방문만 집계 */}
        {!isExternalScriptsDisabled() && (
          <Script id="google-analytics" strategy="afterInteractive">
            {createGoogleTagScript(WEB_ANALYTICS_CONFIG)}
          </Script>
        )}
      </head>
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
                  단지 탐색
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
                  매매 비용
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
          {/* 모바일은 하단 메뉴(4.75rem)와 간격만큼 비운다. 지도 화면도 같은 값을 뺀다. */}
          <main className="pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-0 lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden">
            {children}
          </main>
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
