import type { Metadata } from 'next';
import { JsonLdMultiple } from '@/components/seo';
import { ToolsPageClient } from '@/modules/tools/catalog/client';
import {
  isValidToolId,
  listToolsPageGroups,
} from '@/modules/tools/catalog/public';
import {
  generateToolsMainMetadata,
  getToolsMainStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

/**
 * Tools 메인 페이지 메타데이터
 */
export const metadata: Metadata = generateToolsMainMetadata();

/**
 * TOOL_GROUPS → ToolGroupWithTools 변환 (서버 사이드)
 * icon 컴포넌트(함수)는 Client 경계를 넘길 수 없으므로 iconName(문자열)만 전달
 */
const TOOL_GROUPS_WITH_TOOLS = listToolsPageGroups();
const HAS_BROKERAGE_CALCULATOR = isValidToolId('brokerage-fee-calculator');

/**
 * Tools 메인 페이지
 */
export default function ToolsPage() {
  const structuredData = getToolsMainStructuredDataArray();

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <PaperPageShell className="pt-10 md:pt-24 xl:pt-32">
        <ToolsPageClient
          groups={TOOL_GROUPS_WITH_TOOLS}
          hasBrokerageCalculator={HAS_BROKERAGE_CALCULATOR}
        />
      </PaperPageShell>
    </>
  );
}
