import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import { SITE_CONFIG } from '@/config/site';
import {
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createPurchaseReportMetadataInput } from '@/lib/seo/site-section-seo';
import { PurchaseReportWorkspace } from '@/modules/purchase-report/client';

const PAGE_PATH = '/home-buying/apartments/report';
const REPORT_METADATA = createPurchaseReportMetadataInput(SITE_CONFIG.url);

export const metadata: Metadata = createMetadata(REPORT_METADATA);

export default function PurchaseReportPage() {
  const { webPage, breadcrumb } = createPageStructuredData({
    name: '아파트 매수 자금 리포트',
    path: PAGE_PATH,
    description: REPORT_METADATA.description,
    breadcrumbs: [
      { name: '홈', url: '/' },
      { name: '매매 준비', url: '/home-buying' },
      { name: '아파트 단지 탐색', url: '/home-buying/apartments' },
      { name: '매수 자금 리포트' },
    ],
  });

  const webApplication = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Zento 아파트 매수 자금 리포트',
    description: REPORT_METADATA.description,
    url: `${SITE_CONFIG.url}${PAGE_PATH}`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web Browser',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'KRW',
    },
    featureList: [
      '계약·중도금·잔금·입주 자금 일정표',
      'LTV·DSR·수도권 총액 상한 주담대 한도 추정',
      '기본·보수적·위기 시나리오별 월 현금흐름 비교',
      '브라우저 내부 계산 및 인쇄용 리포트',
    ],
  };

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb, webApplication]} />
      <PurchaseReportWorkspace />
    </>
  );
}
