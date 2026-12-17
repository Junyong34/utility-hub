import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export interface CatalogSiteContext {
  name: string;
  url: string;
  ogImage: string;
  locale: string;
  author: string;
  assetVersion?: string;
}

interface CatalogMetadataInput {
  title: string;
  description: string;
  canonical: string;
  keywords?: string[];
  ogImage?: string;
}

export interface CatalogMetadata {
  title: {
    default: string;
    template: string;
  };
  description: string;
  keywords?: string;
  creator: string;
  publisher: string;
  alternates: {
    canonical: string;
  };
  openGraph: {
    title: string;
    description: string;
    url: string;
    siteName: string;
    locale: string;
    type: 'website';
    images: Array<{
      url: string;
      width: number;
      height: number;
      alt: string;
    }>;
  };
  twitter: {
    card: 'summary_large_image';
    title: string;
    description: string;
    images: string[];
  };
  robots: {
    index: true;
    follow: true;
    googleBot: {
      index: true;
      follow: true;
      'max-video-preview': -1;
      'max-image-preview': 'large';
      'max-snippet': -1;
    };
  };
  verification: Record<string, never>;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

function buildMetadata(
  site: CatalogSiteContext,
  input: CatalogMetadataInput
): CatalogMetadata {
  const ogImage = input.ogImage ?? site.ogImage;
  const versionedOgImage =
    !ogImage.startsWith('http') &&
    ogImage.startsWith('/og-images/') &&
    !ogImage.includes('?') &&
    site.assetVersion
      ? `${ogImage}?v=${site.assetVersion}`
      : ogImage;
  const fullOgImageUrl = versionedOgImage.startsWith('http')
    ? versionedOgImage
    : `${site.url}${versionedOgImage}`;

  return {
    title: {
      default: input.title,
      template: `%s | ${site.name}`,
    },
    description: input.description,
    keywords: input.keywords?.join(', '),
    creator: site.author,
    publisher: site.author,
    alternates: {
      canonical: input.canonical,
    },
    openGraph: {
      title: input.title,
      description: input.description,
      url: input.canonical,
      siteName: site.name,
      locale: site.locale,
      type: 'website',
      images: [
        {
          url: fullOgImageUrl,
          width: 1200,
          height: 630,
          alt: input.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description: input.description,
      images: [fullOgImageUrl],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    verification: {},
  };
}

export function buildToolMetadata(
  site: CatalogSiteContext,
  tool: ToolManifest
): CatalogMetadata {
  return buildMetadata(site, {
    title: tool.seoTitle ?? tool.name,
    description: tool.description,
    canonical: `${normalizeBaseUrl(site.url)}/tools/${tool.id}`,
    keywords: tool.keywords,
    ogImage: tool.ogImage ?? `/api/og/tools/${encodeURIComponent(tool.id)}`,
  });
}

export function buildToolsMainMetadata(
  site: CatalogSiteContext
): CatalogMetadata {
  const baseUrl = normalizeBaseUrl(site.url);

  return buildMetadata(site, {
    title:
      '부동산·주거비 계산기 및 생활 도구 모음 – 취득세·대출·전월세·청약·세금',
    description:
      '평수 환산, 주택 구입 비용, 취득세, 중개보수(복비), 주담대·DSR 한도, 전월세 전환, 월세 세액공제, 전세보증보험, 청약가점, 증여·상속세까지 무료 계산 도구를 모았습니다.',
    canonical: `${baseUrl}/tools`,
    keywords: [
      '부동산 계산기 모음',
      '주택 구입 비용 계산기',
      '취득세 계산기',
      '중개보수 계산기',
      '주담대 한도 계산기',
      'DSR 계산기',
      '대출 이자 계산기',
      '전월세 전환 계산기',
      '청약가점 계산기',
      '증여세 계산기',
      '평수 계산기',
    ],
    ogImage: '/og-images/tools-og-image.webp',
  });
}
