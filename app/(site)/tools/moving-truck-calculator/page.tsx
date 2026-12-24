import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import {
  ToolCatalogProvider,
  ToolPageHeader,
} from '@/modules/tools/catalog/client';
import {
  getToolBreadcrumbItems,
  listToolNavigationItems,
} from '@/modules/tools/catalog/public';
import {
  assertToolStructuredData,
  generateToolMetadata,
  getToolStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { MovingTruckCalculator } from '@/modules/tools/moving-truck-calculator/client';
import { MovingTruckGuide } from '@/modules/tools/moving-truck-calculator/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('moving-truck-calculator');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata(
  'moving-truck-calculator'
);

export default function MovingTruckCalculatorPage() {
  const structuredData = getToolStructuredDataArray('moving-truck-calculator');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 md:pt-24">
          <div
            className={pageContainerClassName(
              'wide',
              'space-y-6 pt-2 pb-6 lg:space-y-3 lg:pt-0 lg:pb-3'
            )}
          >
            <ToolPageHeader
              currentToolId="moving-truck-calculator"
              breadcrumbItems={getToolBreadcrumbItems(
                'moving-truck-calculator'
              )}
              className="lg:pb-2"
              shareCopyLinkLabel="계산기 링크 복사"
            />

            <section>
              <h1 className="text-2xl font-bold text-foreground">
                3D 이삿짐 톤수 계산기
              </h1>
              <p className="mt-1 text-body-sm break-keep text-muted-foreground">
                옮길 가구와 가전, 박스를 고르면 짐의 부피를 계산하고 트럭에
                배치해 봐요. 짐을 줄였을 때 결과가 어떻게 달라지는지도 비교할 수
                있어요.
              </p>
            </section>
          </div>
          <div className={pageContainerClassName('workspace', 'pb-12')}>
            <MovingTruckCalculator />
          </div>
          <div className={pageContainerClassName('wide', 'pb-16')}>
            <MovingTruckGuide />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
