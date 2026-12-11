import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { ROBOT_RULES } from '@/lib/seo/robots';

/**
 * 동적 robots.txt 생성
 * Next.js App Router의 robots.ts 파일
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: ROBOT_RULES,
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
  };
}
