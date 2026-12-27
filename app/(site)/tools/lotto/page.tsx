import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LottoGenerator } from '@/components/lotto/LottoGenerator';
import { LottoContentSection } from '@/components/lotto/LottoContentSection';
import { LottoDisclaimer } from '@/components/lotto/LottoDisclaimer';
import { LottoFAQ } from '@/components/lotto/LottoFAQ';
import { LottoInfoPanel } from '@/components/lotto/LottoInfoPanel';
import { JsonLdMultiple } from '@/components/seo';
import {
  ToolCatalogProvider,
  ToolPageHeader,
} from '@/modules/tools/catalog/client';
import {
  getToolBreadcrumbItems,
  getToolConfig,
  listToolNavigationItems,
} from '@/modules/tools/catalog/public';
import {
  assertToolStructuredData,
  generateToolMetadata,
  getToolStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { getLatestLottoRoundResult } from '@/lib/lotto/round-data';
import { JangbolCallout } from '@/shared/ui/jangbol-callout';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

assertToolStructuredData('lotto');
const TOOL_NAVIGATION_ITEMS = listToolNavigationItems();

/**
 * 로또 페이지 메타데이터
 * lib/tools에서 자동 생성
 */
export const metadata: Metadata = generateToolMetadata('lotto');

/**
 * 로또 번호 생성 페이지 (CSR)
 * 클라이언트에서 인터랙티브한 번호 생성 기능 제공
 * SEO: SoftwareApplication, FAQ, HowTo 스키마 적용
 */
export default function LottoPage() {
  // 구조화 데이터(WebPage, Breadcrumb, SoftwareApplication, FAQ, HowTo) 모음
  const structuredData = getToolStructuredDataArray('lotto');
  // 헤더/사이드바/FAQ에서 재사용되는 최신 회차 메타
  const latestRound = getLatestLottoRoundResult();
  // 툴 메타 기반으로 FAQ 데이터 로딩
  const lottoConfig = getToolConfig('lotto');
  const faqItems = lottoConfig?.faq ?? [];

  return (
    <>
      <JsonLdMultiple data={structuredData} />
      <ToolCatalogProvider items={TOOL_NAVIGATION_ITEMS}>
        <PaperPageShell variant="calm" className="pt-6 md:pt-24 xl:pt-28">
          {/* 메인 콘텐츠 */}
          <div
            className={pageContainerClassName('wide', 'space-y-8 pt-2 pb-12')}
          >
            <ToolPageHeader
              currentToolId="lotto"
              breadcrumbItems={getToolBreadcrumbItems('lotto')}
            />

            <header className="space-y-1">
              <h1 className="text-3xl font-bold text-foreground">
                AI 로또 번호 추천
              </h1>
              <p className="text-muted-foreground">
                역대 당첨 통계 기반 AI 가중 추천과 랜덤·날짜·MBTI·행운 번호
                방식으로 로또 번호를 무료로 생성해 보세요.
              </p>
            </header>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              {/* 좌측: 생성기 (클라이언트 컴포넌트) */}
              <div className="lg:col-span-2">
                <Suspense
                  fallback={<div className="min-h-[720px]" aria-hidden />}
                >
                  <LottoGenerator />
                </Suspense>
              </div>

              {/* 우측: 안내 정보 */}
              <LottoInfoPanel latestRound={latestRound?.round} />
            </div>

            <div className="mt-12 space-y-10">
              <JangbolCallout
                variant="seasonal-calendar"
                utmContent="lotto_main"
              />
              <LottoContentSection
                latestRound={latestRound?.round}
                latestDrawDate={latestRound?.drawDate}
              />
              <LottoFAQ items={faqItems} />
              <LottoDisclaimer />
            </div>
          </div>

          {/* 푸터 */}
          <footer className="mt-16 border-t border-hairline-soft bg-card/80">
            <LottoDisclaimer variant="banner" />
            <div className={pageContainerClassName('wide', 'py-8')}>
              <p className="text-center text-muted-foreground text-sm">
                © Zento. 비교와 계산으로 생활의 결정을 돕습니다.
              </p>
            </div>
          </footer>
        </PaperPageShell>
      </ToolCatalogProvider>
    </>
  );
}
