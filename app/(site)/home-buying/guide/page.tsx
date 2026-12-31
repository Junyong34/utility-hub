import type { Metadata } from 'next';

import { Breadcrumb, JsonLdMultiple } from '@/components/seo';
import {
  SITE_CONFIG,
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createPurchaseGuideMetadataInput } from '@/lib/seo/site-section-seo';
import { PurchaseJourney } from '@/modules/purchase-journey/client';
import { FloatingShareButton } from '@/shared/client/floating-share-button';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

const PAGE_PATH = '/home-buying/guide';
const PAGE_TITLE = '아파트 매수 과정';
const METADATA_INPUT = createPurchaseGuideMetadataInput(SITE_CONFIG.url);

export const metadata: Metadata = createMetadata(METADATA_INPUT);

export default function PurchaseGuidePage() {
  const { webPage, breadcrumb } = createPageStructuredData({
    name: PAGE_TITLE,
    path: PAGE_PATH,
    description: METADATA_INPUT.description,
    breadcrumbs: [
      { name: '홈', url: '/' },
      { name: '매매 비용', url: '/home-buying' },
      { name: PAGE_TITLE },
    ],
  });

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb]} />
      <PaperPageShell variant="calm" className="pb-16 sm:pb-24 md:pt-22">
        <PurchaseJourney
          breadcrumb={
            <div className="flex items-center justify-between gap-3">
              <Breadcrumb
                items={[
                  { name: '매매 비용', url: '/home-buying' },
                  { name: PAGE_TITLE },
                ]}
              />
              {/* 버튼 높이만큼 첫 화면의 계산기가 밀리지 않게 위아래 여백에 겹친다. */}
              <FloatingShareButton
                toolbar
                className="-my-3 short-desktop:-mt-1 short-desktop:-mb-5"
              />
            </div>
          }
        />
      </PaperPageShell>
    </>
  );
}
