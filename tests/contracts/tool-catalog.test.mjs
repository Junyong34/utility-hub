import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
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

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url));

const EXPECTED_TOOL_IDS = [
  'loan-calculator',
  'dsr-calculator',
  'savings-calculator',
  'lotto',
  'last-digit-game',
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
  'affordable-home-price-calculator',
  'moving-truck-calculator',
  'jeonse-vs-purchase-calculator',
  'mortgage-refinance-calculator',
  'claw-machine-game',
];

const EXPECTED_MANIFEST_DIGESTS = {
  'loan-calculator':
    'ae04634ae89fed209273d24890afe3e79336228e1d75328c15094160253009b5',
  'dsr-calculator':
    '330aeaee4559e3916e771db2820ea02a610c34de20ccd3480c3a0dce287a7e92',
  'savings-calculator':
    '11fae35081f8be3935c5b1fa4f3e3ef359928e0ea38f9005575fc755a41d476b',
  lotto: '2fd87f1e4b263e6f001ef5731e7e3548be24d7527bedcee34d0205d3ddcbb6a9',
  'last-digit-game':
    '5f1e1c61a9ed2579b4212c7decec99340bc227fca523296bc458e1fefddfa567',
  'home-buying-funds-calculator':
    '7162d9ec370bc55053e8d9e34802ef5dcd0311ce2e9405f0e6bc9317172495a2',
  'pyeong-calculator':
    '6e82cea2e4917244b2ee4721683e513373be75de101a00f7dfec9bb0268d9abf',
  'rent-conversion-calculator':
    '14ebed5359f944e4c084033d061238c3faf3d7ceb4c88426a1283b215577f004',
  'mortgage-limit-calculator':
    'fe18acaa98f4f1f8348e3ed196465474ab31e714b4d7b958e1bedd44fc2c52fb',
  'acquisition-tax-calculator':
    '1a53ab0cf603b8a737fa485c1f9cb0e97c608eebb2f4c17e79ccf4e209a7765e',
  'brokerage-fee-calculator':
    'e04f0a69b05351f34ffbea3762a79c4a26e546c57a0f2f552ecd0dff0a5c9d65',
  'rent-tax-credit-calculator':
    '327aaf853fd8bc60fd8ffc0402fe00f8b88a0a7362cff4a37434f4723c51635b',
  'jeonse-guarantee-calculator':
    'd087ed2cdf3d30f0f1db22906151ff405c0508d6fe192621f905f15457a1f203',
  'rental-yield-calculator':
    '9fb9da607202318bb73572934568b646dfc2d0119e90951f229982c9788b4164',
  'purchase-policy-loan-eligibility':
    '1cdec307f8bec343438e11764f7324c068a7e49c3324648e73a326fe49656247',
  'jeonse-policy-loan-eligibility':
    '09a963a1952cdae0a809dd1fbbf2f35069648f344bdc18ea210407f30696399d',
  'subscription-score-calculator':
    'e822eef9a9667b53f8fc28af2938b27762115e08031f739a05a2fc235c161672',
  'subscription-priority-checker':
    'ef9c0b56d4a1b7108c17abdcfc8f51d60ffa552998062002df1372ca27362a76',
  'gift-tax-calculator':
    '91f9f56ed16ccd565007fc0a2903a4dfa8442b42c9ca96fde20a70b8ef8ab129',
  'inheritance-tax-calculator':
    'fdbfb3f6b9551806437fb6149e6cc0d4b9e20b24a62328ca41c62d64ce8b1832',
  'capital-gains-tax-calculator':
    '59ec341d005ccd30ad885f36efb26026497ffc4efb72e5bcc5b91c2a47f86a6d',
  'holding-tax-calculator':
    '6afd33b4baddd9417e21d3f698fd46c188ffce1294f0bb657fb478bb5a9884c3',
  'affordable-home-price-calculator':
    'fc0e418555c5c0b627dc5ea4468fabad0746dec3358d23715a84fb550ded61e7',
  'moving-truck-calculator':
    '6e371d69eb398371446f4f11a0935d38a091502f7ee6092619f69145a47e8215',
  'jeonse-vs-purchase-calculator':
    '680b9513feed8c160298e156375839132092f413f13ca3a54a36d8ca56d09590',
  'mortgage-refinance-calculator':
    '5d5f523c9e5f0a45edf6d5421db37220848db273acc7c888dd1938757948999b',
  'claw-machine-game':
    '9c20cc34ea256147ddc0cf70908fc1a5870aa62abc5c187bf7a7c983eb84e575',
};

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

test('catalog 등록은 유일한 공개 route와 존재하는 related tool만 가리킨다', () => {
  const ids = TOOL_MANIFESTS.map(manifest => manifest.id);
  const idSet = new Set(ids);

  assert.equal(idSet.size, ids.length);

  for (const manifest of TOOL_MANIFESTS) {
    const pages = ['(site)', '(claw-game)'].filter(group =>
      existsSync(
        path.join(
          REPOSITORY_ROOT,
          'app',
          group,
          'tools',
          manifest.id,
          'page.tsx'
        )
      )
    );
    assert.equal(pages.length, 1, `${manifest.id} 공개 route가 없습니다.`);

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
    {
      id: 'affordable-home-price-calculator',
      name: '살 수 있는 집값 계산기',
      shortName: '살 수 있는 집값 계산기',
      category: 'calculator',
      href: '/tools/affordable-home-price-calculator',
    },
    {
      id: 'moving-truck-calculator',
      name: '3D 이삿짐 톤수 계산기',
      shortName: '이삿짐 톤수 계산기',
      category: 'calculator',
      href: '/tools/moving-truck-calculator',
    },
    {
      id: 'jeonse-vs-purchase-calculator',
      name: '전세와 매매 비용 비교',
      shortName: '전세·매매 비교',
      category: 'calculator',
      href: '/tools/jeonse-vs-purchase-calculator',
    },
    {
      id: 'mortgage-refinance-calculator',
      name: '주담대 갈아타기 계산기',
      shortName: '주담대 갈아타기',
      category: 'calculator',
      href: '/tools/mortgage-refinance-calculator',
    },
    {
      id: 'claw-machine-game',
      name: '인형뽑기 게임',
      shortName: '인형뽑기',
      category: 'other',
      href: '/tools/claw-machine-game',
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

  assert.deepEqual(
    getToolStructuredDataArray('last-digit-game').map(item => item['@type']),
    ['WebPage', 'BreadcrumbList', 'WebApplication', 'HowTo']
  );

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
