import type { NextConfig } from 'next';
import { BundleAnalyzerPlugin } from 'webpack-bundle-analyzer';
import { isBundleAnalysisEnabled } from './config/runtime/server.ts';
import { PLACE_PARKING_REDIRECTS } from './content/places/parking-redirects.ts';

const nextConfig: NextConfig = {
  turbopack: {},
  experimental: {
    // Optimize package imports for better tree shaking
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
    globalNotFound: true,
  },
  serverExternalPackages: ['@takumi-rs/core'],

  // 시군구별 단지 파일은 실행 시점에 이름이 정해져 자동 추적되지 않는다.
  outputFileTracingIncludes: {
    '/home-buying/apartments': ['./data/apartments/**/*.json'],
    '/api/apartments/*': ['./data/apartments/**/*.json'],
  },

  // Allow cross-origin requests from local development devices
  allowedDevOrigins: ['10.200.193.62', 'localhost', '127.0.0.1'],

  // 이미지 최적화 설정
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
  },

  // 압축 활성화
  compress: true,

  // 리다이렉트 규칙
  // 장소 검색 종료: 매핑된 장소 상세만 같은 장소의 주차 글로 영구 이동(308).
  // 나머지 /places/** 와 /api/places 는 라우트가 없어 404로 응답한다.
  async redirects() {
    return PLACE_PARKING_REDIRECTS.map(({ source, destination }) => ({
      source,
      destination,
      permanent: true,
    }));
  },

  // 헤더 설정 (보안 및 성능)
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        // 정적 자산 캐싱
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  // Trailing slash 정책 (일관성 유지)
  trailingSlash: false,

  // 파워풀한 빌드 분석 (프로덕션 빌드 시 번들 크기 분석)
  // ANALYZE=true pnpm build -- --webpack 로 실행 시 활성화
  webpack: (config, { isServer }) => {
    if (isBundleAnalysisEnabled()) {
      config.plugins.push(
        new BundleAnalyzerPlugin({
          analyzerMode: 'static',
          reportFilename: isServer
            ? '../analyze/server.html'
            : './analyze/client.html',
        })
      );
    }

    return config;
  },
};

export default nextConfig;
