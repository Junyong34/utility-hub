import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '../globals.css';
import { Logo } from '@/components/layout/logo';
import { JsonLdMultiple } from '@/components/seo';
import { SITE_CONFIG, SITE_VERIFICATION_CONFIG } from '@/config/site';
import {
  createOrganizationSchema,
  createWebSiteSchema,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createPurchaseReportMetadataInput } from '@/lib/seo/site-section-seo';

export const metadata: Metadata = {
  ...createMetadata(createPurchaseReportMetadataInput(SITE_CONFIG.url)),
  robots: null,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffdf8',
};

/**
 * 개인 재무 입력·리포트·인쇄 전용 루트 레이아웃.
 * 광고(AdSense), 분석(GA4), 지도 SDK, 외부 preconnect를 전혀 포함하지 않는다.
 */
export default function PurchaseReportRootLayout({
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
      </head>
      <body className="min-h-screen bg-canvas text-foreground antialiased">
        <header className="border-b border-hairline-soft bg-canvas print:hidden">
          <div className="mx-auto flex h-14 max-w-[72rem] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */}
              <a href="/" aria-label="Zento 홈" className="flex">
                <Logo className="text-lg" />
              </a>
              <span className="rounded-full bg-cream-soft border border-hairline-soft px-2.5 py-0.5 text-xs font-semibold text-foreground">
                브라우저 내부 계산 · 외부 전송 없음
              </span>
            </div>
            <nav
              aria-label="리포트 이동"
              className="flex items-center gap-4 text-xs font-medium text-muted-foreground sm:text-sm"
            >
              <a
                href="/home-buying/apartments"
                className="transition-colors hover:text-foreground"
              >
                단지 탐색
              </a>
              <a
                href="/home-buying"
                className="transition-colors hover:text-foreground"
              >
                매매 준비
              </a>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
