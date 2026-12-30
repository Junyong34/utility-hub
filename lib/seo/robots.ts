import type { RobotRule } from '@/types/seo';

const publicCrawlRule = {
  userAgent: '*',
  allow: ['/', '/_next/static/', '/_next/image', '/api/og/'],
  disallow: ['/api/', '/_next/', '/admin/', '/private/'],
} satisfies RobotRule;

export const ROBOT_RULES: RobotRule[] = [publicCrawlRule];
