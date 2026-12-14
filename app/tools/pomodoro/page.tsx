import type { Metadata } from 'next';
import { Suspense } from 'react';
import { JsonLdMultiple } from '@/components/seo';
import { PomodoroTool } from '@/components/tools/pomodoro';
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
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('pomodoro');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('pomodoro');

export default function PomodoroPage() {
  const structuredData = getToolStructuredDataArray('pomodoro');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 md:pt-24 xl:pt-28">
          <div
            className={pageContainerClassName('wide', 'space-y-8 pt-2 pb-16')}
          >
            <ToolPageHeader
              currentToolId="pomodoro"
              breadcrumbItems={getToolBreadcrumbItems('pomodoro')}
            />

            <section className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                뽀모도로 타이머
              </h1>
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
                설정 때문에 흐름이 끊기지 않도록 Quick Start와 Task Mode를 한
                화면에 담았습니다. 브라우저에서 바로 시작하고, 새로고침 후에도
                진행 중 타이머를 복구할 수 있습니다.
              </p>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <PomodoroTool />
            </Suspense>
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
