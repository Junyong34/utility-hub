import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  Gauge,
  Percent,
  Route,
  Ruler,
  Truck,
  Wallet,
} from 'lucide-react';
import { allowsFixtureScenarioOverride } from '@/config/runtime/verification.server';
import { Breadcrumb, JsonLdMultiple } from '@/components/seo';
import {
  SITE_CONFIG,
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createHomeBuyingMetadataInput } from '@/lib/seo/site-section-seo';
import { ApartmentHeroMap } from '@/modules/apartments/client';
import { getApartmentPilotSummary } from '@/modules/apartments/server';
import {
  HomeHeroCalculator,
  PriceInputJumpButton,
} from '@/modules/home/client';
import {
  ApartmentMapSchematicPreview,
  HomeSearchAndCostSection,
} from '@/modules/home/ui';
import {
  getToolGroupWithTools,
  isValidToolId,
} from '@/modules/tools/catalog/public';
import { ToolGroupCards } from '@/modules/tools/catalog/ui';
import { PyeongQuickCalc } from '@/modules/tools/pyeong-calculator/client';
import { PYEONG_CALCULATOR_PATH } from '@/modules/tools/pyeong-calculator/public';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';
import {
  SectionJumpNav,
  type SectionJumpNavItem,
} from '@/shared/ui/section-jump-nav';
import { ShortcutCard } from '@/shared/ui/shortcut-card';

export const revalidate = 3600;

const PAGE_PATH = '/home-buying';
const PAGE_TITLE = '매매 비용';
const PAGE_DESCRIPTION =
  '단지를 찾아 매수 자금을 계산하거나, 알고 있는 매매가로 취득세·중개보수 부대비용과 필요한 현금, 월 대출 상환액, 평수 환산까지 순서대로 확인해 보세요.';

export const metadata: Metadata = createMetadata(
  createHomeBuyingMetadataInput(SITE_CONFIG.url)
);

const SECTION_ANCHORS: readonly SectionJumpNavItem[] = [
  {
    href: '#price',
    label: '부대비용',
    hint: '취득세·중개보수',
    icon: <Calculator />,
  },
  {
    href: '#cash',
    label: '필요 현금',
    hint: '계약금·잔금·자기자본',
    icon: <Wallet />,
  },
  {
    href: '#repayment',
    label: '월 상환액',
    hint: '금리·기간별 원리금',
    icon: <Gauge />,
  },
  {
    href: '#area',
    label: '평수 환산',
    hint: '전용면적 ㎡ ↔ 평',
    icon: <Ruler />,
  },
];

const PURCHASE_COSTS_GROUP = getToolGroupWithTools('purchase-costs');

interface HomeBuyingPageProps {
  searchParams?: Promise<{ dataset?: string | string[] }>;
}

