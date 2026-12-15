import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  Gauge,
  Percent,
  Ruler,
  Truck,
  Wallet,
} from 'lucide-react';
import { Breadcrumb, JsonLdMultiple } from '@/components/seo';
import {
  SITE_CONFIG,
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createHomeBuyingMetadataInput } from '@/lib/seo/site-section-seo';
import { getToolGroupWithTools } from '@/modules/tools/catalog/public';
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
import { ShortcutCard } from '@/shared/ui/shortcut-card';

const PAGE_PATH = '/home-buying';
const PAGE_TITLE = '매매 준비';
const PAGE_DESCRIPTION =
  '집을 사기 전에 확인할 세 가지를 순서대로 정리했습니다. 평수(면적)를 맞추고, 필요한 현금과 매달 갚을 대출 상환액을 계산해 보세요.';

export const metadata: Metadata = createMetadata(
  createHomeBuyingMetadataInput(SITE_CONFIG.url)
);

const STEP_ANCHORS = [
  { href: '#area', label: '① 면적' },
  { href: '#cash', label: '② 현금' },
  { href: '#repayment', label: '③ 상환액' },
];

const PURCHASE_COST_ITEMS = ['취득세', '중개보수', '등기 비용'];
const PURCHASE_COSTS_GROUP = getToolGroupWithTools('purchase-costs');

export default function HomeBuyingPage() {
  const { webPage, breadcrumb } = createPageStructuredData({
    name: PAGE_TITLE,
    path: PAGE_PATH,
    description: PAGE_DESCRIPTION,
    breadcrumbs: [{ name: '홈', url: '/' }, { name: PAGE_TITLE }],
  });

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb]} />
      <PaperPageShell>
        <div
          className={pageContainerClassName(
            'narrow',
            'space-y-8 pt-10 pb-16 sm:pb-24 md:pt-24 xl:pt-32'
          )}
        >
          <header className="space-y-3">
            <Breadcrumb items={[{ name: PAGE_TITLE }]} />
            <h1 className="text-3xl font-bold text-foreground">
              계약 전에 확인할 세 가지
            </h1>
            <p className="text-muted-foreground">
              면적을 맞추고, 필요한 현금과 매달 갚을 돈을 계산합니다.
            </p>
            <nav aria-label="매매 준비 단계">
              <ol className="flex flex-wrap gap-2">
                {STEP_ANCHORS.map(step => (
                  <li key={step.href}>
                    <a
                      href={step.href}
                      className="inline-flex h-9 items-center rounded-full border border-hairline-soft bg-card px-4 text-sm font-medium hover:border-primary/40"
                    >
                      {step.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </header>

          <Card id="area" className="scroll-mt-24">
            <CardHeader>
              <p className="text-xs font-semibold text-primary">① 면적</p>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Ruler aria-hidden="true" className="size-5 text-primary" />
                평수 바로 계산
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <PyeongQuickCalc />
              <p className="text-sm text-muted-foreground">
                가이드 ·{' '}
                <Link
                  href={`${PYEONG_CALCULATOR_PATH}#area-guide`}
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  분양 공고의 전용·공급·계약면적, 계산엔 무엇을 쓸까
                </Link>
              </p>
            </CardContent>
          </Card>

          <Card id="cash" className="scroll-mt-24">
            <CardHeader>
              <p className="text-xs font-semibold text-primary">
                ② 필요한 현금
              </p>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Wallet aria-hidden="true" className="size-5 text-primary" />
                주택 구입 자금 계산기
              </CardTitle>
              <CardDescription>
                매매가·대출·보유 자금에 취득세·중개보수·등기 비용까지 더해
                부족한 금액을 봅니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul
                className="flex flex-wrap gap-2"
                aria-label="함께 계산하는 비용"
              >
                {PURCHASE_COST_ITEMS.map(item => (
                  <li
                    key={item}
                    className="rounded-full bg-cream px-3 py-1 text-xs font-medium"
                  >
                    {item}
                  </li>
                ))}
              </ul>
              <Button asChild>
                <Link href="/tools/home-buying-funds-calculator">
                  필요한 현금 계산하기
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card id="repayment" className="scroll-mt-24">
            <CardHeader>
              <p className="text-xs font-semibold text-primary">③ 월 상환액</p>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Gauge aria-hidden="true" className="size-5 text-primary" />
                대출 상환 계산기
              </CardTitle>
              <CardDescription>
                금리·기간·상환 방식별 월 상환액과 총이자를 계산합니다. 금리는
                직접 입력합니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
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
              <Link
                href="/tools/dsr-calculator"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                한도가 궁금하면 DSR 계산기
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </CardContent>
          </Card>

          <ToolGroupCards
            group={PURCHASE_COSTS_GROUP}
            headingId="purchase-costs-tools-title"
          />

          <section
            aria-labelledby="after-contract-title"
            className="space-y-3 rounded-lg border border-hairline-soft bg-surface px-5 py-5"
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
            <div className="grid gap-3 sm:grid-cols-2">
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
