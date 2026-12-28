import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ClipboardList, ExternalLink } from 'lucide-react';

import { Breadcrumb, JsonLdMultiple } from '@/components/seo';
import {
  SITE_CONFIG,
  createHowToSchema,
  createPageStructuredData,
  generateMetadata as createMetadata,
} from '@/lib/seo';
import { createMovingMetadataInput } from '@/lib/seo/site-section-seo';
import {
  getToolGroupWithTools,
  isValidToolId,
} from '@/modules/tools/catalog/public';
import { ToolGroupCards } from '@/modules/tools/catalog/ui';
import {
  MOVING_CHECKLIST_STAGES,
  type ChecklistStageId,
  type ChecklistTemplateStage,
} from '@/modules/tools/move-in-planner/public';
import { Button } from '@/shared/ui/button';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';

const PAGE_PATH = '/moving';
const PAGE_TITLE = '입주·이사 준비';
const PAGE_DESCRIPTION =
  '계약 전부터 잔금·입주 준비, 이사 당일, 전입신고까지 이사할 때 해야 할 일을 4단계로 정리했습니다. 단계별 체크리스트와 공식 신청 경로를 확인하세요.';
const PLANNER_PATH = '/tools/move-in-planner';
/** 아래 공식 안내 링크를 마지막으로 확인한 날 */
const OFFICIAL_LINKS_CHECKED_ON = '2026.12.10';
const RENTING_GROUP = getToolGroupWithTools('renting');
const HAS_BROKERAGE_CALCULATOR = isValidToolId('brokerage-fee-calculator');

interface OfficialLink {
  href: string;
  label: string;
  description: string;
}

interface InternalLink {
  href: string;
  label: string;
}

const STAGE_LINKS: Record<
  ChecklistStageId,
  { official: OfficialLink[]; internal: InternalLink[] }
> = {
  'before-contract': {
    official: [
      {
        href: 'https://rtms.molit.go.kr/',
        label: '국토교통부 부동산거래관리시스템',
        description:
          '부동산 거래 신고(계약일로부터 30일 이내)와 부동산거래계약 신고필증 출력. 신고필증은 잔금 후 소유권이전등기를 신청할 때 씁니다.',
      },
    ],
    internal: [
      {
        href: '/tools/home-buying-funds-calculator',
        label: '필요한 현금 계산 (주택 구입 자금 계산기)',
      },
      {
        href: '/tools/moving-truck-calculator',
        label: '이삿짐 양 가늠하기 (이삿짐 톤수 계산기)',
      },
    ],
  },
  prepare: {
    official: [
      {
        href: 'https://m.easylaw.go.kr/MOB/CsmInfoRetrieve.laf?ccfNo=4&cciNo=1&cnpClsNo=1&csmSeq=649',
        label: '법제처 찾기쉬운 생활법령 · 소유권이전등기 안내',
        description: '잔금을 치른 뒤 소유권이전등기 절차와 서류',
      },
    ],
    internal: [
      {
        href: `${PLANNER_PATH}/balance`,
        label: '잔금·대출 실행일 납부 내역 정리 (플래너)',
      },
      {
        href: '/tools/moving-truck-calculator',
        label: '옮길 짐과 두고 갈 짐 비교 (이삿짐 톤수 계산기)',
      },
    ],
  },
  'moving-day': {
    official: [],
    internal: [
      { href: `${PLANNER_PATH}/print`, label: '당일 확인표 인쇄 (플래너)' },
    ],
  },
  'after-move': {
    official: [
      {
        href: 'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=13100000016&HighCtgCD=A01010&tp_seq=01',
        label: '정부24 전입신고',
        description: '온라인 전입신고 신청과 처리 기관 안내',
      },
    ],
    internal: [],
  },
};

export const metadata: Metadata = createMetadata(
  createMovingMetadataInput(SITE_CONFIG.url)
);

