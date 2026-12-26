import { PUBLIC_ENV } from './env/public.ts';

export const SITE_CONFIG = {
  name: 'Zento',
  title: 'Zento - 집 살 때 드는 돈, 순서대로 계산하세요',
  description:
    '평수·필요한 현금·월 상환액 계산부터 주택담보대출 금리 정보, 잔금·납부 내역·이사 일정 준비까지. 집을 사고 옮기는 데 드는 주거·생활비를 순서대로 정리합니다.',
  url: PUBLIC_ENV.siteUrl,
  ogImage: '/og-images/home-og-image.webp',
  locale: 'ko_KR',
  author: 'Zento',
  social: {},
} as const;

export const SITE_VERIFICATION_CONFIG = {
  naver: '02fee2c3f11fc3e1adf2520de92918a360a75556',
  google: PUBLIC_ENV.googleSiteVerification,
} as const;

export const WEB_ANALYTICS_CONFIG = {
  googleTagId: 'G-KG82C2B3TH',
  /** GA를 실행할 유일한 호스트. 환경 변수로 바뀌는 `SITE_CONFIG.url`과 따로 둔다. */
  productionHost: 'www.zento.kr',
} as const;

export const SHARE_COPY_CONFIG = {
  defaultTitle: 'Zento - 주거·생활비 계산과 입주·이사 준비',
  defaultDescription:
    '면적·주택 구입 비용 계산, 주택담보대출 금리 정보, 잔금·이사 준비 순서를 한곳에서 확인하세요.',
  blogDescription:
    '비용과 절차를 비교표와 체크리스트로 정리한 생활 가이드를 모았습니다.',
  toolsDescription:
    '평수, 필요한 현금, 대출 상환액처럼 집을 살 때 필요한 계산 도구를 모았습니다.',
} as const;
