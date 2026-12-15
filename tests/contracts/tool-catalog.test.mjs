import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  TOOL_CONFIGS,
  TOOL_MANIFESTS,
  getAllToolConfigs,
  getToolConfig,
  listToolNavigationItems,
} from '../../modules/tools/catalog/public.ts';
import {
  generateToolMetadata,
  getToolStructuredDataArray,
} from '../../modules/tools/catalog/server.ts';
import {
  getToolBreadcrumbItems,
  getToolStructuredDataBreadcrumbs,
} from '../../modules/tools/catalog/public.ts';
import { collectToolEntries } from '../../lib/seo/sitemap.ts';
import * as legacyToolExports from '../../lib/tools/index.ts';

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url));

const EXPECTED_TOOL_IDS = [
  'loan-calculator',
  'dsr-calculator',
  'savings-calculator',
  'lotto',
  'last-digit-game',
  'pomodoro',
  'home-buying-funds-calculator',
  'pyeong-calculator',
  'rent-conversion-calculator',
  'mortgage-limit-calculator',
  'acquisition-tax-calculator',
  'brokerage-fee-calculator',
  'rent-tax-credit-calculator',
  'jeonse-guarantee-calculator',
  'rental-yield-calculator',
  'purchase-policy-loan-eligibility',
  'jeonse-policy-loan-eligibility',
  'subscription-score-calculator',
  'subscription-priority-checker',
  'gift-tax-calculator',
  'inheritance-tax-calculator',
  'capital-gains-tax-calculator',
  'holding-tax-calculator',
];

const EXPECTED_MANIFEST_DIGESTS = {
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
    'cf70cb235a285d2edc8428b92a2de9d0b426a4de4a1bcbf139a9091665786851',
  'pyeong-calculator':
    '6e82cea2e4917244b2ee4721683e513373be75de101a00f7dfec9bb0268d9abf',
  'rent-conversion-calculator':
    '14ebed5359f944e4c084033d061238c3faf3d7ceb4c88426a1283b215577f004',
  'mortgage-limit-calculator':
    '973b27b48fb89ae73bcf86a829cb69b93c7b91d7e555dbc0bc02aba3da2e17ae',
  'acquisition-tax-calculator':
    '892f3a50e04d87ff83786717870c3b7a5836d6b0e24ae457dab2760316e89eb6',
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
    'd629a68b5499c6ec48c16894220be38abfcca70f1d8c9938101c630dbce3eca8',
  'holding-tax-calculator':
    '81913d28ff0b53540876d7ea595a11d9e9bc92986834ab993d5f8555aae857d2',
};

const EXPECTED_LEGACY_RUNTIME_EXPORTS = [
  'TOOLS_MAIN_LABEL',
  'TOOLS_MAIN_URL',
  'TOOL_CONFIGS',
  'assertToolStructuredData',
  'clearIconCache',
  'createToolApplicationSchema',
  'createToolStructuredData',
  'createToolSubPageStructuredData',
  'createToolsMainStructuredData',
  'generateToolMetadata',
  'generateToolsMainMetadata',
  'getAllToolConfigs',
  'getAvailableIcons',
  'getToolBreadcrumbItems',
  'getToolConfig',
  'getToolCount',
  'getToolIcon',
  'getToolIcons',
  'getToolShareText',
  'getToolStructuredDataArray',
  'getToolStructuredDataBreadcrumbs',
  'getToolSubPageStructuredDataArray',
  'getToolTitle',
  'getToolUrl',
  'getToolsByCategory',
  'getToolsMainBreadcrumbItems',
  'getToolsMainStructuredDataArray',
  'isValidIcon',
  'isValidToolId',
  'validateToolStructuredData',
].sort();

const EXPECTED_LEGACY_TYPE_EXPORTS = [
  'ToolCategory',
  'ToolConfig',
  'ToolFAQItem',
  'ToolHowToStep',
  'ToolListItem',
].sort();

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

function digest(value) {
  return createHash('sha256')
    .update(JSON.stringify(sortSerializableValue(value)))
    .digest('hex');
}