function StageItems({ stage }: { stage: ChecklistTemplateStage }) {
  return (
    <ul className="flex flex-col divide-y divide-hairline-soft">
      {stage.items.map(item => (
        <li key={item.id} className="flex items-start gap-3 py-2.5 text-sm">
          <span
            aria-hidden="true"
            className="mt-1 size-3.5 shrink-0 rounded-[3px] border border-hairline-strong"
          />
          <span>
            {item.label}
            {item.note ? (
              <span className="ml-1 text-xs text-muted-foreground">
                ({item.note})
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function StageLinks({ stageId }: { stageId: ChecklistStageId }) {
  const { official, internal } = STAGE_LINKS[stageId];

  if (official.length === 0 && internal.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-hairline-soft pt-3">
      {official.map(link => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-start gap-2 text-sm"
        >
          <ExternalLink
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          <span>
            <span className="font-semibold text-primary-text group-hover:underline">
              {link.label}
            </span>
            <span className="block text-xs text-muted-foreground">
              {link.description}
            </span>
          </span>
        </a>
      ))}
      {internal.map(link => (
        <Link
          key={link.href}
          href={link.href}
          className="inline-flex items-center gap-1 text-sm font-medium hover:text-primary-text hover:underline"
        >
          {link.label}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      ))}
    </div>
  );
}

export default function MovingGuidePage() {
  const { webPage, breadcrumb } = createPageStructuredData({
    name: PAGE_TITLE,
    path: PAGE_PATH,
    description: PAGE_DESCRIPTION,
    breadcrumbs: [{ name: '홈', url: '/' }, { name: PAGE_TITLE }],
  });
  const howToSchema = createHowToSchema({
    name: '계약부터 전입신고까지 입주·이사 준비 4단계',
    description: PAGE_DESCRIPTION,
    steps: MOVING_CHECKLIST_STAGES.map(stage => ({
      name: `${stage.order}. ${stage.title}`,
      text: stage.items.map(item => item.label).join(', '),
      url: `${SITE_CONFIG.url}${PAGE_PATH}#stage-${stage.id}`,
    })),
  });

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb, howToSchema]} />
      <PaperPageShell className="pt-4 pb-16 sm:pt-6 sm:pb-24 md:pt-24 xl:pt-28">
        <div className={pageContainerClassName('wide', 'mb-3 sm:mb-4')}>
          <Breadcrumb items={[{ name: PAGE_TITLE }]} />
        </div>
        <div
          className={pageContainerClassName('wide', 'space-y-10 lg:space-y-12')}
        >
          <header className="space-y-3">
            <h1 className="text-[1.45rem] leading-tight font-bold tracking-tight text-foreground break-keep sm:text-3xl">
              계약부터 전입신고까지 4단계로 정리했어요
            </h1>
            <p className="max-w-[44rem] text-sm leading-relaxed text-muted-foreground sm:text-base">
              단계별 할 일과 공식 신청 경로를 확인하세요.
            </p>
            <nav aria-label="이사 준비 단계">
              <ol className="flex flex-wrap gap-2">
                {MOVING_CHECKLIST_STAGES.map(stage => (
                  <li key={stage.id}>
                    <a
                      href={`#stage-${stage.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-soft bg-card px-4 text-sm font-medium hover:border-primary/40"
                    >
                      <span className="text-primary-text">{stage.order}</span>
                      {stage.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </header>

          <section
            aria-labelledby="planner-cta-title"
            className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-cream-soft p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div className="space-y-1.5">
              <h2
                id="planner-cta-title"
                className="flex items-center gap-2 text-lg font-bold"
              >
                <ClipboardList
                  aria-hidden="true"
                  className="size-5 text-primary"
                />
                내 일정과 비용을 직접 관리하려면
              </h2>
              <p className="text-sm text-muted-foreground">
                잔금·납부 내역·인테리어 일정·부대비용을 입력하고 한 장으로
                인쇄합니다. 입력값은 이 기기에만 저장돼요.
              </p>
            </div>
            <Button asChild className="w-full shrink-0 sm:w-auto">
              <Link href={PLANNER_PATH}>
                입주·이사 플래너 열기
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </section>

          <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
            {MOVING_CHECKLIST_STAGES.map(stage => {
              const collapsible = stage.items.length > 6;
              const meta = [stage.period, `${stage.items.length}개 항목`]
                .filter(Boolean)
                .join(' · ');

              return (
                <section
                  key={stage.id}
                  id={`stage-${stage.id}`}
                  aria-labelledby={`stage-${stage.id}-title`}
                  className="min-w-0 scroll-mt-24 rounded-xl border border-hairline-soft bg-card px-5 py-5"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2
                      id={`stage-${stage.id}-title`}
                      className="text-lg font-bold"
                    >
                      {stage.order}. {stage.title}
                    </h2>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {meta}
                    </span>
                  </div>
                  {collapsible ? (
                    <details className="group mt-2">
                      <summary className="cursor-pointer list-none text-sm text-muted-foreground marker:hidden">
                        {stage.items
                          .slice(0, 5)
                          .map(item => item.label)
                          .join(', ')}
                        …{' '}
                        <span className="font-semibold text-primary-text group-open:hidden">
                          {stage.items.length}개 모두 보기
                        </span>
                      </summary>
                      <div className="mt-2">
                        <StageItems stage={stage} />
                      </div>
                    </details>
                  ) : (
                    <div className="mt-2">
                      <StageItems stage={stage} />
                    </div>
                  )}
                  <StageLinks stageId={stage.id} />
                </section>
              );
            })}
          </div>

          <ToolGroupCards
            group={RENTING_GROUP}
            headingId="renting-tools-title"
            extraChip={
              HAS_BROKERAGE_CALCULATOR
                ? {
                    href: '/tools/brokerage-fee-calculator',
                    label: '전세·월세 중개보수',
                  }
                : null
            }
          />

          <p className="rounded-md bg-surface px-4 py-3 text-xs text-muted-foreground">
            공식 안내 링크는 {OFFICIAL_LINKS_CHECKED_ON} 기준으로 확인했습니다.
            행정 절차의 적용 대상·기한·필요 서류는 바뀔 수 있으니 신청 전에 각
            기관의 공식 안내 원문을 확인하세요.
          </p>
        </div>
      </PaperPageShell>
    </>
  );
}
