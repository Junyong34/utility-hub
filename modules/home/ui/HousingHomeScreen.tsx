import type { ReactNode } from 'react';
import { pageContainerClassName } from '@/shared/ui/page-container';

import {
  HOME_HERO_TRUST_SIGNALS,
  type HomeGuideItem,
  type HomeStageToolGroup,
} from '../domain/home-content.ts';
import type { ApartmentMapPreviewSummary } from './ApartmentMapPreviewCard.tsx';
import { ApartmentSearchLink } from './ApartmentSearchLink.tsx';
import { HomeGuidesSection } from './HomeGuidesSection.tsx';
import {
  RateSummaryCard,
  type RateSummaryCardProps,
} from './RateSummaryCard.tsx';
import { StageToolsSection } from './StageToolsSection.tsx';

export interface HousingHomeScreenProps {
  rateSummary: RateSummaryCardProps['summary'];
  stageToolGroups: readonly HomeStageToolGroup[];
  guides: HomeGuideItem[];
  /** 매매가 한 칸 히어로 계산기 (client 컴포넌트) */
  heroCalculator: ReactNode;
  /** 매수 과정 여섯 단계 축약판 (client 컴포넌트) */
  journey: ReactNode;
  /** 브라우저 저장소를 읽는 한 줄 "이어서 하기" 요약 바 (client 컴포넌트) */
  plannerResume?: ReactNode;
  /** 아파트 단지 요약 */
  apartmentPilot: ApartmentMapPreviewSummary;
}

/** 주거·생활비 홈 */
export function HousingHomeScreen({
  rateSummary,
  stageToolGroups,
  guides,
  heroCalculator,
  journey,
  plannerResume,
  apartmentPilot,
}: HousingHomeScreenProps) {
  const isSearchReady = apartmentPilot.mode !== 'unavailable';

  return (
    <div
      className={pageContainerClassName(
        'wide',
        'space-y-10 pt-4 pb-28 sm:pt-6 md:pt-24 md:pb-24 lg:space-y-14 xl:pt-28'
      )}
    >
      <div className="space-y-3 sm:space-y-4">
        {plannerResume}

        <header className="space-y-1">
          <h1
            id="home-hero-title"
            className="text-[1.45rem] leading-tight font-bold tracking-tight text-foreground break-keep sm:text-3xl lg:text-4xl"
          >
            집 살 때 드는 돈, 순서대로 계산하세요
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground break-keep sm:text-base">
            지금 단계를 고르세요. 띠의 굵기는 지출 규모의 예시예요.
          </p>
        </header>

        <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
          {journey}
          <div className="space-y-3">
            {isSearchReady ? (
              <ApartmentSearchLink summary={apartmentPilot} />
            ) : null}
            {heroCalculator}
            {isSearchReady ? null : (
              <ApartmentSearchLink summary={apartmentPilot} />
            )}
          </div>
        </div>
      </div>

      <section
        aria-label="주거·생활비 안내"
        className="flex flex-col gap-2 rounded-xl border border-hairline-soft bg-surface/65 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      >
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-primary-text">주거·생활비</p>
          <p className="text-sm text-foreground break-keep">
            집을 찾는 단계부터 계약·대출·입주 이사까지 순서대로 계산하고
            정리합니다.
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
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
      </section>

      <RateSummaryCard summary={rateSummary} />

      <StageToolsSection groups={stageToolGroups} />

      <HomeGuidesSection guides={guides} />
    </div>
  );
}
