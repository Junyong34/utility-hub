import type { ReactNode } from 'react';
import { ArrowUpRight, Edit3 } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';
import {
  ApartmentMapPreviewCard,
  type ApartmentMapPreviewSummary,
} from './ApartmentMapPreviewCard.tsx';

export interface HomeSearchAndCostSectionProps {
  apartmentPilot: ApartmentMapPreviewSummary;
  /** 실제 지도 어댑터 준비 여부 (기본 false: placeholder) */
  heroMap?: ReactNode;
  mapReady?: boolean;
  /** 기존 HomeHeroCalculator 슬롯 */
  heroCalculator: ReactNode;
  /** 매매 페이지 등에서 계산기 영역으로 이동하는 앵커 ID */
  calculatorSectionId?: string;
  /** 모바일 검색 행 옆에 배치할 바로가기 버튼 */
  mobilePriceShortcut?: ReactNode;
}

function UnavailableApartmentNotice({ regionLabel }: { regionLabel: string }) {
  return (
    <section
      aria-label="단지 검색 안내"
      data-testid="home-apartment-map-preview"
      className="flex flex-col justify-between gap-3 rounded-2xl border border-hairline-soft bg-surface p-4 text-sm sm:p-5"
    >
      <div className="space-y-2">
        <Badge variant="outline">{regionLabel}</Badge>
        <h2 className="text-base font-bold text-foreground sm:text-lg">
          시범 단지 자료를 준비하고 있습니다
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          먼저 오른쪽(모바일은 위) 계산기에서 매매가만 넣어 취득세·중개보수
          부대비용을 바로 확인하거나, 직접 입력 화면으로 이동해 상세 자금을
          계산할 수 있습니다.
        </p>
      </div>
      <a
        href="/home-buying/apartments"
        className="inline-flex items-center gap-1 self-start rounded-lg border border-hairline-strong bg-canvas px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-cream-soft"
      >
        <Edit3 aria-hidden="true" className="size-3.5 text-primary" />
        지역·면적·가격 직접 입력하기
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </a>
    </section>
  );
}

/**
 * 홈(`/`)과 매매(`/home-buying`)가 공통으로 사용하는 첫 과업 영역(단지 검색 + 매매가 부대비용 계산).
 */
export function HomeSearchAndCostSection({
  apartmentPilot,
  heroMap,
  mapReady = false,
  heroCalculator,
  calculatorSectionId,
  mobilePriceShortcut,
}: HomeSearchAndCostSectionProps) {
  const isUnavailable = apartmentPilot.mode === 'unavailable';

  if (isUnavailable) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-start lg:gap-6">
        <div id={calculatorSectionId} className="scroll-mt-24">
          {heroCalculator}
        </div>
        <UnavailableApartmentNotice regionLabel={apartmentPilot.regionLabel} />
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-start lg:gap-6">
      <ApartmentMapPreviewCard
        summary={apartmentPilot}
        heroMap={heroMap}
        mapReady={mapReady}
        mobileSecondaryAction={mobilePriceShortcut}
      />
      <div id={calculatorSectionId} className="scroll-mt-24">
        {heroCalculator}
      </div>
    </div>
  );
}
