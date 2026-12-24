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
        <PaperPageShell
          variant="calm"
          className="group/truck pt-6 md:pt-24 has-[[data-truck-expanded]]:pt-0"
        >
          <div
            className={pageContainerClassName(
              'workspace',
              'pt-2 pb-6 group-has-[[data-truck-expanded]]/truck:hidden lg:pt-0 lg:pb-3'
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
          </div>
          <MovingTruckCalculator />
          <div
            className={pageContainerClassName(
              'wide',
              'pb-16 group-has-[[data-truck-expanded]]/truck:hidden'
            )}
          >
            <MovingTruckGuide />
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
