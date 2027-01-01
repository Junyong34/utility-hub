import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '../globals.css';
import { isExternalScriptsDisabled } from '@/config/runtime/server';
import { SITE_CONFIG, WEB_ANALYTICS_CONFIG } from '@/config/site';
import { createGoogleTagScript } from '@/shared/client/google-tag';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  icons: {
    icon: '/favicon.ico',
    apple: '/asset/apple-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffc95f',
};

/** 게임 전용 루트 레이아웃. 방문 통계(GA4)만 넣고 광고(AdSense)는 넣지 않는다. */
export default function ClawGameRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-dvh bg-[#ffc95f] text-[#211712] antialiased">
        {children}
        {!isExternalScriptsDisabled() && (
          <Script id="google-analytics" strategy="afterInteractive">
            {createGoogleTagScript(WEB_ANALYTICS_CONFIG)}
          </Script>
        )}
      </body>
    </html>
  );
}
