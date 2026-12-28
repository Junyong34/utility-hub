'use client';

import type * as React from 'react';
import { MapPin, MapPinOff } from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import type {
  ApartmentMapViewState,
  ApartmentSummary,
} from '../domain/contract.ts';
import { computeCoordinateBounds } from '../domain/search.ts';
import type { MapConsentStatus } from './map-consent.ts';
import { NaverMap, type MapView } from './naver-map';

export type ApartmentMapAdapterMode = 'placeholder' | 'naver-sdk';

export interface ApartmentMapProps {
  viewRef: React.RefObject<MapView | null>;
  mode: ApartmentMapAdapterMode;
  consentStatus: MapConsentStatus;
  onConsent: () => void;
  onFailure: () => void;
  initialView?: ApartmentMapViewState | null;
  /** 지역을 바꿨을 때 지도를 옮길 기준. 값이 바뀌면 homeView로 이동한다. */
  regionKey?: string;
  fitRegion?: boolean;
  onShowList: () => void;
  onResetFilters: () => void;
  waitingForSales: boolean;
  homeView?: ApartmentMapViewState | null;
  onViewChange?: (view: ApartmentMapViewState) => void;
  fullScreen?: boolean;
  restoreId?: string | null;
  complexes: readonly ApartmentSummary[];
  selectedComplexId: string | null;
  listOnlyFallback: boolean;
  onToggleListOnlyFallback: () => void;
  onSelectComplex: (complexId: string) => void;
  emptyFallback?: React.ReactNode;
}

export function ApartmentMap({
  viewRef,
  mode,
  consentStatus,
  onConsent,
  onFailure,
  initialView = null,
  regionKey,
  fitRegion,
  onShowList,
  onResetFilters,
  waitingForSales,
  homeView = null,
  onViewChange,
  fullScreen = false,
  restoreId,
  complexes,
  selectedComplexId,
  listOnlyFallback,
  onToggleListOnlyFallback,
  onSelectComplex,
  emptyFallback,
}: ApartmentMapProps) {
  const bounds = computeCoordinateBounds(complexes);
  const missingCoordCount = complexes.filter(
    item => item.coordinates === null
  ).length;
  const sourceLabel = complexes.find(c => c.coordinates)?.coordinates
    ?.sourceLabel;

  return (
    <section
      aria-label="단지 위치 지도 영역"
      data-map-adapter={
        mode === 'placeholder' || consentStatus === 'granted' ? mode : undefined
      }
      className={cn(
        'flex flex-col overflow-hidden bg-surface',
        fullScreen ? 'h-full w-full' : 'rounded-xl border border-hairline-soft'
      )}
    >
      {listOnlyFallback ? (
        <div
          className={cn(
            'space-y-4 overflow-y-auto p-4 sm:p-6',
            fullScreen && 'flex-1'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline-soft bg-canvas p-4 text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-foreground">
                지도 표시를 끄고 목록 중심으로 보고 있습니다.
              </p>
              <p className="mt-1 text-xs">
                목록에서 단지를 선택하거나 가격을 직접 입력할 수 있어요.
              </p>
            </div>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={onToggleListOnlyFallback}
            >
              지도 다시 보기
            </Button>
          </div>
          {emptyFallback}
        </div>
      ) : !bounds.hasMarkers ? (
        <div
          className={cn(
            'flex flex-col items-center justify-center p-6 text-center text-sm text-muted-foreground',
            fullScreen ? 'flex-1' : 'min-h-[220px]'
          )}
        >
          <MapPinOff aria-hidden="true" className="mb-2 size-6 text-stone" />
          <p className="font-medium text-foreground">
            {waitingForSales
              ? '현재 조건에는 실거래 정보가 필요해요.'
              : complexes.length
                ? '위치를 확인한 단지가 없어요.'
                : '조건에 맞는 단지가 없어요.'}
          </p>
          <Button
            type="button"
            className="mt-3 lg:hidden"
            variant="outline"
            onClick={onShowList}
          >
            {waitingForSales
              ? '목록에서 확인하기'
              : `목록 ${complexes.length}곳 보기`}
          </Button>
          {!complexes.length && !waitingForSales ? (
            <Button
              type="button"
              variant="outline"
              className="mt-2"
              onClick={onResetFilters}
            >
              조건 초기화
            </Button>
          ) : null}
        </div>
      ) : mode === 'naver-sdk' ? (
        consentStatus === 'pending' ? (
          <div
            aria-hidden="true"
            className="h-full min-h-[280px] w-full bg-surface"
          />
        ) : consentStatus === 'granted' ? (
          <div className="relative h-full min-h-[320px] w-full flex-1">
            <NaverMap
              fullScreen={fullScreen}
              viewRef={viewRef}
              initialView={initialView}
              regionKey={regionKey}
              fitRegion={fitRegion}
              homeView={homeView}
              onViewChange={onViewChange}
              complexes={complexes}
              selectedComplexId={selectedComplexId}
              onSelectComplex={onSelectComplex}
              onFailure={onFailure}
              restoreId={restoreId}
            />

            <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                {missingCoordCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-hairline-soft bg-canvas/95 px-2.5 py-0.5 text-xs text-muted-foreground shadow-xs backdrop-blur-xs">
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
                className="pointer-events-auto bg-canvas/95 shadow-xs backdrop-blur-xs"
              >
                지도 없이 목록만 보기
              </Button>
            </div>

            {sourceLabel ? (
              <p className="pointer-events-none absolute bottom-3 left-3 z-20 max-w-[calc(100%-5.5rem)] rounded-md border border-hairline-soft bg-canvas/90 px-2.5 py-1 text-[11px] text-muted-foreground shadow-xs backdrop-blur-xs">
                위치 출처 · {sourceLabel} · 단지 중심과 다를 수 있어요.
              </p>
            ) : null}
          </div>
        ) : (
          <div
            data-testid="map-consent-prompt"
            className={cn('overflow-y-auto p-4 sm:p-6', fullScreen && 'flex-1')}
          >
            <div className="mx-auto w-full max-w-[760px] space-y-5">
              <div className="flex flex-col gap-3 rounded-xl border border-hairline-soft bg-canvas p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="cream">네이버 지도</Badge>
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
                    지도 없이 목록만 보기
                  </Button>
                </div>

                <p className="text-sm text-muted-foreground">
                  동의하면 네이버 지도에 접속해 단지 위치를 표시합니다. 동의하지
                  않아도 목록에서 단지를 선택할 수 있어요.
                </p>
                <div>
                  <Button type="button" onClick={onConsent}>
                    동의하고 지도 보기
                  </Button>
                </div>
              </div>

              {emptyFallback}
            </div>
          </div>
        )
      ) : (
        <div className="flex h-full flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline-soft bg-canvas px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cream">가상 단지 위치</Badge>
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
              지도 없이 목록만 보기
            </Button>
          </div>

          <div
            className={cn(
              'relative w-full overflow-hidden bg-[radial-gradient(circle_at_25%_20%,var(--cream-soft),var(--surface)_70%)] p-4',
              fullScreen
                ? 'flex-1 min-h-[280px]'
                : 'min-h-[250px] rounded-b-xl sm:min-h-[300px]'
            )}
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
                    'absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-xs motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:enabled:active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'z-20 motion-safe:scale-105 border-primary-action bg-primary-action text-on-primary-action'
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
        </div>
      )}
    </section>
  );
}
