import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { ALL_BENEFITS } from '../../content/benefits/index.ts';
import { ALL_PLACES, PLACES_BY_REGION } from '../../content/places/index.ts';
import {
  buildLocalDraftHref,
  LOCAL_DRAFT_STORAGE_KEY,
} from '../../components/finance/input/localDraft.ts';
import {
  LOAN_QUERY_PARSERS,
  PREPAYMENT_QUERY_PARSERS,
  TAB_QUERY_PARSER,
} from '../../modules/tools/loan-calculator/public.ts';
import {
  DEPOSIT_QUERY_PARSERS,
  INSTALLMENT_QUERY_PARSERS,
} from '../../modules/tools/savings-calculator/public.ts';
import * as homeBuyingParsers from '../../modules/tools/home-buying-funds-calculator/client/hooks/parsers.ts';
import { createDsrQueryParsers } from '../../modules/tools/dsr-calculator/client/parsers.ts';
import { getDsrPolicyVersions } from '../../modules/tools/dsr-calculator/public.ts';
import { queryBlogPostsPage } from '../../lib/blog/pagination.ts';
import { getAllPosts, getCategoryName } from '../../lib/blog/posts.ts';
import { buildBlogPostUrl } from '../../lib/blog/url.ts';
import { FINANCE_PAGE_METADATA } from '../../lib/finance/metadata.ts';
import { buildFinanceHref } from '../../lib/finance/url-state.ts';
import {
  LOTTO_RECOMMEND_DEFAULTS,
  LOTTO_RECOMMEND_QUERY_KEYS,
} from '../../lib/lotto/types/recommendation.ts';
import {
  buildCustomOgImagePath,
  buildToolOgImagePath,
} from '../../lib/seo/og.ts';
import {
  collectSitemapEntries,
  collectStaticPageEntries,
} from '../../lib/seo/sitemap.ts';
import { getAllToolConfigs } from '../../lib/tools/tool-config.ts';
import {
  POMODORO_STORAGE_KEY,
  POMODORO_STORAGE_VERSION,
} from '../../lib/tools/pomodoro/storage.ts';

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const APP_ROOT = path.join(REPOSITORY_ROOT, 'app');

const EXPECTED_PUBLIC_APP_ROUTES = [
  '/',
  '/about',
  '/api/analytics/visitors',
  '/api/apartments/detail',
  '/api/apartments/district-sales',
  '/api/apartments/search',
  '/api/apartments/section',
  '/api/og/blog/[category]/[slug]',
  '/api/og/custom',
  '/api/og/tools/[toolId]',
  '/api/posts',
  '/benefits',
  '/blog',
  '/blog/[category]',
  '/blog/[category]/[slug]',
  '/faq',
  '/favicon.ico',
  '/finance',
  '/finance/assets',
  '/finance/debts',
  '/finance/expenses',
  '/finance/input',
  '/finance/investments',
  '/finance/projection',
  '/finance/reports',
  '/home-buying',
  '/home-buying/apartments',
  '/home-buying/apartments/report',
  '/mortgage-rates',
  '/moving',
  '/robots.txt',
  '/rss.xml',
  '/sitemap.xml',
  '/tools',
  '/tools/acquisition-tax-calculator',
  '/tools/brokerage-fee-calculator',
  '/tools/dsr-calculator',
  '/tools/home-buying-funds-calculator',
  '/tools/home-check',
  '/tools/last-digit-game',
  '/tools/loan-calculator',
  '/tools/lotto',
  '/tools/lotto/round/[round]',
  '/tools/lotto/stats',
  '/tools/mortgage-limit-calculator',
  '/tools/move-in-planner',
  '/tools/move-in-planner/balance',
  '/tools/move-in-planner/costs',
  '/tools/move-in-planner/print',
  '/tools/move-in-planner/schedule',
  '/tools/move-in-planner/todo',
  '/tools/og-image-studio',
  '/tools/pomodoro',
  '/tools/purchase-policy-loan-eligibility',
  '/tools/pyeong-calculator',
  '/tools/rent-conversion-calculator',
  '/tools/rent-tax-credit-calculator',
  '/tools/jeonse-guarantee-calculator',
  '/tools/jeonse-policy-loan-eligibility',
  '/tools/subscription-score-calculator',
  '/tools/subscription-priority-checker',
  '/tools/gift-tax-calculator',
  '/tools/inheritance-tax-calculator',
  '/tools/capital-gains-tax-calculator',
  '/tools/holding-tax-calculator',
  '/tools/rental-yield-calculator',
  '/tools/savings-calculator',
].sort();

