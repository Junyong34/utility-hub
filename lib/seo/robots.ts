import type { RobotRule } from '@/types/seo';
import { SITE_CONFIG } from '../../config/site.ts';

const publicCrawlRule = {
  userAgent: '*',
  allow: ['/', '/_next/static/', '/_next/image', '/api/og/'],
  disallow: ['/api/', '/_next/', '/admin/', '/private/'],
} satisfies RobotRule;

export const ROBOT_RULES: RobotRule[] = [publicCrawlRule];

/**
 * robots.txt 텍스트 생성
 */
export function generateRobotsTxt(rules: RobotRule[]): string {
  let robotsTxt = '';

  rules.forEach((rule) => {
    const userAgents = Array.isArray(rule.userAgent)
      ? rule.userAgent
      : [rule.userAgent];

    userAgents.forEach((agent) => {
      robotsTxt += `User-agent: ${agent}\n`;

      // Allow 규칙
      if (rule.allow) {
        const allows = Array.isArray(rule.allow) ? rule.allow : [rule.allow];
        allows.forEach((path) => {
          robotsTxt += `Allow: ${path}\n`;
        });
      }

      // Disallow 규칙
      if (rule.disallow) {
        const disallows = Array.isArray(rule.disallow)
          ? rule.disallow
          : [rule.disallow];
        disallows.forEach((path) => {
          robotsTxt += `Disallow: ${path}\n`;
        });
      }

      // Crawl-delay
      if (rule.crawlDelay) {
        robotsTxt += `Crawl-delay: ${rule.crawlDelay}\n`;
      }

      robotsTxt += '\n';
    });
  });

  // 사이트맵 추가
  robotsTxt += `# Sitemaps\n`;
  robotsTxt += `Sitemap: ${SITE_CONFIG.url}/sitemap.xml\n`;

  return robotsTxt;
}

/**
 * 기본 robots.txt 생성
 */
export function getDefaultRobotsTxt(): string {
  return generateRobotsTxt(ROBOT_RULES);
}

/**
 * 특정 경로를 차단하는 robots.txt 규칙 추가
 */
export function addDisallowPath(path: string): RobotRule {
  return {
    userAgent: '*',
    disallow: path,
  };
}

/**
 * 개발/프로덕션 환경별 robots.txt 생성
 */
export function generateEnvironmentRobotsTxt(
  env: 'development' | 'production'
): string {
  if (env === 'development') {
    // 개발 환경에서는 모든 크롤링 차단
    return `User-agent: *
Disallow: /
`;
  }

  return getDefaultRobotsTxt();
}

/**
 * 크롤링 정책 검증
 */
export function validateCrawlPath(path: string): {
  allowed: boolean;
  reason?: string;
} {
  const blockedPrefix = publicCrawlRule.disallow
    .filter(prefix => path.startsWith(prefix))
    .sort((left, right) => right.length - left.length)[0];

  if (!blockedPrefix) {
    return { allowed: true };
  }

  const hasMatchingException = publicCrawlRule.allow.some(
    prefix => prefix.length >= blockedPrefix.length && path.startsWith(prefix)
  );

  return hasMatchingException
    ? { allowed: true }
    : {
        allowed: false,
        reason: `Path matches disallowed pattern: ${blockedPrefix}`,
      };
}