export default async function HomeBuyingPage({
  searchParams,
}: HomeBuyingPageProps) {
  const allowOverride = allowsFixtureScenarioOverride();
  const resolvedSearchParams =
    allowOverride && searchParams ? await searchParams : undefined;
  const rawDataset = resolvedSearchParams?.dataset;
  const datasetMode = Array.isArray(rawDataset) ? rawDataset[0] : rawDataset;

  const apartmentPilot = await getApartmentPilotSummary(
    datasetMode === 'unavailable'
      ? { forceUnavailable: true }
      : datasetMode === 'sample'
        ? { preferSampleData: true }
        : {}
  );
  const hasMortgageLimitCalculator = isValidToolId('mortgage-limit-calculator');

  const { webPage, breadcrumb } = createPageStructuredData({
    name: PAGE_TITLE,
    path: PAGE_PATH,
    description: PAGE_DESCRIPTION,
    breadcrumbs: [{ name: '홈', url: '/' }, { name: PAGE_TITLE }],
  });

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb]} />
      <PaperPageShell className="pt-4 pb-16 sm:pt-6 sm:pb-24 md:pt-24 xl:pt-28">
        <div className={pageContainerClassName('wide', 'mb-3 sm:mb-4')}>
          <Breadcrumb items={[{ name: PAGE_TITLE }]} />
        </div>

        <section
          className={pageContainerClassName('wide', 'space-y-3 sm:space-y-4')}
        >
          <header className="space-y-1.5">
            <h1 className="text-[1.45rem] leading-tight font-bold tracking-tight text-foreground break-keep sm:text-3xl">
              단지를 찾거나 매매가로 비용부터 확인하세요
            </h1>
            <p className="hidden max-w-[44rem] text-sm leading-relaxed text-muted-foreground break-keep sm:block">
              단지를 고르면 실거래와 자금 계산으로 이어지고, 가격을 알고 있다면
              부대비용 합계와 필요한 현금·상환액을 순서대로 확인할 수 있습니다.
            </p>
          </header>

          <SectionJumpNav
            ariaLabel="매매 계산 바로가기"
            items={SECTION_ANCHORS}
            className="hidden sm:block"
          />

          <HomeSearchAndCostSection
            apartmentPilot={apartmentPilot}
            heroMap={
              apartmentPilot.mapComplexes.length ? (
                <ApartmentHeroMap
                  complexes={apartmentPilot.mapComplexes}
                  fallbackPreview={
                    <ApartmentMapSchematicPreview summary={apartmentPilot} />
                  }
                />
              ) : null
            }
            calculatorSectionId="price"
            mobilePriceShortcut={<PriceInputJumpButton />}
            heroCalculator={
              <HomeHeroCalculator
                hasMortgageLimitCalculator={hasMortgageLimitCalculator}
              />
            }
          />
        </section>

        <div
          className={pageContainerClassName(
            'wide',
            'mt-12 space-y-12 lg:mt-14 lg:space-y-14'
          )}
        >
          <section
            aria-labelledby="home-buying-steps-title"
            className="space-y-4 lg:space-y-5"
          >
            <div className="space-y-1">
              <h2
                id="home-buying-steps-title"
                className="text-xl font-bold tracking-tight text-foreground"
              >
                매매 전 핵심 확인
              </h2>
              <p className="text-sm text-muted-foreground">
                필요한 현금, 대출 상환액, 전용·공급면적까지 계약 전에 순서대로
                확인하세요.
              </p>
            </div>

            <ShortcutCard
              href="/home-buying/guide"
              title="아파트 매수 과정 보기"
              description="예산부터 잔금·이사까지, 언제 어떤 돈이 나가는지"
              icon={<Route />}
            />

            <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
              <Card
                id="cash"
                className="flex h-full min-w-0 scroll-mt-24 flex-col justify-between"
              >
                <CardHeader>
                  <p className="text-xs font-semibold text-primary-text">
                    필요한 현금
                  </p>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Wallet
                      aria-hidden="true"
                      className="size-5 text-primary"
                    />
                    주택 구입 자금 계산기
                  </CardTitle>
                  <CardDescription>
                    위 간편 계산은 취득세·중개보수·채권 등 부대비용 합계만
                    보여줍니다. 계약금·잔금과 보유 자금·대출까지 더한 전체 필요
                    현금은 이 계산기에서 확인하세요.
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-4">
                  <div
                    aria-label="함께 계산하는 비용"
                    className="rounded-lg bg-surface px-3.5 py-2.5 text-xs text-muted-foreground"
                  >
                    <span className="font-semibold text-foreground">
                      함께 계산하는 비용
                    </span>{' '}
                    · 취득세 · 중개보수 · 국민주택채권 · 등기 비용
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button asChild>
                      <Link href="/tools/home-buying-funds-calculator">
                        매매 부대비용과 필요 현금 계산하기
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/tools/affordable-home-price-calculator">
                        예산부터 정하기
                      </Link>
                    </Button>
                    {/* 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */}
                    <a
                      href="/home-buying/apartments/report"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text underline underline-offset-4"
                    >
                      매수 자금 리포트 미리 보기
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </a>
                    <Link
                      href="/tools/jeonse-vs-purchase-calculator"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text underline underline-offset-4"
                    >
                      전세와 매매 비용 비교하기
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>

              <Card
                id="repayment"
                className="flex h-full min-w-0 scroll-mt-24 flex-col justify-between"
              >
                <CardHeader>
                  <p className="text-xs font-semibold text-primary-text">
                    월 상환액
                  </p>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Gauge aria-hidden="true" className="size-5 text-primary" />
                    대출 상환 계산기
                  </CardTitle>
                  <CardDescription>
                    금리·기간·상환 방식별 월 상환액과 총이자를 계산합니다.
                    금리는 직접 입력합니다.
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
                    <span>소득 기준 대출 한도가 먼저 궁금하다면</span>
                    <Link
                      href="/tools/dsr-calculator"
                      className="inline-flex items-center gap-1 font-semibold text-primary-text underline underline-offset-2"
                    >
                      한도가 궁금하면 DSR 계산기
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button asChild>
                      <Link href="/tools/loan-calculator">
                        상환액 계산
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/mortgage-rates">
                        <Percent aria-hidden="true" className="size-4" />
                        현재 금리 보기
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card id="area" className="min-w-0 scroll-mt-24">
              <CardContent className="grid gap-5 pt-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center">
                <div className="min-w-0 space-y-2.5">
                  <p className="text-xs font-semibold text-primary-text">
                    평수 환산
                  </p>
                  <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground">
                    <Ruler aria-hidden="true" className="size-5 text-primary" />
                    평수 바로 계산
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground break-keep">
                    전용면적(㎡)이나 평수를 입력해 59㎡·84㎡ 등 주요 평형을 바로
                    변환해 보세요.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    가이드 ·{' '}
                    <Link
                      href={`${PYEONG_CALCULATOR_PATH}#area-guide`}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      분양 공고의 전용·공급·계약면적, 계산엔 무엇을 쓸까
                    </Link>
                  </p>
                </div>
                <div className="min-w-0 rounded-xl border border-hairline-soft bg-surface/70 p-4 sm:p-5">
                  <PyeongQuickCalc />
                </div>
              </CardContent>
            </Card>
          </section>

          <ToolGroupCards
            group={PURCHASE_COSTS_GROUP}
            headingId="purchase-costs-tools-title"
          />

          <section
            aria-labelledby="after-contract-title"
            className="space-y-4 rounded-2xl border border-hairline-soft bg-surface/70 p-5 sm:p-6"
          >
            <div>
              <h2 id="after-contract-title" className="text-lg font-bold">
                계약했다면, 다음 단계
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                실제 잔금·납부 내역·인테리어 일정은 입주·이사 플래너에
                기록하세요.
              </p>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <ShortcutCard
                href="/tools/move-in-planner"
                title="플래너 시작하기"
                description="잔금·납부·일정을 한곳에"
                icon={<CalendarCheck />}
              />
              <ShortcutCard
                href="/moving"
                title="이사 준비 보기"
                description="계약 이후 이사 전후에 할 일"
                icon={<Truck />}
              />
            </div>
          </section>
        </div>
      </PaperPageShell>
    </>
  );
}
