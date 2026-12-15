import type { Metadata } from 'next';
import { Suspense } from 'react';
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
import { LastDigitGameTool } from '@/modules/tools/last-digit-game/client';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('last-digit-game');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

export const metadata: Metadata = generateToolMetadata('last-digit-game');

export default function LastDigitGamePage() {
  const structuredData = getToolStructuredDataArray('last-digit-game');

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 md:pt-24 xl:pt-28">
          <div
            className={pageContainerClassName('wide', 'space-y-8 pt-2 pb-16')}
          >
            <ToolPageHeader
              currentToolId="last-digit-game"
              breadcrumbItems={getToolBreadcrumbItems('last-digit-game')}
            />

            <section>
              <h1 className="text-3xl font-bold text-foreground">
                랜덤 스톱워치 게임 (Last Digit Game)
              </h1>
              <div className="mt-3 rounded-lg border border-foreground/15 bg-card/80 p-4">
                <p className="text-sm text-muted-foreground">
                  <strong className="font-bold text-foreground">요약</strong>:
                  참여자별 <strong>2회</strong> 기록을 받아{' '}
                  <strong>초(second) 끝자리</strong>를 추출해 점수를 계산하고
                  실시간으로 순위를 비교하는 게임입니다.
                </p>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <li>
                    🟢 <strong className="text-foreground">점수 규칙</strong>:
                    기록1 × 기록2 (각각 초 끝자리 값)
                  </li>
                  <li>
                    🟢 <strong className="text-foreground">정렬 규칙</strong>:
                    점수 높은 순, 동점은 완료 순(시간) 우선
                  </li>
                  <li>
                    🟢 <strong className="text-foreground">완주 조건</strong>:
                    모든 참가자가 2회 측정을 완료
                  </li>
                </ul>
              </div>
            </section>

            <Suspense
              fallback={<div className="text-muted-foreground">로딩 중...</div>}
            >
              <LastDigitGameTool />
            </Suspense>
          </div>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