test('catalog 공개 인터페이스는 manifest 전체 값과 등록 순서를 유지한다', () => {
  assert.deepEqual(
    TOOL_MANIFESTS.map(manifest => manifest.id),
    EXPECTED_TOOL_IDS
  );
  assert.deepEqual(Object.keys(TOOL_CONFIGS), EXPECTED_TOOL_IDS);
  assert.deepEqual(
    Object.fromEntries(
      getAllToolConfigs().map(manifest => [manifest.id, digest(manifest)])
    ),
    EXPECTED_MANIFEST_DIGESTS
  );

  for (const manifest of TOOL_MANIFESTS) {
    assert.equal(TOOL_CONFIGS[manifest.id], manifest);
    assert.equal(getToolConfig(manifest.id), manifest);
  }

  assert.equal(getToolConfig('missing-tool'), null);
});

test('legacy tools index는 기존 35개 named export와 Node ESM 경로를 유지한다', () => {
  assert.deepEqual(
    Object.keys(legacyToolExports).sort(),
    EXPECTED_LEGACY_RUNTIME_EXPORTS
  );

  const indexSource = readFileSync(
    path.join(REPOSITORY_ROOT, 'lib/tools/index.ts'),
    'utf8'
  );
  const typeExportBlock = indexSource.match(
    /export\s+type\s*\{([^}]+)\}\s*from\s*['"]\.\/types\.ts['"]/
  );

  assert.ok(typeExportBlock);
  assert.deepEqual(
    typeExportBlock[1]
      .split(',')
      .map(name => name.trim())
      .filter(Boolean)
      .sort(),
    EXPECTED_LEGACY_TYPE_EXPORTS
  );
  assert.equal(
    [...indexSource.matchAll(/from\s*['"](\.\/[^'"]+)['"]/g)].every(
      ([, specifier]) => specifier.endsWith('.ts')
    ),
    true
  );
});

test('catalog 등록은 유일한 공개 route와 존재하는 related tool만 가리킨다', () => {
  const ids = TOOL_MANIFESTS.map(manifest => manifest.id);
  const idSet = new Set(ids);

  assert.equal(idSet.size, ids.length);

  for (const manifest of TOOL_MANIFESTS) {
    assert.equal(
      existsSync(
        path.join(
          REPOSITORY_ROOT,
          'app',
          '(site)',
          'tools',
          manifest.id,
          'page.tsx'
        )
      ),
      true,
      `${manifest.id} 공개 route가 없습니다.`
    );

    for (const relatedToolId of manifest.relatedTools ?? []) {
      assert.equal(
        idSet.has(relatedToolId),
        true,
        `${manifest.id}의 related tool ${relatedToolId}가 등록되지 않았습니다.`
      );
    }
  }

  assert.deepEqual(
    collectToolEntries().map(entry => new URL(entry.url).pathname),
    [...EXPECTED_TOOL_IDS.map(id => `/tools/${id}`), '/tools/lotto/stats']
  );
});