const EXPECTED_TOOL_CONFIG_DIGESTS = {
  'loan-calculator':
    'd6688871cf6dab9815fe8837bce12ea003118c516cda70f4be8e7dd7d441ce40',
  'dsr-calculator':
    '5fb70975e333a2c94ab8fa1d752f73c9d37832c57e13f94ea76d12f6a1ac4ce0',
  'savings-calculator':
    'cba4232605ef92f548c156839d906f7a30a8a0cbb41e3b245ffa65482e7b7176',
  lotto: '13ac83260aaa5e7e88fe27d92b12079b29d87014f989ac39e4e1f5b5a72d354e',
  'last-digit-game':
    '09d2627791e35ec5cd361096eddcfcb49db20303de100c136068f589f15af86d',
  pomodoro: '9e27c507b9a97df9bf69298e5aa19ead3cc02476533a7353512d6189516da6b5',
  'home-buying-funds-calculator':
    '5b772a13f70e6b7edac942c31a98674667ba12d8ae27705c4b286d21c448b240',
  'pyeong-calculator':
    '6e82cea2e4917244b2ee4721683e513373be75de101a00f7dfec9bb0268d9abf',
  'rent-conversion-calculator':
    '14ebed5359f944e4c084033d061238c3faf3d7ceb4c88426a1283b215577f004',
  'mortgage-limit-calculator':
    '973b27b48fb89ae73bcf86a829cb69b93c7b91d7e555dbc0bc02aba3da2e17ae',
  'acquisition-tax-calculator':
    'd8f1a02dfa1ebbfeb1077ddb1572488c64ad2c4451f1196fa5bf750ba95dd61b',
  'brokerage-fee-calculator':
    '367574b5735ecbc2dd2c462df93f186bda7c578708970d8eab4ef0ee9c004f75',
  'rent-tax-credit-calculator':
    'd776d83f4245bbc945e947c30383ad239a6233c12576f7c3b24a5d11fb24cc1f',
  'jeonse-guarantee-calculator':
    'd087ed2cdf3d30f0f1db22906151ff405c0508d6fe192621f905f15457a1f203',
  'rental-yield-calculator':
    '9fb9da607202318bb73572934568b646dfc2d0119e90951f229982c9788b4164',
  'purchase-policy-loan-eligibility':
    '2732e01ca528516e3f4eb5e72bb166ad6ab95ea3a7d0126d905c593aa1af7adb',
  'jeonse-policy-loan-eligibility':
    '88fb3c2cf4c0f6dea56e422561b5156ef1ebbea986cc1ba34b715ae83d4de171',
  'subscription-score-calculator':
    'e822eef9a9667b53f8fc28af2938b27762115e08031f739a05a2fc235c161672',
  'subscription-priority-checker':
    'ef9c0b56d4a1b7108c17abdcfc8f51d60ffa552998062002df1372ca27362a76',
  'gift-tax-calculator':
    '0f0b8c63a1b75522ebd4511fa7791304e34be4d47321b331733d420fb6f5a3d0',
  'inheritance-tax-calculator':
    'c048e6f761c60ec9e05c6d8d5c7e1b59241f53e9d6bb105ba8e8e1fbc299b212',
  'capital-gains-tax-calculator':
    'c07ea549be99daa2ada2bea5a6088866af063fe1370b69c270e4dae634d631d0',
  'holding-tax-calculator':
    'a4167ff9d197f1a41026aaa5bcbe1431919c945939c6d5984e450ec32b77c5e4',
};

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);

    return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
  });
}

function toPublicRoute(filePath) {
  const relativePath = path.relative(APP_ROOT, filePath).split(path.sep);
  const fileName = relativePath.pop();
  const routeSegments = relativePath.filter(
    segment => !(segment.startsWith('(') && segment.endsWith(')'))
  );

  if (fileName === 'favicon.ico') {
    return '/favicon.ico';
  }

  if (fileName === 'robots.ts') {
    return '/robots.txt';
  }

  if (fileName === 'sitemap.ts') {
    return '/sitemap.xml';
  }

  const route = `/${routeSegments.join('/')}`;
  return route === '/' ? route : route.replace(/\/$/, '');
}

function discoverPublicAppRoutes() {
  const routeFileNames = new Set([
    'favicon.ico',
    'page.tsx',
    'robots.ts',
    'route.ts',
    'sitemap.ts',
  ]);

  return listFiles(APP_ROOT)
    .filter(filePath => routeFileNames.has(path.basename(filePath)))
    .map(toPublicRoute)
    .sort();
}

function getToolSurface() {
  return getAllToolConfigs().map(({ id }) => ({
    id,
    href: `/tools/${id}`,
  }));
}

function getSerializableToolConfig(tool) {
  return JSON.parse(JSON.stringify(tool));
}

function sortSerializableValue(value) {
  if (Array.isArray(value)) {
    return value.map(sortSerializableValue);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, nestedValue]) => nestedValue !== undefined)
        .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
        .map(([key, nestedValue]) => [key, sortSerializableValue(nestedValue)])
    );
  }

  return value;
}

function digestSerializableValue(value) {
  return createHash('sha256')
    .update(JSON.stringify(sortSerializableValue(value)))
    .digest('hex');
}

function readRepositoryFile(relativePath) {
  return readFileSync(path.join(REPOSITORY_ROOT, relativePath), 'utf8');
}

function getExportedHttpMethods(relativePath) {
  return [
    ...readRepositoryFile(relativePath).matchAll(
      /export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g
    ),
  ].map(([, method]) => method);
}

