import type {
  OrganizationSchema,
  WebSiteSchema,
  WebPageSchema,
  ArticleSchema,
  BreadcrumbListSchema,
  BreadcrumbItem,
  FAQPageSchema,
  FAQItem,
  HowToSchema,
  HowToStep,
  ItemListSchema,
  ItemListElement,
} from '@/types/seo';
import type { BreadcrumbLink } from '@/types/navigation';
import { buildBlogPostUrl } from '../blog/url.ts';
import { SITE_CONFIG } from './metadata.ts';
import { resolveBlogPostOgImage } from './og-policy.ts';

/**
 * Organization 구조화 데이터 생성
 */
export function createOrganizationSchema(): OrganizationSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_CONFIG.url}/#organization`,
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    logo: `${SITE_CONFIG.url}/asset/logo.png`,
    description: SITE_CONFIG.description,
    sameAs: Object.values(SITE_CONFIG.social as Record<string, string>).filter(
      Boolean
    ),
  };
}

/**
 * WebSite 구조화 데이터 생성
 */
export function createWebSiteSchema(): WebSiteSchema {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_CONFIG.url}/#website`,
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    description: SITE_CONFIG.description,
    publisher: createOrganizationSchema(),
  };
}

/**
 * WebPage 구조화 데이터 생성
 */
export function createWebPageSchema(page: {
  name: string;
  path: string;
  description?: string;
}): WebPageSchema {
  const url = `${SITE_CONFIG.url}${page.path}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.name,
    url,
    description: page.description,
    inLanguage: 'ko-KR',
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${SITE_CONFIG.url}/#website`,
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
  };
}

const ORGANIZATIONAL_AUTHOR_NAMES = new Set([
  'Zento 편집실',
  'Zento',
  '관리자',
  '투자분석',
]);

function resolveArticleAuthor(
  author: string,
  authorUrl?: string
): ArticleSchema['author'] {
  const trimmed = author.trim();
  const isOrganization =
    ORGANIZATIONAL_AUTHOR_NAMES.has(trimmed) ||
    /편집실|편집팀|운영팀|리서치|연구소/.test(trimmed);

  if (isOrganization) {
    return {
      '@type': 'Organization',
      name: trimmed,
      url: authorUrl || `${SITE_CONFIG.url}/about`,
    };
  }

  return {
    '@type': 'Person',
    name: trimmed,
    ...(authorUrl ? { url: authorUrl } : {}),
  };
}

/**
 * Article/BlogPosting 구조화 데이터 생성
 */
export function createArticleSchema(article: {
  title: string;
  description: string;
  url: string;
  image?: string | string[];
  datePublished: string;
  dateModified?: string;
  author: string;
  authorUrl?: string;
  keywords?: string[];
}): ArticleSchema {
  const {
    title,
    description,
    url,
    image,
    datePublished,
    dateModified,
    author,
    authorUrl,
    keywords,
  } = article;

  // 이미지 URL 처리
  const processImage = (img: string | string[] | undefined) => {
    if (!img) return undefined;
    if (Array.isArray(img)) {
      return img.map(i =>
        i.startsWith('http') ? i : `${SITE_CONFIG.url}${i}`
      );
    }
    return img.startsWith('http') ? img : `${SITE_CONFIG.url}${img}`;
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    image: processImage(image),
    datePublished: new Date(datePublished).toISOString(),
    dateModified: dateModified
      ? new Date(dateModified).toISOString()
      : new Date(datePublished).toISOString(),
    author: resolveArticleAuthor(author, authorUrl),
    publisher: createOrganizationSchema(),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    keywords: keywords,
  };
}

/**
 * BreadcrumbList 구조화 데이터 생성
 */
export function createBreadcrumbSchema(
  breadcrumbs: BreadcrumbLink[]
): BreadcrumbListSchema {
  const itemListElement: BreadcrumbItem[] = breadcrumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: crumb.url ? `${SITE_CONFIG.url}${crumb.url}` : undefined,
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement,
  };
}

/**
 * FAQ 페이지 구조화 데이터 생성
 */