test('client navigation DTO는 전체 FAQ와 HowTo를 노출하지 않는다', () => {
  assert.deepEqual(listToolNavigationItems(), [
    {
      id: 'loan-calculator',
      name: '대출, 중도상환수수료 계산기',
      shortName: '대출, 중도상환수수료 계산기',
      category: 'calculator',
      href: '/tools/loan-calculator',
    },
    {
      id: 'dsr-calculator',
      name: 'DSR 계산기',
      shortName: 'DSR 계산기',
      category: 'calculator',
      href: '/tools/dsr-calculator',
    },
    {
      id: 'savings-calculator',
      name: '예금, 적금 계산기',
      shortName: '예금·적금 계산기',
      category: 'calculator',
      href: '/tools/savings-calculator',
    },
    {
      id: 'lotto',
      name: 'AI 로또 번호 추천',
      shortName: '로또',
      category: 'generator',
      href: '/tools/lotto',
    },
    {
      id: 'last-digit-game',
      name: '랜덤 스톱워치 게임',
      shortName: '랜덤 스톱워치 게임',
      category: 'other',
      href: '/tools/last-digit-game',
    },
    {
      id: 'pomodoro',
      name: '뽀모도로 타이머',
      shortName: '뽀모도로 타이머',
      category: 'utility',
      href: '/tools/pomodoro',
    },
    {
      id: 'home-buying-funds-calculator',
      name: '주택 구입 비용 계산기',
      shortName: '주택 구입 비용 계산기',
      category: 'calculator',
      href: '/tools/home-buying-funds-calculator',
    },
    {
      id: 'pyeong-calculator',
      name: '평수 계산기',
      shortName: '평수 계산기',
      category: 'calculator',
      href: '/tools/pyeong-calculator',
    },
    {
      id: 'rent-conversion-calculator',
      name: '전월세 전환 계산기',
      shortName: '전월세 전환 계산기',
      category: 'calculator',
      href: '/tools/rent-conversion-calculator',
    },
    {
      id: 'mortgage-limit-calculator',
      name: '주담대 한도 계산기',
      shortName: '주담대 한도',
      category: 'calculator',
      href: '/tools/mortgage-limit-calculator',
    },
    {
      id: 'acquisition-tax-calculator',
      name: '취득세 계산기',
      shortName: '취득세 계산기',
      category: 'calculator',
      href: '/tools/acquisition-tax-calculator',
    },
    {
      id: 'brokerage-fee-calculator',
      name: '중개보수 계산기',
      shortName: '중개보수 계산기',
      category: 'calculator',
      href: '/tools/brokerage-fee-calculator',
    },
    {
      id: 'rent-tax-credit-calculator',
      name: '월세 세액공제 계산기',
      shortName: '월세 세액공제 계산기',
      category: 'calculator',
      href: '/tools/rent-tax-credit-calculator',
    },
    {
      id: 'jeonse-guarantee-calculator',
      name: '전세보증보험 계산기',
      shortName: '전세보증보험 계산기',
      category: 'calculator',
      href: '/tools/jeonse-guarantee-calculator',
    },
    {
      id: 'rental-yield-calculator',
      name: '임대수익률 계산기',
      shortName: '임대수익률 계산기',
      category: 'calculator',
      href: '/tools/rental-yield-calculator',
    },
    {
      id: 'purchase-policy-loan-eligibility',
      name: '주택구입 정책대출 조건 확인',
      shortName: '주택구입 정책대출',
      category: 'calculator',
      href: '/tools/purchase-policy-loan-eligibility',
    },
    {
      id: 'jeonse-policy-loan-eligibility',
      name: '전세자금대출 조건 확인',
      shortName: '전세자금대출 조건',
      category: 'calculator',
      href: '/tools/jeonse-policy-loan-eligibility',
    },
    {
      id: 'subscription-score-calculator',
      name: '청약가점 계산기',
      shortName: '청약가점',
      category: 'calculator',
      href: '/tools/subscription-score-calculator',
    },
    {
      id: 'subscription-priority-checker',
      name: '청약 1순위 확인',
      shortName: '청약 1순위',
      category: 'calculator',
      href: '/tools/subscription-priority-checker',
    },
    {
      id: 'gift-tax-calculator',
      name: '증여세 계산기',
      shortName: '증여세',
      category: 'calculator',
      href: '/tools/gift-tax-calculator',
    },
    {
      id: 'inheritance-tax-calculator',
      name: '상속세 계산기',
      shortName: '상속세',
      category: 'calculator',
      href: '/tools/inheritance-tax-calculator',
    },
    {
      id: 'capital-gains-tax-calculator',
      name: '양도소득세 계산기',
      shortName: '양도세',
      category: 'calculator',
      href: '/tools/capital-gains-tax-calculator',
    },
    {
      id: 'holding-tax-calculator',
      name: '보유세 계산기',
      shortName: '보유세',
      category: 'calculator',
      href: '/tools/holding-tax-calculator',
    },
  ]);
});