function getSearchParamKeys(relativePath) {
  const source = readRepositoryFile(relativePath);
  const directKeys = [
    ...source.matchAll(/searchParams\.get\(['"`]([^'"`]+)['"`]\)/g),
  ].map(([, key]) => key);
  const pickedKeys = [
    ...source.matchAll(/pickValue\(searchParams,\s*['"`]([^'"`]+)['"`]\)/g),
  ].map(([, key]) => key);

  return [...new Set([...directKeys, ...pickedKeys])].sort();
}

function getExplicitStatusCodes(relativePath) {
  return [
    ...new Set(
      [
        ...readRepositoryFile(relativePath).matchAll(/status:\s*(\d{3})\b/g),
      ].map(([, status]) => Number(status))
    ),
  ].sort((left, right) => left - right);
}

function getSuccessStatus(relativePath) {
  const source = readRepositoryFile(relativePath);
  const explicitSuccess = source.match(/status:\s*(2\d{2})\b/);

  if (explicitSuccess) {
    return Number(explicitSuccess[1]);
  }

  const usesDefaultResponseStatus =
    source.includes('return NextResponse.json(payload);') ||
    source.includes('return await createOgImageResponse(') ||
    source.includes('return new NextResponse(rssFeed,');

  assert.ok(
    usesDefaultResponseStatus,
    `${relativePath}의 성공 status 계약을 판별할 수 없습니다.`
  );
  return 200;
}

function assertSourceContains(relativePath, expectedSnippets) {
  const source = readRepositoryFile(relativePath);

  for (const snippet of expectedSnippets) {
    assert.ok(
      source.includes(snippet),
      `${relativePath} 공개 계약에서 다음 항목을 찾을 수 없습니다: ${snippet}`
    );
  }
}

function extractStringConstant(relativePath, constantName) {
  const source = readRepositoryFile(relativePath);
  const match = source.match(
    new RegExp(
      `(?:export\\s+)?const\\s+${constantName}\\s*=\\s*['\"\\x60]([^'\"\\x60]+)['\"\\x60]`
    )
  );

  assert.ok(
    match,
    `${relativePath}에서 ${constantName} 문자열 상수를 찾을 수 없습니다.`
  );
  return match[1];
}

function summarizeParserDefaults(parsers) {
  return Object.fromEntries(
    Object.entries(parsers).map(([key, parser]) => [key, parser.defaultValue])
  );
}

function extractStaticHrefs(filePath) {
  const source = readFileSync(filePath, 'utf8');
  return [...source.matchAll(/href\s*[:=]\s*['"`]([^'"`]+)['"`]/g)].map(
    ([, href]) => href
  );
}

test('공개 App Router 표면은 현재 URL 패턴을 유지한다', () => {
  assert.deepEqual(discoverPublicAppRoutes(), EXPECTED_PUBLIC_APP_ROUTES);
});

test('도구 catalog는 ID 순서와 metadata·FAQ·HowTo·OG 입력 shape를 유지한다', () => {
  const tools = getAllToolConfigs();
  const catalogSurface = tools.map(tool => ({
    id: tool.id,
    href: `/tools/${tool.id}`,
    name: tool.name,
    publishedAt: tool.publishedAt,
    category: tool.category,
    ogImage: tool.ogImage ?? null,
    badge: tool.badge ?? null,
    faqCount: tool.faq?.length ?? 0,
    howToCount: tool.howTo?.length ?? 0,
    applicationCategory: tool.applicationCategory ?? null,
    estimatedTime: tool.estimatedTime ?? null,
    relatedTools: tool.relatedTools ?? [],
  }));

  assert.deepEqual(catalogSurface, [
    {
      id: 'loan-calculator',
      href: '/tools/loan-calculator',
      name: '대출, 중도상환수수료 계산기',
      publishedAt: '2026-03-06',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 9,
      howToCount: 6,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: [
        'mortgage-limit-calculator',
        'dsr-calculator',
        'home-buying-funds-calculator',
      ],
    },
    {
      id: 'dsr-calculator',
      href: '/tools/dsr-calculator',
      name: 'DSR 계산기',
      publishedAt: '2026-03-12',
      category: 'calculator',
      ogImage: null,
      badge: 'NEW',
      faqCount: 9,
      howToCount: 5,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'mortgage-limit-calculator',
        'loan-calculator',
        'purchase-policy-loan-eligibility',
      ],
    },
    {
      id: 'savings-calculator',
      href: '/tools/savings-calculator',
      name: '예금, 적금 계산기',
      publishedAt: '2026-03-10',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 10,
      howToCount: 8,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: ['loan-calculator', 'gift-tax-calculator'],
    },
    {
      id: 'lotto',
      href: '/tools/lotto',
      name: 'AI 로또 번호 추천',
      publishedAt: '2026-03-05',
      category: 'generator',
      ogImage: null,
      badge: '인기',
      faqCount: 7,
      howToCount: 5,
      applicationCategory: 'UtilityApplication',
      estimatedTime: 'PT1M',
      relatedTools: ['last-digit-game', 'pomodoro'],
    },
    {
      id: 'last-digit-game',
      href: '/tools/last-digit-game',
      name: '랜덤 스톱워치 게임',
      publishedAt: '2026-03-20',
      category: 'other',
      ogImage: null,
      badge: 'NEW',
      faqCount: 5,
      howToCount: 5,
      applicationCategory: 'UtilityApplication',
      estimatedTime: 'PT2M',
      relatedTools: ['lotto', 'pomodoro'],
    },
    {
      id: 'pomodoro',
      href: '/tools/pomodoro',
      name: '뽀모도로 타이머',
      publishedAt: '2026-04-01',
      category: 'utility',
      ogImage: null,
      badge: 'NEW',
      faqCount: 4,
      howToCount: 4,
      applicationCategory: 'ProductivityApplication',
      estimatedTime: 'PT1M',
      relatedTools: ['savings-calculator', 'last-digit-game'],
    },
    {
      id: 'home-buying-funds-calculator',
      href: '/tools/home-buying-funds-calculator',
      name: '주택 구입 비용 계산기',
      publishedAt: '2026-03-25',
      category: 'calculator',
      ogImage: null,
      badge: '인기',
      faqCount: 12,
      howToCount: 5,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT3M',
      relatedTools: ['loan-calculator', 'dsr-calculator'],
    },
    {
      id: 'pyeong-calculator',
      href: '/tools/pyeong-calculator',
      name: '평수 계산기',
      publishedAt: '2026-12-10',
      category: 'calculator',
      ogImage: null,
      badge: 'NEW',
      faqCount: 7,
      howToCount: 5,
      applicationCategory: 'UtilitiesApplication',
      estimatedTime: 'PT1M',
      relatedTools: [
        'home-buying-funds-calculator',
        'loan-calculator',
        'dsr-calculator',
      ],
    },
    {
      id: 'rent-conversion-calculator',
      href: '/tools/rent-conversion-calculator',
      name: '전월세 전환 계산기',
      publishedAt: '2026-12-11',
      category: 'calculator',
      ogImage: null,
      badge: 'NEW',
      faqCount: 6,
      howToCount: 4,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: ['pyeong-calculator', 'loan-calculator'],
    },
    {
      id: 'mortgage-limit-calculator',
      href: '/tools/mortgage-limit-calculator',
      name: '주담대 한도 계산기',
      publishedAt: '2026-12-11',
      category: 'calculator',
      ogImage: null,
      badge: 'NEW',
      faqCount: 5,
      howToCount: 4,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'home-buying-funds-calculator',
        'dsr-calculator',
        'loan-calculator',
      ],
    },
    {
      id: 'acquisition-tax-calculator',
      href: '/tools/acquisition-tax-calculator',
      name: '취득세 계산기',
      publishedAt: '2026-12-11',
      category: 'calculator',
      ogImage: null,
      badge: 'NEW',
      faqCount: 6,
      howToCount: 4,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: [
        'home-buying-funds-calculator',
        'mortgage-limit-calculator',
        'loan-calculator',
      ],
    },
    {
      id: 'brokerage-fee-calculator',
      href: '/tools/brokerage-fee-calculator',
      name: '중개보수 계산기',
      publishedAt: '2026-12-11',
      category: 'calculator',
      ogImage: null,
      badge: 'NEW',
      faqCount: 5,
      howToCount: 4,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: [
        'home-buying-funds-calculator',
        'acquisition-tax-calculator',
        'rent-conversion-calculator',
      ],
    },
    {
      id: 'rent-tax-credit-calculator',
      href: '/tools/rent-tax-credit-calculator',
      name: '월세 세액공제 계산기',
      publishedAt: '2026-12-11',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: [
        'rent-conversion-calculator',
        'jeonse-guarantee-calculator',
        'brokerage-fee-calculator',
      ],
    },
    {
      id: 'jeonse-guarantee-calculator',
      href: '/tools/jeonse-guarantee-calculator',
      name: '전세보증보험 계산기',
      publishedAt: '2026-12-11',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: [
        'jeonse-policy-loan-eligibility',
        'rent-conversion-calculator',
        'brokerage-fee-calculator',
      ],
    },
    {
      id: 'rental-yield-calculator',
      href: '/tools/rental-yield-calculator',
      name: '임대수익률 계산기',
      publishedAt: '2026-12-11',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'home-buying-funds-calculator',
        'acquisition-tax-calculator',
        'rent-conversion-calculator',
      ],
    },
    {
      id: 'purchase-policy-loan-eligibility',
      href: '/tools/purchase-policy-loan-eligibility',
      name: '주택구입 정책대출 조건 확인',
      publishedAt: '2026-12-12',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'mortgage-limit-calculator',
        'home-buying-funds-calculator',
        'loan-calculator',
      ],
    },
    {
      id: 'jeonse-policy-loan-eligibility',
      href: '/tools/jeonse-policy-loan-eligibility',
      name: '전세자금대출 조건 확인',
      publishedAt: '2026-12-12',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'jeonse-guarantee-calculator',
        'rent-conversion-calculator',
        'loan-calculator',
      ],
    },
    {
      id: 'subscription-score-calculator',
      href: '/tools/subscription-score-calculator',
      name: '청약가점 계산기',
      publishedAt: '2026-12-12',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'subscription-priority-checker',
        'home-buying-funds-calculator',
        'purchase-policy-loan-eligibility',
      ],
    },
    {
      id: 'subscription-priority-checker',
      href: '/tools/subscription-priority-checker',
      name: '청약 1순위 확인',
      publishedAt: '2026-12-12',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT1M',
      relatedTools: [
        'subscription-score-calculator',
        'pyeong-calculator',
        'home-buying-funds-calculator',
      ],
    },
    {
      id: 'gift-tax-calculator',
      href: '/tools/gift-tax-calculator',
      name: '증여세 계산기',
      publishedAt: '2026-12-13',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'home-buying-funds-calculator',
        'inheritance-tax-calculator',
        'acquisition-tax-calculator',
        'capital-gains-tax-calculator',
      ],
    },
    {
      id: 'inheritance-tax-calculator',
      href: '/tools/inheritance-tax-calculator',
      name: '상속세 계산기',
      publishedAt: '2026-12-13',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'gift-tax-calculator',
        'acquisition-tax-calculator',
        'home-buying-funds-calculator',
      ],
    },
    {
      id: 'capital-gains-tax-calculator',
      href: '/tools/capital-gains-tax-calculator',
      name: '양도소득세 계산기',
      publishedAt: '2026-12-13',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'home-buying-funds-calculator',
        'holding-tax-calculator',
        'acquisition-tax-calculator',
        'gift-tax-calculator',
      ],
    },
    {
      id: 'holding-tax-calculator',
      href: '/tools/holding-tax-calculator',
      name: '보유세 계산기',
      publishedAt: '2026-12-13',
      category: 'calculator',
      ogImage: null,
      badge: null,
      faqCount: 4,
      howToCount: 3,
      applicationCategory: 'FinanceApplication',
      estimatedTime: 'PT2M',
      relatedTools: [
        'home-buying-funds-calculator',
        'capital-gains-tax-calculator',
        'acquisition-tax-calculator',
        'gift-tax-calculator',
      ],
    },
  ]);

  for (const tool of tools) {
    assert.ok(
      tool.description.length > 0,
      `${tool.id} description이 비어 있습니다.`
    );
    assert.ok(tool.keywords.length > 0, `${tool.id} keywords가 비어 있습니다.`);
    assert.ok(
      tool.faq?.every(
        item =>
          typeof item.question === 'string' && typeof item.answer === 'string'
      ),
      `${tool.id} FAQ 공개 shape가 question/answer 계약과 다릅니다.`
    );
    assert.ok(
      tool.howTo?.every(
        step => typeof step.name === 'string' && typeof step.text === 'string'
      ),
      `${tool.id} HowTo 공개 shape가 name/text 계약과 다릅니다.`
    );
    assert.equal(
      digestSerializableValue(getSerializableToolConfig(tool)),
      EXPECTED_TOOL_CONFIG_DIGESTS[tool.id],
      `${tool.id} 공개 config 값(metadata/keywords/FAQ/HowTo/OG input)이 변경됐습니다.`
    );
  }
});

test('모든 현재 blog category 디렉터리는 명시적 표시 이름을 갖는다', () => {
  const postsRoot = path.join(REPOSITORY_ROOT, 'content/posts');
  const categories = readdirSync(postsRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();

  assert.deepEqual(
    categories.map(slug => ({ slug, name: getCategoryName(slug) })),
    [
      { slug: 'ai-image-creator', name: 'AI' },
      { slug: 'benefits', name: '혜택·지원금' },
      { slug: 'consumer', name: '소비자 정보' },
      { slug: 'investment', name: '투자' },
      { slug: 'lotto', name: '로또' },
      { slug: 'parenting', name: '육아' },
      { slug: 'parking', name: '주차' },
      { slug: 'places', name: '아이와 갈 곳' },
    ]
  );
});

test('places와 benefits content entry는 공개 집계 결과를 제공한다', () => {
  assert.deepEqual(
    {
      placeRegions: Object.keys(PLACES_BY_REGION),
      hasPlaces: ALL_PLACES.length > 0,
      hasBenefits: ALL_BENEFITS.length > 0,
    },
    {
      placeRegions: ['seoul', 'gyeonggi-south', 'gyeonggi-north', 'incheon'],
      hasPlaces: true,
      hasBenefits: true,
    }
  );
});

test('Posts API는 GET 200/500·query·20개 기본 페이지·DTO 계약을 유지한다', () => {
  const routePath = 'app/api/posts/route.ts';
  const payload = queryBlogPostsPage(getAllPosts());

  assert.deepEqual(
    {
      methods: getExportedHttpMethods(routePath),
      queryKeys: getSearchParamKeys(routePath),
      successStatus: getSuccessStatus(routePath),
      explicitStatuses: getExplicitStatusCodes(routePath),
    },
    {
      methods: ['GET'],
      queryKeys: ['category', 'limit', 'page', 'search'],
      successStatus: 200,
      explicitStatuses: [500],
    }
  );
  assert.deepEqual(Object.keys(payload), [
    'posts',
    'hasMore',
    'total',
    'currentPage',
    'totalPages',
  ]);
  assert.deepEqual(
    {
      currentPage: payload.currentPage,
      postsPerPage: payload.posts.length,
    },
    { currentPage: 1, postsPerPage: 20 }
  );
  assert.ok(
    payload.posts.every(
      post =>
        typeof post.slug === 'string' &&
        typeof post.title === 'string' &&
        typeof post.categorySlug === 'string' &&
        Array.isArray(post.tags)
    ),
    'Posts API의 post summary DTO 필수 필드 shape가 변경됐습니다.'
  );
  assertSourceContains(routePath, [
    "searchParams.get('page') || '1'",
    "searchParams.get('limit') || '20'",
    'return NextResponse.json(payload);',
    "{ error: 'Failed to fetch posts' }",
  ]);
  assert.doesNotMatch(
    readRepositoryFile(routePath),
    /Cache-Control/i,
    'Posts route는 현재 명시적 Cache-Control을 선언하지 않습니다.'
  );
});

test('Analytics API는 Node GET의 200/503 JSON·cache 계약을 유지한다', () => {
  const routePath = 'app/api/analytics/visitors/route.ts';

  assert.deepEqual(
    {
      methods: getExportedHttpMethods(routePath),
      queryKeys: getSearchParamKeys(routePath),
      successStatus: getSuccessStatus(routePath),
      explicitStatuses: getExplicitStatusCodes(routePath),
    },
    {
      methods: ['GET'],
      queryKeys: [],
      successStatus: 200,
      explicitStatuses: [200, 503],
    }
  );
  assertSourceContains(routePath, [
    "export const runtime = 'nodejs'",
    "export const dynamic = 'force-dynamic'",
    "'Cache-Control': VISITOR_CACHE_CONTROL_HEADER",
    'ok: true',
    'data: result.data',
    'stale: result.stale',
    'cacheTtlSeconds: CACHE_TTL_SECONDS',
    'ok: false',
    "errorCode: 'GA_UNAVAILABLE'",
    "message: 'Visitor analytics data is currently unavailable'",
  ]);
  assertSourceContains('lib/analytics/ga4.ts', [
    'const CACHE_TTL_MS = 10 * 60 * 1000',
    "'public, s-maxage=600, stale-while-revalidate=300'",
  ]);
});

test('OG API는 GET 200/404·query·기본 model·cache 계약을 유지한다', () => {
  const customRoute = 'app/api/og/custom/route.ts';
  const toolRoute = 'app/api/og/tools/[toolId]/route.ts';
  const blogRoute = 'app/api/og/blog/[category]/[slug]/route.ts';
  const fullCustomPath = buildCustomOgImagePath({
    title: '공개 계약',
    description: 'OG 설명',
    image: '/images/contract.png',
    bgColor: '#fffdf8',
    accentColor: '#ff6a00',
    label: 'CONTRACT',
    themePreset: 'cream',
    layoutVariant: 'custom-studio',
    mascotEnabled: false,
    format: 'webp',
    download: true,
  });

  assert.deepEqual(
    {
      customMethods: getExportedHttpMethods(customRoute),
      customQueryKeys: getSearchParamKeys(customRoute),
      customSuccessStatus: getSuccessStatus(customRoute),
      customStatuses: getExplicitStatusCodes(customRoute),
      toolMethods: getExportedHttpMethods(toolRoute),
      toolSuccessStatus: getSuccessStatus(toolRoute),
      toolStatuses: getExplicitStatusCodes(toolRoute),
      blogMethods: getExportedHttpMethods(blogRoute),
      blogSuccessStatus: getSuccessStatus(blogRoute),
      blogStatuses: getExplicitStatusCodes(blogRoute),
    },
    {
      customMethods: ['GET'],
      customQueryKeys: [
        'accentColor',
        'bgColor',
        'description',
        'download',
        'format',
        'image',
        'label',
        'layoutVariant',
        'mascotEnabled',
        'themePreset',
        'title',
      ],
      customSuccessStatus: 200,
      customStatuses: [],
      toolMethods: ['GET'],
      toolSuccessStatus: 200,
      toolStatuses: [404],
      blogMethods: ['GET'],
      blogSuccessStatus: 200,
      blogStatuses: [404],
    }
  );
  assert.equal(
    fullCustomPath,
    '/api/og/custom?title=%EA%B3%B5%EA%B0%9C+%EA%B3%84%EC%95%BD&description=OG+%EC%84%A4%EB%AA%85&image=%2Fimages%2Fcontract.png&bgColor=%23fffdf8&accentColor=%23ff6a00&label=CONTRACT&themePreset=cream&layoutVariant=custom-studio&mascotEnabled=0&format=webp&download=1'
  );
  assert.equal(
    buildToolOgImagePath('loan calculator'),
    '/api/og/tools/loan%20calculator'
  );
  assertSourceContains(customRoute, [
    "export const runtime = 'nodejs'",
    "title: pickValue(searchParams, 'title') || 'Zento OG Image'",
    "label: pickValue(searchParams, 'label') || 'GUIDE'",
    "themePreset: themePreset ?? 'cream'",
    "layoutVariant: layoutVariant ?? 'play-card'",
    "const mascotEnabled = searchParams.get('mascotEnabled') !== '0'",
    "`custom-og-image.${format ?? 'png'}`",
  ]);
  assertSourceContains(toolRoute, [
    "return new Response('Tool not found'",
    'title: tool.name',
    'description: tool.description',
    "label: tool.badge || 'TOOL'",
    'footerText: `zento.kr/tools/${tool.id}`',
    "layoutVariant: 'tool-card'",
    'mascotEnabled: false',
  ]);
  assertSourceContains(blogRoute, [
    "return new Response('Post not found'",
    'title: post.title',
    'description: post.excerpt',
    'label: post.category',
    'footerText: `zento.kr/blog/${post.categorySlug}`',
    "layoutVariant: 'play-card'",
    'mascotEnabled: false',
  ]);
  assertSourceContains('lib/seo/og-renderer.tsx', [
    "'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800'",
    "const format = responseOptions.format ?? 'png'",
  ]);
});

test('sitemap·RSS는 공개 SEO와 feed 계약을 유지한다', () => {
  const rssRoute = 'app/rss.xml/route.ts';
  const staticSitemapPaths = collectStaticPageEntries().map(
    entry => new URL(entry.url).pathname
  );
  const sitemapBlogPostPaths = collectSitemapEntries()
    .map(entry => new URL(entry.url).pathname)
    .filter(
      pathname =>
        pathname.split('/').length === 4 && pathname.startsWith('/blog/')
    )
    .sort();
  const rssBlogPostPaths = getAllPosts()
    .map(
      post =>
        new URL(
          buildBlogPostUrl('https://www.zento.kr', {
            categorySlug: post.categorySlug,
            slug: post.slug,
          })
        ).pathname
    )
    .sort();

  assert.deepEqual(staticSitemapPaths, [
    '/',
    '/home-buying',
    '/home-buying/apartments',
    '/home-buying/apartments/report',
    '/moving',
    '/blog',
    '/benefits',
    '/tools',
    '/about',
    '/faq',
  ]);
  assert.deepEqual(sitemapBlogPostPaths, rssBlogPostPaths);
  assert.deepEqual(
    {
      methods: getExportedHttpMethods(rssRoute),
      successStatus: getSuccessStatus(rssRoute),
    },
    { methods: ['GET'], successStatus: 200 }
  );
  assertSourceContains(rssRoute, [
    "'Content-Type': 'application/xml'",
    "'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate'",
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    'buildBlogPostUrl(SITE_CONFIG.url',
    'rel="self" type="application/rss+xml"',
  ]);
});

test('Finance는 noindex metadata를 공유하고 nav·tool·sitemap에 노출되지 않는다', () => {
  const publicRoutes = discoverPublicAppRoutes();
  const financeRoutes = publicRoutes.filter(
    route => route === '/finance' || route.startsWith('/finance/')
  );
  const financePageFiles = listFiles(path.join(APP_ROOT, '(site)', 'finance'))
    .filter(filePath => path.basename(filePath) === 'page.tsx')
    .sort();
  const navigationHrefs = [
    ...extractStaticHrefs(
      path.join(REPOSITORY_ROOT, 'components/layout/nav-config.ts')
    ),
    ...extractStaticHrefs(
      path.join(REPOSITORY_ROOT, 'components/layout/site-footer.tsx')
    ),
  ];
  const sitemapPaths = collectSitemapEntries().map(
    entry => new URL(entry.url).pathname
  );

  assert.deepEqual(
    {
      routes: financeRoutes,
      navExposure: navigationHrefs.filter(href => href.startsWith('/finance')),
      toolCatalogExposure: getToolSurface().filter(({ href }) =>
        href.startsWith('/finance')
      ),
      sitemapExposure: sitemapPaths.filter(
        href => href === '/finance' || href.startsWith('/finance/')
      ),
      metadata: {
        title: FINANCE_PAGE_METADATA.title,
        description: FINANCE_PAGE_METADATA.description,
        robots: FINANCE_PAGE_METADATA.robots,
        canonical: FINANCE_PAGE_METADATA.alternates?.canonical ?? null,
        openGraph: FINANCE_PAGE_METADATA.openGraph ?? null,
      },
      pagesUsingPrivateMetadata: financePageFiles
        .map(filePath => ({
          route: toPublicRoute(filePath),
          usesFinanceMetadata: readFileSync(filePath, 'utf8').includes(
            'export const metadata: Metadata = FINANCE_PAGE_METADATA;'
          ),
        }))
        .sort((left, right) => left.route.localeCompare(right.route)),
    },
    {
      routes: [
        '/finance',
        '/finance/assets',
        '/finance/debts',
        '/finance/expenses',
        '/finance/input',
        '/finance/investments',
        '/finance/projection',
        '/finance/reports',
      ],
      navExposure: [],
      toolCatalogExposure: [],
      sitemapExposure: [],
      metadata: {
        title: 'Finance Workspace',
        description: '개인용 재무 워크스페이스',
        robots: {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        },
        canonical: null,
        openGraph: null,
      },
      pagesUsingPrivateMetadata: [
        { route: '/finance', usesFinanceMetadata: true },
        { route: '/finance/assets', usesFinanceMetadata: true },
        { route: '/finance/debts', usesFinanceMetadata: true },
        { route: '/finance/expenses', usesFinanceMetadata: true },
        { route: '/finance/input', usesFinanceMetadata: true },
        { route: '/finance/investments', usesFinanceMetadata: true },
        { route: '/finance/projection', usesFinanceMetadata: true },
        { route: '/finance/reports', usesFinanceMetadata: true },
      ],
    }
  );
});

test('공유 URL query key와 기본값은 현재 직렬화 계약을 유지한다', () => {
  const nonSensitiveHomeBuyingKeys = Object.keys(
    homeBuyingParsers.NON_SENSITIVE_FUNDS_QUERY_PARSERS
  ).sort();
  const sensitiveHomeBuyingKeys = [
    ...homeBuyingParsers.SENSITIVE_FUNDS_QUERY_KEYS,
  ].sort();

  assert.deepEqual(
    {
      loan: summarizeParserDefaults(LOAN_QUERY_PARSERS),
      prepayment: summarizeParserDefaults(PREPAYMENT_QUERY_PARSERS),
      loanTab: summarizeParserDefaults(TAB_QUERY_PARSER),
      deposit: summarizeParserDefaults(DEPOSIT_QUERY_PARSERS),
      installment: summarizeParserDefaults(INSTALLMENT_QUERY_PARSERS),
      lottoKeys: LOTTO_RECOMMEND_QUERY_KEYS,
      lottoDefaults: LOTTO_RECOMMEND_DEFAULTS,
      financeUrls: {
        defaultComparison: buildFinanceHref('/finance', {
          month: '2026-07',
          compare: 'half',
        }),
        explicitComparison: buildFinanceHref('/finance', {
          month: '2026-07',
          compare: 'year',
        }),
        localDraft: buildLocalDraftHref('2026-07'),
      },
      homeBuyingDefaults: {
        salePrice: homeBuyingParsers.salePriceParser.defaultValue,
        loanAmount: homeBuyingParsers.loanAmountParser.defaultValue,
        currentCash: homeBuyingParsers.currentCashParser.defaultValue,
        downPaymentRatio: homeBuyingParsers.downPaymentRatioParser.defaultValue,
        hasDefenseFund: homeBuyingParsers.hasDefenseFundParser.defaultValue,
        hasDownPaymentPaid:
          homeBuyingParsers.hasDownPaymentPaidParser.defaultValue,
        regionalType: homeBuyingParsers.regionalTypeParser.defaultValue,
        brokerageFeePreset:
          homeBuyingParsers.brokerageFeePresetParser.defaultValue,
        cleaningFeePreset:
          homeBuyingParsers.cleaningFeePresetParser.defaultValue,
        movingFeePreset: homeBuyingParsers.movingFeePresetParser.defaultValue,
        interiorFeePreset:
          homeBuyingParsers.interiorFeePresetParser.defaultValue,
        contingencyRatio: homeBuyingParsers.contingencyRatioParser.defaultValue,
      },
    },
    {
      loan: {
        principal: 0,
        rate: 0,
        term: 0,
        termMode: undefined,
        method: 'equal-payment',
      },
      prepayment: {
        amount: 0,
        feeRate: 0,
        loanDate: undefined,
        repaymentDate: undefined,
        maturityDate: undefined,
        exemptionYears: 3,
      },
      loanTab: { tab: 'loan-calculator' },
      deposit: {
        amount: 0,
        period: 0,
        periodMode: undefined,
        rate: 0,
        interestType: 'simple',
        taxType: 'general',
        customTaxRate: 9.5,
      },
      installment: {
        monthly: 0,
        period: 0,
        periodMode: undefined,
        rate: 0,
        interestType: 'simple',
        taxType: 'general',
        customTaxRate: 9.5,
      },
      lottoKeys: {
        mode: 'mode',
        count: 'count',
        numbers: 'numbers',
      },
      lottoDefaults: {
        mode: 'stats',
        count: 5,
      },
      financeUrls: {
        defaultComparison: '/finance?month=2026-07',
        explicitComparison: '/finance?month=2026-07&compare=year',
        localDraft: '/finance/input?month=2026-07&local=1',
      },
      homeBuyingDefaults: {
        salePrice: 0,
        loanAmount: 0,
        currentCash: 0,
        downPaymentRatio: 10,
        hasDefenseFund: false,
        hasDownPaymentPaid: false,
        regionalType: 'seoul',
        brokerageFeePreset: 'auto',
        cleaningFeePreset: 'none',
        movingFeePreset: 'small',
        interiorFeePreset: 'none',
        contingencyRatio: 5,
      },
    }
  );

  assert.deepEqual(
    nonSensitiveHomeBuyingKeys,
    [
      'purchaseType',
      'downPaymentRatio',
      'hasDefenseFund',
      'hasDownPaymentPaid',
      'isAdjustedArea',
      'houseCount',
      'ownedHouseCount',
      'isHeavyTaxExcluded',
      'isOver85m2',
      'isFirstTime',
      'acquisitionTaxReliefType',
      'isTempTwoHouse',
      'regionCode',
      'regionalType',
      'acquisitionDate',
      'registrationDate',
      'brokerageFeePreset',
      'includeBrokerageVat',
      'lawyerFeePreset',
      'contractStampTaxShare',
      'bondDiscountRate',
      'cleaningFeePreset',
      'movingFeePreset',
      'interiorFeePreset',
      'contingencyRatio',
    ].sort()
  );
  assert.deepEqual(
    sensitiveHomeBuyingKeys,
    [
      'salePrice',
      'balconyExtensionFee',
      'optionFee',
      'loanAmount',
      'currentCash',
      'paidDownPayment',
      'paidOptionAmount',
      'paidInterimPayments',
      'standardPrice',
      'manualAcquisitionTax',
      'manualLocalEducationTax',
      'manualRuralSpecialTax',
      'manualRegistrationTax',
      'manualNationalHousingBond',
      'manualBrokerageFee',
      'manualLawyerFee',
      'manualManagementDeposit',
      'manualCleaningFee',
      'manualMovingFee',
      'manualInteriorFee',
      'manualDefenseFundAmount',
      'manualAcquisitionTaxRelief',
    ].sort()
  );
  assert.equal(nonSensitiveHomeBuyingKeys.length, 25);
  assert.equal(sensitiveHomeBuyingKeys.length, 22);
  assert.deepEqual(
    nonSensitiveHomeBuyingKeys.filter(key =>
      homeBuyingParsers.SENSITIVE_FUNDS_QUERY_KEYS.includes(key)
    ),
    []
  );
  assert.deepEqual(
    Object.keys(homeBuyingParsers.ALL_FUNDS_QUERY_PARSERS).sort(),
    [...nonSensitiveHomeBuyingKeys, ...sensitiveHomeBuyingKeys].sort()
  );
  assertSourceContains(
    'modules/tools/home-buying-funds-calculator/client/hooks/useHomeBuyingFundsCalculator.ts',
    ['useQueryStates(\n    NON_SENSITIVE_FUNDS_QUERY_PARSERS,']
  );

  assert.deepEqual(getDsrPolicyVersions(), ['2025-h2', '2026-h1', '2026-h2']);
  assert.equal(
    createDsrQueryParsers('2026-12-11').policy.defaultValue,
    '2026-h2'
  );
  assertSourceContains('modules/tools/dsr-calculator/client/parsers.ts', [
    'const POLICY_VERSIONS = getDsrPolicyVersions();',
    'export function createDsrQueryParsers(date: string = getKstIsoDate()) {',
    'const defaultPolicyVersion = getDsrPolicyFor(date).preset.version;',
    'income: parseAsInteger.withDefault(0)',
    'parseAsStringLiteral(POLICY_VERSIONS).withDefault(defaultPolicyVersion)',
    'calculated: parseAsBoolean.withDefault(false)',
    'newLoan: newLoanParser.withDefault(createDefaultNewLoan())',
    'existingLoans: existingLoansParser.withDefault([])',
  ]);
  const dsrHookSource = readRepositoryFile(
    'modules/tools/dsr-calculator/client/useDsrCalculator.ts'
  );
  const dsrQueryStatesMatch = dsrHookSource.match(
    /useQueryStates\(\s*\{([\s\S]*?)\}\s*,/
  );
  assert.ok(
    dsrQueryStatesMatch,
    'useDsrCalculator.ts에서 useQueryStates 객체 바인딩을 찾을 수 없습니다.'
  );
  assert.equal(
    dsrQueryStatesMatch[1].trim().replace(/,$/, ''),
    'policy: DSR_QUERY_PARSERS.policy'
  );
  assertSourceContains('modules/tools/move-in-planner/client/parsers.ts', [
    'mba: assetsParser',
    'mbt: templateItemsParser',
    'mbc: checklistProgressParser',
    'mbx: customItemsParser',
  ]);
});

test('LocalStorage key와 schema version은 사용자 저장 상태 계약을 유지한다', () => {
  assert.deepEqual(
    {
      financeLocalDraft: LOCAL_DRAFT_STORAGE_KEY,
      pomodoro: POMODORO_STORAGE_KEY,
      pomodoroVersion: POMODORO_STORAGE_VERSION,
      lottoWeeklyPick: extractStringConstant(
        'components/lotto/LottoRecommend/LottoRecommendProvider.tsx',
        'WEEKLY_PICK_STORAGE_KEY'
      ),
    },
    {
      financeLocalDraft: 'zento-finance-input-local-draft-v1',
      pomodoro: 'zento:pomodoro',
      pomodoroVersion: 1,
      lottoWeeklyPick: 'lotto-weekly-pick',
    }
  );
});

test('양도세와 보유세 모두 도구 목록과 사이트맵에서 찾을 수 있다', () => {
  const paths = [
    '/tools/capital-gains-tax-calculator',
    '/tools/holding-tax-calculator',
  ];
  assert.deepEqual(
    getToolSurface()
      .map(tool => tool.href)
      .filter(path => paths.includes(path)),
    paths
  );
  assert.deepEqual(
    collectSitemapEntries()
      .map(entry => new URL(entry.url).pathname)
      .filter(path => paths.includes(path)),
    paths
  );
});
