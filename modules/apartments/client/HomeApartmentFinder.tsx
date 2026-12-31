'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  Building2Icon,
  HandIcon,
  Loader2Icon,
  MapPinIcon,
  RotateCcwIcon,
  SearchIcon,
} from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import type {
  ApartmentCoordinates,
  ApartmentDataMode,
  ApartmentDetail,
  ApartmentSaleRecord,
  ApartmentSectionResponse,
} from '../domain/contract.ts';
import { filterActiveSales } from '../domain/search.ts';
import {
  readApartmentCache,
  sectionCacheKey,
  writeApartmentCache,
} from './apartment-cache.ts';
import { fetchApartmentSection, getLiveDataErrorMessage } from './api.ts';
import { openApartment } from './hero-selection.ts';
import { NaverMap } from './naver-map.tsx';
import { useMapConsent } from './use-map-consent.ts';

export interface HomeApartmentMapComplex {
  id: string;
  name: string;
  districtCode: string;
  legalDong: string;
  households?: number;
  roadAddress: string;
  coordinates: ApartmentCoordinates | null;
}

export interface HomeApartmentFeaturedComplex {
  id: string;
  name: string;
  districtCode: string;
  legalDong: string;
  roadAddress: string;
  households?: number;
}

export interface HomeApartmentFinderSummary {
  mode: ApartmentDataMode;
  regionLabel: string;
  previewRegionLabel?: string;
  asOfDate: string;
  totalCount: number;
  mapComplexes: HomeApartmentMapComplex[];
  featuredComplexes: HomeApartmentFeaturedComplex[];
}

export interface HomeApartmentSaleSelection {
  complexId: string;
  complexName: string;
  districtCode: string;
  salePriceWon: number;
  exclusiveAreaM2: number;
  contractDate: string;
  floor: number;
  sourceLabel: string;
  asOfDate: string;
}

export interface HomeApartmentFinderProps {
  summary: HomeApartmentFinderSummary;
  onApplySale: (selection: HomeApartmentSaleSelection) => void;
  onJumpToManualInput?: () => void;
}

const SCHEMATIC_PINS = [
  { x: 112, y: 122, labelOffset: -18 },
  { x: 224, y: 102, labelOffset: -18 },
  { x: 186, y: 186, labelOffset: 24 },
] as const;

type SalesLoadState =
  | { status: 'idle'; complexId: null }
  | { status: 'loading'; complexId: string }
  | { status: 'error'; complexId: string; message: string }
  | {
      status: 'loaded';
      complexId: string;
      sales: ApartmentDetail['sales'];
      activeRecords: ApartmentSaleRecord[];
      excludedCancelledCount: number;
    };

function formatSaleStatusNote(sales: ApartmentDetail['sales']): string | null {
  switch (sales.status) {
    case 'delayed':
      return `일부 최신 신고가 지연 중입니다 · 기준일 ${sales.asOfDate}`;
    case 'partial':
      return `일부 기간의 거래만 조회되었습니다 · 기준일 ${sales.asOfDate}`;
    case 'missing':
      return `현재 거래 자료를 확인할 수 없습니다 · 기준일 ${sales.asOfDate}`;
    default:
      return null;
  }
}