test('tool metadata는 canonical과 정적 또는 동적 OG 정책을 유지한다', () => {
  const loan = generateToolMetadata('loan-calculator');
  const dsr = generateToolMetadata('dsr-calculator');

  assert.deepEqual(
    {
      title: loan.title,
      canonical: loan.alternates?.canonical,
      openGraphImage: loan.openGraph?.images,
      twitterImage: loan.twitter?.images,
      robots: loan.robots,
    },
    {
      title: {
        default:
          '대출 이자·중도상환수수료 계산기 – 원리금균등·원금균등 월 상환액 계산',
        template: '%s | Zento',
      },
      canonical: 'https://www.zento.kr/tools/loan-calculator',
      openGraphImage: [
        {
          url: 'https://www.zento.kr/api/og/tools/loan-calculator',
          width: 1200,
          height: 630,
          alt: '대출 이자·중도상환수수료 계산기 – 원리금균등·원금균등 월 상환액 계산',
        },
      ],
      twitterImage: ['https://www.zento.kr/api/og/tools/loan-calculator'],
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
    }
  );

  assert.deepEqual(dsr.openGraph?.images, [
    {
      url: 'https://www.zento.kr/api/og/tools/dsr-calculator',
      width: 1200,
      height: 630,
      alt: 'DSR 계산기 – 2026 스트레스 DSR 및 연소득별 주담대·신용대출 한도 계산',
    },
  ]);
  assert.throws(
    () => generateToolMetadata('missing-tool'),
    /Tool configuration not found: missing-tool/
  );
});

test('tool JSON-LD와 breadcrumb는 공개 schema 및 fallback을 유지한다', () => {
  const structuredData = getToolStructuredDataArray('dsr-calculator');
  const application = structuredData.find(
    item => item['@type'] === 'WebApplication'
  );
  const breadcrumb = structuredData.find(
    item => item['@type'] === 'BreadcrumbList'
  );

  assert.deepEqual(
    structuredData.map(item => item['@type']),
    ['WebPage', 'BreadcrumbList', 'WebApplication', 'FAQPage', 'HowTo']
  );
  assert.deepEqual(application, {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'DSR 계산기',
    description:
      '연소득, 보유 대출, 신규 대출 조건을 바탕으로 현재 DSR과 스트레스 DSR, 가능한 신규 대출 한도를 계산해주는 정책형 자기진단 계산기입니다.',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web Browser',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'KRW',
    },
    featureList: [
      '현재 DSR과 스트레스 DSR 동시 계산',
      '보유 대출별 연원금·연이자 자동 계산',
      '주담대·신용대출 신규 시나리오 지원',
      '수도권·지방 스트레스 DSR 분기 반영',
      '가능한 신규 대출 한도 역산',
      '정책 버전 프리셋 구조로 유지보수 용이',
    ],
    url: 'https://www.zento.kr/tools/dsr-calculator',
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
  });
  assert.deepEqual(breadcrumb?.itemListElement, [
    {
      '@type': 'ListItem',
      position: 1,
      name: '홈',
      item: 'https://www.zento.kr/',
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: '도구',
      item: 'https://www.zento.kr/tools',
    },
    {
      '@type': 'ListItem',
      position: 3,
      name: 'DSR 계산기',
      item: undefined,
    },
  ]);

  assert.deepEqual(getToolBreadcrumbItems('loan-calculator'), [
    { name: '도구', url: '/tools' },
    { name: '대출 계산기', url: undefined },
  ]);
  assert.deepEqual(getToolBreadcrumbItems('missing-tool'), [
    { name: '도구', url: '/tools' },
  ]);
  assert.deepEqual(
    getToolStructuredDataBreadcrumbs('lotto', 'stats', '번호 통계'),
    [
      { name: '홈', url: '/' },
      { name: '도구', url: '/tools' },
      { name: 'AI 로또 번호 추천', url: '/tools/lotto' },
      { name: '번호 통계' },
    ]
  );
});