export function createFAQSchema(
  faqs: Array<{ question: string; answer: string }>
): FAQPageSchema {
  const mainEntity: FAQItem[] = faqs.map(faq => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity,
  };
}

/**
 * 일반 페이지용 통합 구조화 데이터 생성
 * (WebPage + Breadcrumb)
 */
export function createPageStructuredData(page: {
  name: string;
  path: string;
  description?: string;
  breadcrumbs: BreadcrumbLink[];
}) {
  return {
    webPage: createWebPageSchema({
      name: page.name,
      path: page.path,
      description: page.description,
    }),
    breadcrumb: createBreadcrumbSchema(page.breadcrumbs),
  };
}

/**
 * HowTo 구조화 데이터 생성
 */
export function createHowToSchema(howTo: {
  name: string;
  description: string;
  image?: string;
  totalTime?: string;
  steps: Array<{
    name: string;
    text: string;
    image?: string;
    url?: string;
  }>;
  tools?: string[];
  supplies?: string[];
}): HowToSchema {
  const steps: HowToStep[] = howTo.steps.map(step => ({
    '@type': 'HowToStep',
    name: step.name,
    text: step.text,
    image: step.image,
    url: step.url,
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: howTo.name,
    description: howTo.description,
    image: howTo.image,
    totalTime: howTo.totalTime,
    step: steps,
    tool: howTo.tools,
    supply: howTo.supplies,
  };
}

/**
 * 블로그 포스트용 통합 구조화 데이터 생성
 */
export function createBlogPostStructuredData(post: {
  title: string;
  excerpt: string;
  slug: string;
  categorySlug: string;
  category: string;
  date: string;
  author: string;
  tags: string[];
  updatedAt?: string;
  image?: string;
}) {
  const url = `${SITE_CONFIG.url}/blog/${post.categorySlug}/${post.slug}`;

  return {
    article: createArticleSchema({
      title: post.title,
      description: post.excerpt,
      url,
      image: post.image || SITE_CONFIG.ogImage,
      datePublished: post.date,
      dateModified: post.updatedAt || post.date,
      author: post.author,
      keywords: post.tags,
    }),
    breadcrumb: createBreadcrumbSchema([
      { name: '홈', url: '/' },
      { name: '블로그', url: '/blog' },
      { name: post.category, url: `/blog/${post.categorySlug}` },
      { name: post.title },
    ]),
  };
}

/**
 * 카테고리/태그 페이지용 구조화 데이터
 */
export function createCategoryStructuredData(category: {
  name: string;
  url: string;
  description?: string;
}) {
  return {
    breadcrumb: createBreadcrumbSchema([
      { name: '홈', url: '/' },
      { name: '블로그', url: '/blog' },
      { name: category.name },
    ]),
  };
}

/**
 * ItemList 구조화 데이터 생성 (블로그 목록용)
 * Google에게 무한스크롤 목록의 구조를 알려줍니다
 */
export function createItemListSchema(
  posts: Array<{
    slug: string;
    categorySlug: string;
    title: string;
    ogImage?: string;
  }>
): ItemListSchema {
  const itemListElement: ItemListElement[] = posts.map((post, index) => {
    const resolvedImage = resolveBlogPostOgImage({
      slug: post.slug,
      categorySlug: post.categorySlug,
      ogImage: post.ogImage,
    });
    const imageUrl = resolvedImage.startsWith('http')
      ? resolvedImage
      : `${SITE_CONFIG.url}${resolvedImage}`;

    return {
      '@type': 'ListItem',
      position: index + 1,
      url: buildBlogPostUrl(SITE_CONFIG.url, {
        categorySlug: post.categorySlug,
        slug: post.slug,
      }),
      name: post.title,
      image: imageUrl,
    };
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement,
    numberOfItems: posts.length,
  };
}

/**
 * 구조화 데이터를 JSON-LD 스크립트로 변환
 */
export function toJsonLd<T extends Record<string, unknown>>(data: T): string {
  return JSON.stringify(data, null, 2);
}
