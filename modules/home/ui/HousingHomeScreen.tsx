import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  KeyRoundIcon,
  PercentIcon,
  TruckIcon,
} from 'lucide-react';

import { ShortcutCard } from '@/shared/ui/shortcut-card';

import {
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

/** 주거·생활비 모바일 홈 */
export function HousingHomeScreen({
  rateSummary,
  tools,
  guides,
  plannerResume,
}: HousingHomeScreenProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 pt-8 pb-28 sm:px-6 md:pt-28 md:pb-20 xl:pt-32">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">주거·생활비</p>
        <h1 className="text-2xl leading-snug font-bold text-foreground sm:text-3xl">
          집 살 때 필요한 계산과 준비,
          <br className="sm:hidden" /> 한곳에서 끝내세요
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          면적·비용 계산부터 주택담보대출 금리, 잔금·이사 준비까지 순서대로
          확인하세요.
        </p>
      </header>

      <nav aria-label="주제 바로가기">
        <ul className="grid gap-3">
          {HOME_SHORTCUTS.map(shortcut => (
            <li key={shortcut.id}>
              <ShortcutCard
                href={shortcut.href}
                title={shortcut.title}
                description={shortcut.description}
                icon={SHORTCUT_ICONS[shortcut.id]}
              />
            </li>
          ))}
        </ul>
      </nav>

      {plannerResume}

      <RateSummaryCard summary={rateSummary} />

      <FirstHomeStepsSection />

      <FeaturedToolsSection tools={tools} />

      <HomeGuidesSection guides={guides} />

      <p className="text-center text-sm">
        <Link
          href="/tools"
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
        >
          전체 도구 보기
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </p>
    </div>
  );
}