export function HomeApartmentFinder({
  summary,
  onApplySale,
  onJumpToManualInput,
}: HomeApartmentFinderProps) {
  const { status: consentStatus, grant } = useMapConsent();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [mapInView, setMapInView] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [mapInteractive, setMapInteractive] = useState(false);

  const [query, setQuery] = useState('');
  const [selectedComplexId, setSelectedComplexId] = useState<string | null>(
    null
  );
  const [salesState, setSalesState] = useState<SalesLoadState>({
    status: 'idle',
    complexId: null,
  });
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  const isSample = summary.mode === 'sample';
  const isCollected = summary.mode === 'collected';
  const previewLabel = summary.previewRegionLabel ?? summary.regionLabel;

  // 뷰포트 근처에 도달하기 전에는 네이버 지도 SDK를 받지 않는다.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || mapInView) return;
    if (typeof IntersectionObserver === 'undefined') {
      const frame = requestAnimationFrame(() => setMapInView(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setMapInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [mapInView]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const allSelectableComplexes = useMemo(() => {
    const byId = new Map<string, HomeApartmentFeaturedComplex>();
    for (const item of summary.featuredComplexes) {
      byId.set(item.id, item);
    }
    for (const item of summary.mapComplexes) {
      if (!byId.has(item.id)) {
        byId.set(item.id, {
          id: item.id,
          name: item.name,
          districtCode: item.districtCode,
          legalDong: item.legalDong,
          roadAddress: item.roadAddress,
          ...(item.households !== undefined
            ? { households: item.households }
            : {}),
        });
      }
    }
    return [...byId.values()];
  }, [summary.featuredComplexes, summary.mapComplexes]);

  const filteredList = useMemo(() => {
    const trimmed = query.trim().toLowerCase().replaceAll(' ', '');
    if (!trimmed) return summary.featuredComplexes.slice(0, 4);
    return allSelectableComplexes
      .filter(complex => {
        const haystack =
          `${complex.name}${complex.legalDong}${complex.roadAddress}`
            .toLowerCase()
            .replaceAll(' ', '');
        return haystack.includes(trimmed);
      })
      .slice(0, 5);
  }, [allSelectableComplexes, query, summary.featuredComplexes]);

  const selectedComplex = useMemo(() => {
    if (!selectedComplexId) return null;
    return (
      allSelectableComplexes.find(item => item.id === selectedComplexId) ?? null
    );
  }, [allSelectableComplexes, selectedComplexId]);

  const handleSelectComplex = (complexId: string) => {
    if (complexId === selectedComplexId) return;
    // 다른 단지를 고르면 진행 중이던 실거래 요청을 취소해 응답이 섞이지 않게 한다.
    abortRef.current?.abort();
    requestSeqRef.current += 1;
    setSelectedComplexId(complexId);
    setSalesState({ status: 'idle', complexId: null });
    setSelectedSaleId(null);
  };

  const handleLoadSales = async () => {
    if (!selectedComplex) return;
    const complexId = selectedComplex.id;
    const districtCode = selectedComplex.districtCode;
    const cacheKey = sectionCacheKey(districtCode, complexId, 'sales');

    abortRef.current?.abort();
    const requestSeq = (requestSeqRef.current += 1);
    const controller = new AbortController();
    abortRef.current = controller;

    // 예시 데이터나 캐시 확인
    const cached =
      readApartmentCache<
        Extract<ApartmentSectionResponse['payload'], { section: 'sales' }>
      >(cacheKey);
    if (cached && cached.section === 'sales') {
      const { activeRecords, excludedCancelledCount } = filterActiveSales(
        cached.sales.records
      );
      setSalesState({
        status: 'loaded',
        complexId,
        sales: cached.sales,
        activeRecords,
        excludedCancelledCount:
          cached.sales.excludedCancelledCount > 0
            ? cached.sales.excludedCancelledCount
            : excludedCancelledCount,
      });
      setSelectedSaleId(activeRecords[0]?.id ?? null);
      return;
    }

    setSalesState({ status: 'loading', complexId });
    setSelectedSaleId(null);

    try {
      const response = await fetchApartmentSection(
        { districtCode, complexId, section: 'sales' },
        controller.signal
      );
      if (
        controller.signal.aborted ||
        requestSeqRef.current !== requestSeq ||
        response.payload.section !== 'sales'
      ) {
        return;
      }

      if (response.cacheable) {
        writeApartmentCache(cacheKey, response.payload);
      }

      const { activeRecords, excludedCancelledCount } = filterActiveSales(
        response.payload.sales.records
      );
      setSalesState({
        status: 'loaded',
        complexId,
        sales: response.payload.sales,
        activeRecords,
        excludedCancelledCount:
          response.payload.sales.excludedCancelledCount > 0
            ? response.payload.sales.excludedCancelledCount
            : excludedCancelledCount,
      });
      setSelectedSaleId(activeRecords[0]?.id ?? null);
    } catch (error) {
      if (controller.signal.aborted || requestSeqRef.current !== requestSeq) {
        return;
      }
      setSalesState({
        status: 'error',
        complexId,
        message: getLiveDataErrorMessage(error),
      });
    }
  };

  const activeSalesLoaded =
    salesState.status === 'loaded' &&
    selectedComplex !== null &&
    salesState.complexId === selectedComplex.id
      ? salesState
      : null;

  const selectedSale = useMemo(() => {
    if (!activeSalesLoaded || !selectedSaleId) return null;
    return (
      activeSalesLoaded.activeRecords.find(
        record => record.id === selectedSaleId
      ) ?? null
    );
  }, [activeSalesLoaded, selectedSaleId]);

  const handleApplySelectedSale = () => {
    if (!selectedComplex || !activeSalesLoaded || !selectedSale || isSample) {
      return;
    }
    onApplySale({
      complexId: selectedComplex.id,
      complexName: selectedComplex.name,
      districtCode: selectedComplex.districtCode,
      salePriceWon: selectedSale.priceWon,
      exclusiveAreaM2: selectedSale.exclusiveAreaM2,
      contractDate: selectedSale.contractDate,
      floor: selectedSale.floor,
      sourceLabel: activeSalesLoaded.sales.sourceLabel,
      asOfDate: activeSalesLoaded.sales.asOfDate,
    });
  };

  if (summary.mode === 'unavailable') {
    return (
      <div
        ref={sectionRef}
        data-testid="home-apartment-map-preview"
        className="space-y-4 rounded-2xl border border-hairline bg-surface p-5"
      >
        <div className="space-y-1.5">
          <Badge variant="outline">{summary.regionLabel}</Badge>
          <h3 className="text-lg font-bold text-foreground">
            단지 자료를 준비하고 있습니다
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground break-keep">
            매매가를 직접 입력해 취득세와 중개보수를 먼저 계산하거나, 전체 탐색
            화면에서 직접 입력을 시작할 수 있습니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onJumpToManualInput ? (
            <Button type="button" onClick={onJumpToManualInput}>
              매매가 직접 입력하기
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <a href="/home-buying/apartments">
              지역·면적·가격 직접 입력하기
              <ArrowUpRightIcon aria-hidden="true" className="size-4" />
            </a>
          </Button>
        </div>
      </div>
    );
  }

  const featuredPins = summary.featuredComplexes.slice(0, 3);
  const canRenderLiveMap =
    isCollected &&
    consentStatus === 'granted' &&
    mapInView &&
    !mapFailed &&
    summary.mapComplexes.length > 0;

  return (
    <div
      ref={sectionRef}
      data-testid="home-apartment-finder"
      className="space-y-3"
    >
      {/* 지원 범위 vs 미리보기 지도 범위 분리 표기 */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <Badge variant="cream">
          {isSample
            ? `예시 데이터 · ${summary.regionLabel}`
            : `지원 범위 · ${summary.regionLabel}`}
        </Badge>
        <span className="tabular-nums">
          전체 {summary.totalCount.toLocaleString('ko-KR')}단지
        </span>
        {isCollected && summary.mapComplexes.length > 0 ? (
          <>
            <span aria-hidden="true" className="text-hairline-strong">
              ·
            </span>
            <span className="tabular-nums">
              미리보기: {previewLabel} {summary.mapComplexes.length}곳
            </span>
          </>
        ) : null}
      </div>

      {/* 지도 영역 (동의 전 도식 / 동의 후 지연 로드 네이버 지도) */}
      <div className="overflow-hidden rounded-2xl border border-beige-deep bg-cream-soft">
        {canRenderLiveMap ? (
          <div data-testid="home-live-map" className="relative">
            <NaverMap
              hero
              complexes={summary.mapComplexes}
              selectedComplexId={selectedComplexId}
              onSelectComplex={handleSelectComplex}
              onFailure={() => setMapFailed(true)}
            />
            {/* 모바일에서 세로 스크롤이 지도에 잡히지 않도록 기본은 터치 통과 오버레이를 둔다. */}
            {!mapInteractive ? (
              <div className="pointer-events-auto absolute inset-0 z-10 flex items-end justify-end p-2.5 touch-pan-y lg:hidden">
                <Button
                  type="button"
                  size="xs"
                  variant="onCream"
                  onClick={() => setMapInteractive(true)}
                  className="shadow-card"
                >
                  <HandIcon aria-hidden="true" className="size-3.5" />
                  지도 움직이기
                </Button>
              </div>
            ) : (
              <div className="absolute top-2.5 right-2.5 z-10 lg:hidden">
                <Button
                  type="button"
                  size="xs"
                  variant="dark"
                  onClick={() => setMapInteractive(false)}
                  className="shadow-card"
                >
                  지도 조작 끝
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div data-testid="home-apartment-map-preview-card">
            <div className="relative aspect-[8/5] w-full overflow-hidden">
              <svg
                viewBox="0 0 360 225"
                role="img"
                aria-label={`${previewLabel} 주변 도식 지도 미리보기`}
                className="h-full w-full"
              >
                <rect width="360" height="225" fill="#f7f2ea" />
                <path
                  d="M0 18 Q110 8 220 26 T360 14 L360 0 L0 0 Z"
                  fill="#dde8eb"
                />
                <path
                  d="M210 58 C242 46 292 52 318 76 C332 94 316 122 276 122 C238 122 204 92 210 58 Z"
                  fill="#e4ece0"
                />
                <text
                  x="266"
                  y="92"
                  textAnchor="middle"
                  fontSize="9"
                  fill="#5a6b56"
                  fontWeight="600"
                >
                  서울식물원
                </text>
                <g stroke="#e3d7c6" strokeWidth="5" strokeLinecap="round">
                  <line x1="20" y1="84" x2="340" y2="84" />
                  <line x1="20" y1="152" x2="340" y2="152" />
                  <line x1="156" y1="22" x2="156" y2="210" />
                  <line x1="264" y1="30" x2="264" y2="210" />
                </g>
                <path
                  d="M20 146 Q156 142 340 162"
                  fill="none"
                  stroke="#c7a988"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
                <g transform="translate(156 146)">
                  <circle r="8" fill="#5b4939" />
                  <circle r="3.5" fill="#f7f2ea" />
                  <rect
                    x="-36"
                    y="12"
                    width="72"
                    height="17"
                    rx="8.5"
                    fill="#3a3028"
                  />
                  <text
                    x="0"
                    y="23.5"
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#f7f2ea"
                    fontWeight="600"
                  >
                    마곡나루역
                  </text>
                </g>
                {featuredPins.map((complex, index) => {
                  const pos = SCHEMATIC_PINS[index] ?? SCHEMATIC_PINS[0];
                  const isActive = complex.id === selectedComplexId;
                  const shortName =
                    complex.name.length > 9
                      ? `${complex.name.slice(0, 9)}…`
                      : complex.name;
                  return (
                    <g
                      key={complex.id}
                      transform={`translate(${pos.x} ${pos.y})`}
                    >
                      <circle
                        r={isActive ? 13 : 10}
                        fill="#c94b00"
                        fillOpacity={isActive ? 0.24 : 0.14}
                      />
                      <circle
                        r={isActive ? 6.5 : 5}
                        fill="#c94b00"
                        stroke="#fffdf8"
                        strokeWidth="2"
                      />
                      <rect
                        x="-46"
                        y={pos.labelOffset - 10}
                        width="92"
                        height="17"
                        rx="6"
                        fill={isActive ? '#c94b00' : '#fffdf8'}
                        stroke={isActive ? '#a83a08' : '#dfc99e'}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y={pos.labelOffset + 1.5}
                        textAnchor="middle"
                        fontSize="8"
                        fill={isActive ? '#fffdf8' : '#211712'}
                        fontWeight="600"
                      >
                        {shortName}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-beige-deep bg-canvas/92 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                {isSample ? '예시 도식 지도' : `${previewLabel} 미리보기`}
              </span>
            </div>

            {mapFailed ? (
              <p
                role="status"
                className="border-t border-beige-deep bg-surface px-3.5 py-2.5 text-xs text-foreground"
              >
                지도를 불러오지 못했어요. 아래 목록에서 단지를 고르거나 전체
                검색을 이용해 주세요.
              </p>
            ) : isCollected && consentStatus === 'prompt' ? (
              <div
                data-testid="home-map-consent-gate"
                className="flex flex-wrap items-center justify-between gap-2 border-t border-beige-deep bg-surface px-3.5 py-2.5 text-xs text-muted-foreground"
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5 break-keep">
                  <MapPinIcon
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-primary-text"
                  />
                  동의하면 {previewLabel} 실제 네이버 지도를 표시합니다.
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => grant()}
                  className="shrink-0 bg-canvas"
                >
                  동의하고 지도 보기
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* 단지 검색·선택 목록 (동의 전/SDK 실패 시에도 항상 사용 가능) */}
      <div className="space-y-2 rounded-2xl border border-hairline bg-canvas p-3.5">
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="미리보기 단지 찾기"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={`${previewLabel} 미리보기 단지명 검색`}
            className="h-10 bg-surface/60 pl-9 text-sm"
          />
        </div>

        <ul aria-label="미리보기 단지 목록" className="flex flex-wrap gap-1.5">
          {filteredList.length > 0 ? (
            filteredList.map(complex => {
              const isSelected = complex.id === selectedComplexId;
              return (
                <li key={complex.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    data-home-complex-id={complex.id}
                    onClick={() => handleSelectComplex(complex.id)}
                    className={cn(
                      'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                      isSelected
                        ? 'border-primary-action bg-primary-action text-on-primary-action'
                        : 'border-hairline bg-surface text-foreground hover:border-primary/50 hover:bg-cream-soft'
                    )}
                  >
                    <Building2Icon aria-hidden="true" className="size-3.5" />
                    {complex.name}
                  </button>
                </li>
              );
            })
          ) : (
            <li className="text-xs text-muted-foreground">
              미리보기 목록에 일치하는 단지가 없어요. 전체 검색에서 찾아보세요.
            </li>
          )}
        </ul>
      </div>

      {/* 선택된 단지 요약 + 온디맨드 실거래 조회 */}
      {selectedComplex ? (
        <div
          data-testid="home-apartment-selected-card"
          className="space-y-3 rounded-2xl border border-beige-deep bg-canvas p-4 shadow-subtle"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-sm font-bold text-foreground sm:text-base">
                  {selectedComplex.name}
                </p>
                {isSample ? <Badge variant="cream">예시 데이터</Badge> : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedComplex.roadAddress || selectedComplex.legalDong}
                {selectedComplex.households
                  ? ` · ${selectedComplex.households.toLocaleString('ko-KR')}세대`
                  : ''}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-1.5">
              <Button
                type="button"
                size="xs"
                onClick={handleLoadSales}
                disabled={
                  salesState.status === 'loading' &&
                  salesState.complexId === selectedComplex.id
                }
              >
                {salesState.status === 'loading' &&
                salesState.complexId === selectedComplex.id ? (
                  <>
                    <Loader2Icon
                      aria-hidden="true"
                      className="size-3 animate-spin"
                    />
                    조회 중
                  </>
                ) : (
                  '실거래 보기'
                )}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => openApartment(selectedComplex.id)}
              >
                단지 상세
                <ArrowUpRightIcon aria-hidden="true" className="size-3" />
              </Button>
            </div>
          </div>

          {salesState.status === 'error' &&
          salesState.complexId === selectedComplex.id ? (
            <div
              role="status"
              className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-foreground"
            >
              <p>{salesState.message}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleLoadSales}
                >
                  <RotateCcwIcon aria-hidden="true" className="size-3" />
                  다시 시도
                </Button>
                {onJumpToManualInput ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={onJumpToManualInput}
                  >
                    매매가 직접 입력
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {activeSalesLoaded ? (
            <div
              data-testid="home-apartment-sales-panel"
              className="space-y-2.5 border-t border-hairline-soft pt-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  출처: {activeSalesLoaded.sales.sourceLabel} · 기준일{' '}
                  {activeSalesLoaded.sales.asOfDate}
                </span>
                {activeSalesLoaded.excludedCancelledCount > 0 ? (
                  <span className="tabular-nums">
                    해제 계약 {activeSalesLoaded.excludedCancelledCount}건 제외
                  </span>
                ) : null}
              </div>

              {formatSaleStatusNote(activeSalesLoaded.sales) ? (
                <p
                  role="status"
                  className="rounded-lg bg-surface px-3 py-2 text-xs text-foreground"
                >
                  {formatSaleStatusNote(activeSalesLoaded.sales)}
                </p>
              ) : null}

              {activeSalesLoaded.activeRecords.length > 0 ? (
                <>
                  <ul
                    role="radiogroup"
                    aria-label="실거래 선택"
                    className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5"
                  >
                    {activeSalesLoaded.activeRecords.slice(0, 6).map(sale => {
                      const isChecked = sale.id === selectedSaleId;
                      return (
                        <li key={sale.id}>
                          <button
                            type="button"
                            role="radio"
                            aria-checked={isChecked}
                            onClick={() => setSelectedSaleId(sale.id)}
                            className={cn(
                              'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                              isChecked
                                ? 'border-primary-action bg-cream-soft'
                                : 'border-hairline bg-canvas hover:border-primary/45'
                            )}
                          >
                            <span className="min-w-0 space-y-0.5">
                              <span className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="cream">
                                  {isSample ? '예시 거래' : '실거래'}
                                </Badge>
                                <span className="font-medium text-foreground tabular-nums">
                                  {sale.contractDate}
                                </span>
                              </span>
                              <span className="block text-muted-foreground tabular-nums">
                                전용 {sale.exclusiveAreaM2}㎡ · {sale.floor}층
                              </span>
                            </span>
                            <span className="shrink-0 text-sm font-bold text-foreground tabular-nums">
                              {formatCurrencyToKoreanUnits(sale.priceWon)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {isSample ? (
                      <p className="text-xs text-muted-foreground">
                        예시 자료는 실제 비용 계산에 적용하지 않습니다.
                      </p>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        disabled={!selectedSale}
                        onClick={handleApplySelectedSale}
                        className="w-full sm:w-auto"
                      >
                        이 가격으로 비용 보기
                        <ArrowRightIcon aria-hidden="true" className="size-4" />
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-2 rounded-xl bg-surface p-3 text-xs text-muted-foreground">
                  <p>최근 신고된 유효 실거래가 없습니다.</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={handleLoadSales}
                    >
                      다시 시도
                    </Button>
                    {onJumpToManualInput ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={onJumpToManualInput}
                      >
                        매매가 직접 입력
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
