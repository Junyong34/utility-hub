'use client';

import { MapPin, MapPinOff } from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import type { ApartmentSummary } from '../domain/contract.ts';
import { computeCoordinateBounds } from '../domain/search.ts';

export type ApartmentMapAdapterMode = 'placeholder' | 'naver-sdk';

export interface ApartmentMapProps {
  mode?: ApartmentMapAdapterMode;
  complexes: readonly ApartmentSummary[];
  selectedComplexId: string | null;
  listOnlyFallback: boolean;
  onToggleListOnlyFallback: () => void;
  onSelectComplex: (complexId: string) => void;
}

/**
 * A01 지도 어댑터.
 * A04에서 실제 네이버 지도 SDK(`naver-sdk`)로 교체할 수 있도록
 * 공개 단지 좌표와 선택 이벤트 계약만 주고받는다.
 */
export function PlaceholderApartmentMap({
  mode = 'placeholder',
  complexes,
  selectedComplexId,
  listOnlyFallback,
  onToggleListOnlyFallback,
  onSelectComplex,
}: ApartmentMapProps) {
  const bounds = computeCoordinateBounds(complexes);
  const missingCoordCount = complexes.filter(
    item => item.coordinates === null
  ).length;

  return (
    <section
      aria-label="단지 위치 지도 영역"
      data-map-adapter={mode}
      className="flex flex-col rounded-xl border border-hairline-soft bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline-soft bg-canvas px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="cream">
            {mode === 'placeholder'
              ? '지도 영역 (A04 네이버 지도 SDK 연동 예정)'
              : '네이버 지도'}
          </Badge>
          {missingCoordCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MapPinOff aria-hidden="true" className="size-3.5" />
              좌표 미확인 {missingCoordCount}곳은 핀을 생략했어요
            </span>
          ) : null}
        </div>
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={onToggleListOnlyFallback}
        >
          {listOnlyFallback ? '지도 영역 다시 보기' : '지도 없이 목록만 보기'}
        </Button>
      </div>

      {listOnlyFallback ? (
        <div className="p-6 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">
            지도 표시를 끄고 목록 중심으로 보고 있습니다.
          </p>
          <p className="mt-1 text-xs">
            지도 이용 동의 거부나 SDK 장애 상황에서도 단지 목록과 가격 직접
            입력으로 계산을 끝낼 수 있습니다.
          </p>
        </div>
      ) : !bounds.hasMarkers ? (
        <div className="flex min-h-[220px] flex-col items-center justify-center p-6 text-center text-sm text-muted-foreground">
          <MapPinOff aria-hidden="true" className="mb-2 size-6 text-stone" />
          <p className="font-medium text-foreground">
            표시할 좌표가 있는 단지가 없습니다.
          </p>
          <p className="mt-1 text-xs">
            검색어를 바꾸거나 아래 직접 입력으로 매수 자금을 계산할 수 있어요.
          </p>
        </div>
      ) : (
        <div
          className="relative min-h-[250px] w-full overflow-hidden rounded-b-xl bg-[radial-gradient(circle_at_25%_20%,var(--cream-soft),var(--surface)_70%)] p-4 sm:min-h-[300px]"
          role="region"
          aria-label="검색된 아파트 단지 위치 핀"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--hairline-soft)_1px,transparent_1px),linear-gradient(to_bottom,var(--hairline-soft)_1px,transparent_1px)] bg-[size:36px_36px] opacity-50"
          />

          <p className="relative z-10 inline-flex rounded-full border border-hairline-soft bg-canvas/90 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            공공 좌표 기반 상대 위치 표시 · 외부 지도 타일 요청 0건
          </p>

          {bounds.projectedMarkers.map(marker => {
            const summary = complexes.find(item => item.id === marker.id);
            const isSelected = selectedComplexId === marker.id;
            const label = summary?.phaseLabel
              ? `${marker.name} ${summary.phaseLabel}`
              : marker.name;
            const priceLabel = summary?.recentSaleSummary
              ? formatCurrencyToKoreanUnits(
                  summary.recentSaleSummary.latestPriceWon
                )
              : '거래 없음';

            return (
              <button
                key={marker.id}
                type="button"
                onClick={() => onSelectComplex(marker.id)}
                aria-pressed={isSelected}
                data-map-marker={marker.id}
                style={{
                  left: `${marker.xPct}%`,
                  top: `${marker.yPct}%`,
                }}
                className={cn(
                  'absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-xs transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isSelected
                    ? 'z-20 scale-105 border-primary-deep bg-primary text-primary-foreground'
                    : 'border-beige-deep bg-canvas text-foreground hover:border-primary hover:bg-cream-soft'
                )}
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <MapPin aria-hidden="true" className="size-3" />
                  <span>{label}</span>
                  <span className="opacity-80">· {priceLabel}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
