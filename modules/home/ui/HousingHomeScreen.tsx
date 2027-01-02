import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, ChevronRightIcon } from 'lucide-react';
import { getToolIcon } from '@/modules/tools/catalog/ui';
import { pageContainerClassName } from '@/shared/ui/page-container';

import type { HomeGuideItem } from '../domain/home-content.ts';
import { HomeGuidesSection } from './HomeGuidesSection.tsx';

export interface HomeMoreToolItem {
  id: string;
  name: string;
  href: string;
  iconName: string;
}

export interface HousingHomeScreenProps {
  /** 히어로 글자 뒤에 까는 장식 배경 (client 컴포넌트) */
  heroBackdrop?: ReactNode;
  /** 브라우저 저장소를 읽는 한 줄 "이어서 하기" 요약 바 (client 컴포넌트) */
  plannerResume?: ReactNode;
  /** 매수 과정 여섯 단계 히어로 (client 컴포넌트) */
  journey: ReactNode;
  /** 아파트 찾기 ↔ 매매 비용 연동 영역 (client 컴포넌트) */
  apartmentsAndCost: ReactNode;
  /** 대출·공시 금리 미리보기 (client 컴포넌트) */
  loanSection: ReactNode;
  /** 입주·이사 짐 선택·3D 미리보기 (client 컴포넌트) */
  movingSection: ReactNode;
  /** 하단 "더 많은 계산기" 4종 */
  moreTools: HomeMoreToolItem[];
  /** 하단 "읽어볼 가이드" 2건 */
  guides: HomeGuideItem[];
}

/** 젠토 메인 화면 — 매수 순서부터 이사까지 */
export function HousingHomeScreen({
  heroBackdrop,
  plannerResume,
  journey,
  apartmentsAndCost,
  loanSection,
  movingSection,
  moreTools,
  guides,
}: HousingHomeScreenProps) {
  return (
    <div className="pb-24 md:pb-0">
      {/* 1. 매수 순서 히어로 */}
      <section className="relative overflow-x-clip bg-[linear-gradient(180deg,var(--cream-soft)_0%,var(--canvas)_100%)] pt-3 pb-8 sm:pt-5 sm:pb-12 md:pt-24 md:pb-14 xl:pt-28">
        {heroBackdrop}
        <div
          className={pageContainerClassName('wide', 'space-y-3 sm:space-y-4')}
        >
          {plannerResume ? (
            <div className="relative z-10">{plannerResume}</div>
          ) : null}

          <header className="relative z-10 space-y-1.5 pt-1 text-center sm:space-y-2 sm:pt-2">
            <h1
              id="home-hero-title"
              className="text-[1.6rem] leading-[1.2] font-bold tracking-tight text-foreground break-keep sm:text-4xl lg:text-[2.75rem]"
            >
              집 살 때 드는 돈,
              <br className="sm:hidden" />{' '}
              <span className="rounded-xl bg-canvas/85 px-2 text-primary-text">
                순서대로
              </span>{' '}
              계산하세요
            </h1>
            <p className="text-xs leading-relaxed font-medium text-foreground break-keep sm:text-base">
              지금 단계에 맞는 계산기를 찾아보세요.
            </p>
          </header>

          {journey}
        </div>
      </section>

      {/* 2. 아파트 찾기 & 3. 매매 비용 (불가 상태에서는 매매 비용이 먼저) */}
      {apartmentsAndCost}

      {/* 4. 대출과 금리 */}
      <section
        id="home-section-loan"
        tabIndex={-1}
        aria-labelledby="home-loan-title"
        className="scroll-mt-20 bg-canvas py-12 outline-none sm:py-16 lg:py-20"
      >
        <div className={pageContainerClassName('wide')}>{loanSection}</div>
      </section>

      {/* 5. 입주·이사 */}
      <section
        id="home-section-moving"
        tabIndex={-1}
        aria-labelledby="home-moving-title"
        className="scroll-mt-20 bg-surface/75 py-12 outline-none sm:py-16 lg:py-20"
      >
        <div className={pageContainerClassName('wide')}>{movingSection}</div>
      </section>

      {/* 6. 더 많은 계산기와 가이드 */}
      <div className="bg-canvas py-12 sm:py-16 lg:py-20">
        <div
          className={pageContainerClassName('wide', 'space-y-12 sm:space-y-14')}
        >
          {moreTools.length > 0 ? (
            <section
              id="home-section-tools"
              tabIndex={-1}
              aria-labelledby="home-more-tools-title"
              className="scroll-mt-20 space-y-4 outline-none"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2
                  id="home-more-tools-title"
                  className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  더 많은 계산기
                </h2>
                <Link
                  href="/tools"
                  className="group inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  전체 도구
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </div>

              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
                {moreTools.map(tool => {
                  const Icon = getToolIcon(tool.iconName);
                  return (
                    <li key={tool.id}>
                      <Link
                        href={tool.href}
                        className="group flex min-h-14 items-center gap-2.5 rounded-2xl border border-hairline bg-card px-3.5 py-3 shadow-subtle transition-[border-color,background-color] duration-150 hover:border-primary/45 hover:bg-cream-soft/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:px-4"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cream-soft text-primary-text dark:bg-cream/35">
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                          {tool.name}
                        </span>
                        <ChevronRightIcon
                          aria-hidden="true"
                          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-text"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <HomeGuidesSection guides={guides} />
        </div>
      </div>
    </div>
  );
}
