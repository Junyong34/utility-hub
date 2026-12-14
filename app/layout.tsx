import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import localFont from 'next/font/local';
import Link from 'next/link';
import './globals.css';
import {
  SITE_CONFIG,
  SITE_VERIFICATION_CONFIG,
  WEB_ANALYTICS_CONFIG,
} from '@/config/site';
import {
  isDevelopmentRuntime,
  isExternalScriptsDisabled,
} from '@/config/runtime/server';
import { generateMetadata as createMetadata } from '@/lib/seo';
import { createWebSiteSchema, createOrganizationSchema } from '@/lib/seo';
import { AdSenseScript, JsonLdMultiple } from '@/components/seo';
import { DesktopNav } from '@/components/layout/desktop-nav';
import { BottomNav } from '@/components/layout/bottom-nav';
import { SiteFooter } from '@/components/layout/site-footer';
import { FloatingShareButton } from '@/shared/client/floating-share-button';
import { SENSITIVE_QUERY_PARAM_KEYS } from '@/shared/client/analytics';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Providers } from './providers';
import { NAV_ITEMS } from '@/components/layout/nav-config';

const notoSansKr = localFont({
  src: [
    {
      path: '../public/fonts/og/noto-sans-kr-korean-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/fonts/og/noto-sans-kr-korean-700-normal.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-noto-sans-kr',
  display: 'swap',
});

const pretendard = localFont({
  src: '../public/fonts/variable/woff2/PretendardVariable.woff2',
  variable: '--font-pretendard',
  weight: '45 920',
  display: 'swap',
});

const isDevelopment = isDevelopmentRuntime();
const disableExternalScripts = isExternalScriptsDisabled();

/**
 * 글로벌 메타데이터 설정
 */
export const metadata: Metadata = {
  ...createMetadata({
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
  }),
  robots: null,
};

/**
 * Viewport 설정 (Core Web Vitals 최적화)
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fffdf8',
};

/**
 * Root Layout
 * - Local Korean font to avoid runtime network fetches
 * - display: swap for faster initial render
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // 구조화 데이터 생성
  const structuredData = [createWebSiteSchema(), createOrganizationSchema()];

  return (
    <html
      lang="ko"
      className={`${pretendard.variable} ${notoSansKr.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Preconnect only for non-font external resources */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />
        <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />

        {isDevelopment && !disableExternalScripts && (
          <Script
            src="//unpkg.com/@react-grab/mcp/dist/client.global.js"
            strategy="lazyOnload"
          />
        )}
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
        <meta name="msapplication-TileColor" content="#ffffff" />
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

        {/* Google Analytics - Optimized with next/script */}
        {!disableExternalScripts && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${WEB_ANALYTICS_CONFIG.googleTagId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            (function () {
              var cleanLocation = window.location.href;
              try {
                var url = new URL(window.location.href);
                var sensitiveKeys = ${JSON.stringify(SENSITIVE_QUERY_PARAM_KEYS)};
                for (var i = 0; i < sensitiveKeys.length; i += 1) {
                  url.searchParams.delete(sensitiveKeys[i]);
                }
                cleanLocation = url.toString();
              } catch (e) {}
              gtag('config', '${WEB_ANALYTICS_CONFIG.googleTagId}', {
                page_location: cleanLocation,
              });
            })();
          `}
            </Script>
          </>
        )}
      </head>
      <body className="antialiased">
        <Providers>
          <NuqsAdapter>
            {!disableExternalScripts && <AdSenseScript />}
            <DesktopNav />
            <main className="pb-24 md:pb-0">{children}</main>
            <SiteFooter />
            <BottomNav />
            <FloatingShareButton />
            {/*
              크롤러용 상시 노출 네비게이션 앵커
              시각적 내비게이션이 뷰포트별로 일부 링크를 숨기더라도
              크롤러가 주요 링크를 zero-dimensions로 인식하는 문제를 방지.
              sr-only는 display:none 대신 1px 크기로 렌더링되어 크롤러가 정상 인식함.
            */}
            <nav aria-label="사이트 내비게이션 링크" className="sr-only">
              {NAV_ITEMS.map(item => (
                <Link key={item.href} href={item.href}>
                  {item.name}
                </Link>
              ))}
            </nav>
          </NuqsAdapter>
        </Providers>
      </body>
    </html>
  );
}
