import type { ReactNode } from 'react';
import { pageContainerClassName } from '@/shared/ui/page-container';

import {
  HOME_HERO_TRUST_SIGNALS,
  type HomeGuideItem,
  type HomeStageToolGroup,
} from '../domain/home-content.ts';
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
  /** H1 매매가 한 칸 히어로 계산기 (client 컴포넌트) */
  heroCalculator: ReactNode;
  /** H2 단계 선택 (client 컴포넌트) */
  stageSelector: ReactNode;
  /** 브라우저 저장소를 읽는 "이어서 하기" 카드 자리 (client 컴포넌트) */
  plannerResume?: ReactNode;
  /** 마곡나루역 주변 경량 아파트 지도 프리뷰 카드 */
  apartmentMapPreview?: ReactNode;
}

/** 주거·생활비 홈 */
export function HousingHomeScreen({
  rateSummary,
  stageToolGroups,
  guides,
  heroCalculator,
  stageSelector,
  plannerResume,
  apartmentMapPreview,
}: HousingHomeScreenProps) {
  return (
    <div
      className={pageContainerClassName(
        'wide',
        'space-y-10 pt-6 pb-28 md:pt-28 md:pb-24 lg:space-y-14 xl:pt-32'
      )}
    >
      {plannerResume}

      <section
        aria-labelledby="home-hero-title"
        className="grid gap-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-10"
      >
        <header className="space-y-5">
          <p className="text-sm font-semibold text-primary-deep dark:text-primary">
            주거·생활비
          </p>

          <div className="space-y-3">
            <h1
              id="home-hero-title"
              className="text-[1.85rem] leading-[1.22] font-bold tracking-tight text-foreground break-keep sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]"
            >
              매매가만 넣으면
              <br />
              필요한 부대비용이 바로 나옵니다
            </h1>
            <p className="max-w-[34rem] text-[15px] leading-relaxed text-muted-foreground break-keep sm:text-base sm:leading-7">
              소재지를 고르고 매매가를 입력하면 취득세·중개보수·채권까지
              부대비용 합계를 계산하고, 필요한 현금과 대출 한도로 바로 이어갈 수
              있습니다.
            </p>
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

        {heroCalculator}
      </section>

      {apartmentMapPreview}

      {stageSelector}

      <RateSummaryCard summary={rateSummary} />

      <StageToolsSection groups={stageToolGroups} />

      <HomeGuidesSection guides={guides} />
    </div>
  );
}
