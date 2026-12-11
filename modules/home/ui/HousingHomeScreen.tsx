import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  KeyRoundIcon,
  PercentIcon,
  TruckIcon,
  WalletIcon,
} from 'lucide-react';

import { Button } from '@/shared/ui/button';

import {
  HOME_HERO_TRUST_SIGNALS,
  HOME_SHORTCUTS,
  type HomeGuideItem,
  type HomeShortcutId,
} from '../domain/home-content.ts';
import { FirstHomeStepsSection } from './FirstHomeStepsSection.tsx';
import {
  FeaturedToolsSection,
  type HomeFeaturedTool,
} from './FeaturedToolsSection.tsx';
import { HomeGuidesSection } from './HomeGuidesSection.tsx';
import {
  RateSummaryCard,
  type RateSummaryCardProps,
} from './RateSummaryCard.tsx';

const SHORTCUT_ICONS: Record<HomeShortcutId, ReactNode> = {
  'home-buying': <KeyRoundIcon />,
  'mortgage-rates': <PercentIcon />,
  moving: <TruckIcon />,
};

export interface HousingHomeScreenProps {
  rateSummary: RateSummaryCardProps['summary'];
  tools: HomeFeaturedTool[];
  guides: HomeGuideItem[];
  /** 브라우저 저장소를 읽는 "이어서 하기" 카드 자리 (client 컴포넌트) */
  plannerResume?: ReactNode;
}

/** 주거·생활비 홈 */
export function HousingHomeScreen({
  rateSummary,
  tools,
  guides,
  plannerResume,
}: HousingHomeScreenProps) {
  return (
    <div className="mx-auto max-w-[70rem] space-y-10 px-4 pt-6 pb-28 sm:px-6 md:pt-28 md:pb-24 lg:space-y-14 xl:pt-32">
      <section
        aria-labelledby="home-hero-title"
        className="space-y-7 lg:space-y-10"
      >
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-12">
          <header className="space-y-5">
            <p className="text-sm font-semibold text-primary-deep dark:text-primary">
              주거·생활비
            </p>

            <div className="space-y-3">
              <h1
                id="home-hero-title"
                className="text-[1.85rem] leading-[1.22] font-bold tracking-tight text-foreground break-keep sm:text-4xl lg:text-[2.75rem] lg:leading-[1.14]"
              >
                집 살 때 필요한 계산과 준비,
                <br />
                한곳에서 끝내세요
              </h1>
              <p className="max-w-[34rem] text-[15px] leading-relaxed text-muted-foreground break-keep sm:text-base sm:leading-7">
                면적·구입 자금 계산부터 은행별 주택담보대출 공시 금리, 잔금·이사
                일정 정리까지 순서대로 확인하세요.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-1 sm:flex sm:flex-wrap sm:items-center">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/tools/move-in-planner">
                  입주·이사 플래너 열기
                  <ArrowRightIcon aria-hidden="true" className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="onCream"
                size="lg"
                className="w-full sm:w-auto"
              >
                <Link href="/tools/home-buying-funds-calculator">
                  <WalletIcon
                    aria-hidden="true"
                    className="size-4 text-primary-deep dark:text-primary"
                  />
                  필요한 현금 계산
                </Link>
              </Button>
            </div>

            <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-hairline-soft pt-4 text-xs text-muted-foreground">
              {HOME_HERO_TRUST_SIGNALS.map((signal, index) => (
                <li key={signal} className="inline-flex items-center gap-2">
                  {index > 0 ? (
                    <span aria-hidden="true" className="text-hairline-strong">
                      ·
                    </span>
                  ) : null}
                  <span>{signal}</span>
                </li>
              ))}
            </ul>
          </header>

          <RateSummaryCard summary={rateSummary} variant="hero" />
        </div>

        <nav aria-label="주제 바로가기">
          <ul className="grid gap-3 md:grid-cols-3 md:gap-4">
            {HOME_SHORTCUTS.map(shortcut => (
              <li key={shortcut.id}>
                <Link
                  href={shortcut.href}
                  className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-hairline-soft bg-card p-5 text-card-foreground shadow-subtle transition-colors hover:border-primary/45 hover:bg-surface/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-cream-soft text-primary-deep transition-colors group-hover:bg-cream dark:bg-cream/40 dark:text-primary [&>svg]:size-5"
                      >
                        {SHORTCUT_ICONS[shortcut.id]}
                      </span>
                      <span className="font-mono text-[11px] font-semibold tracking-wide text-muted-foreground">
                        {shortcut.stepLabel}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <span className="block text-base leading-snug font-bold text-foreground">
                        {shortcut.title}
                      </span>
                      <span className="block text-sm leading-relaxed text-muted-foreground break-keep">
                        {shortcut.description}
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-deep dark:text-primary">
                    <span>{shortcut.ctaLabel}</span>
                    <ArrowRightIcon
                      aria-hidden="true"
                      className="size-3.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {plannerResume}

      <FeaturedToolsSection tools={tools} />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch lg:gap-8">
        <FirstHomeStepsSection />
        <HomeGuidesSection guides={guides} />
      </div>
    </div>
  );
}
