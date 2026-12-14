import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import { BenefitsHub } from '@/components/benefits/BenefitsHub';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';
import {
  SITE_CONFIG,
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createBenefitsMetadataInput } from '@/lib/seo/site-section-seo';

export const metadata: Metadata = createMetadata(
  createBenefitsMetadataInput(SITE_CONFIG.url)
);

export default function BenefitsPage() {
  const { webPage, breadcrumb } = createPageStructuredData({
    name: '생활·육아·주거 혜택·지원금',
    path: '/benefits',
    description:
      '부모급여·아동수당·지역 돌봄 지원금부터 신생아 특례·디딤돌·버팀목 정책대출, 월세 세액공제·생애최초 취득세 감면까지 공식 출처와 기준일 중심으로 정리한 혜택 안내입니다.',
    breadcrumbs: [{ name: '홈', url: '/' }, { name: '혜택·지원금' }],
  });

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb]} />
      <PaperPageShell>
        <div
          className={pageContainerClassName(
            'wide',
            'pt-10 pb-16 sm:pb-24 md:pt-24 xl:pt-32'
          )}
        >
          <BenefitsHub />
        </div>
      </PaperPageShell>
    </>
  );
}
