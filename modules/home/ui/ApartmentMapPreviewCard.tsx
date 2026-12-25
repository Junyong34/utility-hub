import type { ReactNode } from 'react';
import { ArrowUpRight, Building2, MapPin, Search } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';

export interface ApartmentMapPreviewComplex {
  id: string;
  name: string;
  legalDong: string;
  households?: number;
}

export interface ApartmentMapPreviewSummary {
  mode: 'collected' | 'sample' | 'unavailable';
  regionLabel: string;
  asOfDate: string;
  totalCount: number;
  featuredComplexes: ApartmentMapPreviewComplex[];
}

export interface ApartmentMapPreviewCardProps {
  summary: ApartmentMapPreviewSummary;
  /** 실제 지도 SDK와 핀을 쓸 수 있을 때만 true. 현재 기본값은 false(placeholder). */
  heroMap?: ReactNode;
  mapReady?: boolean;
  /** 모바일 검색 행 옆에 배치할 보조 바로가기 (예: 매매 페이지의 '매매가 입력') */
  mobileSecondaryAction?: ReactNode;
}

const PIN_POSITIONS = [
  { x: 118, y: 124, labelYOffset: -16 },
  { x: 222, y: 108, labelYOffset: -16 },
  { x: 184, y: 186, labelYOffset: 24 },
] as const;

export interface ApartmentMapSchematicPreviewProps {
  summary: ApartmentMapPreviewSummary;
  mapReady?: boolean;
}

export function ApartmentMapSchematicPreview({
  summary,
  mapReady = false,
}: ApartmentMapSchematicPreviewProps) {
  const featured = summary.featuredComplexes.slice(0, 3);

  return (
    <div className="hidden lg:block">
      <a
        href="/home-buying/apartments"
        data-testid="home-apartment-map-preview-card"
        aria-label="마곡나루역 주변 아파트 단지 검색 미리보기 열기"
        className="group block overflow-hidden rounded-xl border border-beige-deep bg-cream-soft transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <svg
            viewBox="0 0 360 225"
            role="img"
            aria-label="서울 강서구 마곡나루역 주변 도식 지도 미리보기"
            className="h-full w-full"
          >
            <rect width="360" height="225" fill="#f7f2ea" />

            {/* 한강 / 수변 영역 */}
            <path
              d="M0 18 Q110 8 220 26 T360 14 L360 0 L0 0 Z"
              fill="#dde8eb"
            />
            {/* 서울식물원 녹지 영역 */}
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

            {/* 주요 도로망 */}
            <g stroke="#e3d7c6" strokeWidth="5" strokeLinecap="round">
              <line x1="20" y1="84" x2="340" y2="84" />
              <line x1="20" y1="152" x2="340" y2="152" />
              <line x1="156" y1="22" x2="156" y2="210" />
              <line x1="264" y1="30" x2="264" y2="210" />
            </g>

            {/* 9호선·공항철도 노선 */}
            <path
              d="M20 146 Q156 142 340 162"
              fill="none"
              stroke="#c7a988"
              strokeWidth="2.5"
              strokeDasharray="5 4"
            />

            {/* 마곡나루역 중심 표지 */}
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

            {/* 대표 단지 마커 */}
            {featured.map((complex, index) => {
              const pos = PIN_POSITIONS[index] ?? PIN_POSITIONS[0];
              const shortName =
                complex.name.length > 9
                  ? `${complex.name.slice(0, 9)}…`
                  : complex.name;
              return (
                <g key={complex.id} transform={`translate(${pos.x} ${pos.y})`}>
                  <circle r="11" fill="#c85a32" fillOpacity="0.16" />
                  <circle
                    r="5.5"
                    fill="#c85a32"
                    stroke="#f7f2ea"
                    strokeWidth="2"
                  />
                  <rect
                    x="-42"
                    y={pos.labelYOffset - 10}
                    width="84"
                    height="16"
                    rx="6"
                    fill="#fdfbf7"
                    stroke="#dfd1bf"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y={pos.labelYOffset + 1}
                    textAnchor="middle"
                    fontSize="8"
                    fill="#352c24"
                    fontWeight="600"
                  >
                    {shortName}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2 rounded-lg border border-beige-deep bg-surface/95 px-3 py-1.5 text-xs shadow-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <MapPin
                aria-hidden="true"
                className="size-3.5 shrink-0 text-primary"
              />
              {mapReady
                ? '지도에서 단지 위치와 자금 계산 화면 열기'
                : '미리보기 · 눌러서 단지 검색·자금 계산 열기'}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
        </div>
      </a>
    </div>
  );
}

export function ApartmentMapPreviewCard({
  summary,
  heroMap,
  mapReady = false,
  mobileSecondaryAction,
}: ApartmentMapPreviewCardProps) {
  const featured = summary.featuredComplexes.slice(0, 3);
  const isCollected = summary.mode === 'collected';
  const isSample = summary.mode === 'sample';
  const searchCtaLabel = mapReady ? '지도에서 아파트 찾기' : '아파트 단지 검색';

  return (
    <section
      aria-labelledby="home-apartment-map-preview-title"
      data-testid="home-apartment-map-preview"
      className="rounded-2xl border border-hairline-soft bg-surface p-3.5 shadow-xs sm:p-5"
    >
      <div className="space-y-2.5 lg:space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Badge variant="cream">
            {isSample
              ? `예시 데이터 · ${summary.regionLabel}`
              : isCollected
                ? `지원 지역 · ${summary.regionLabel}`
                : summary.regionLabel}
          </Badge>
          <span className="text-xs text-muted-foreground tabular-nums">
            단지 {summary.totalCount.toLocaleString('ko-KR')}곳 · 기준일{' '}
            {summary.asOfDate}
          </span>
        </div>

        <div className="space-y-1">
          <h2
            id="home-apartment-map-preview-title"
            className="text-base font-bold tracking-tight text-foreground lg:text-xl"
          >
            {isSample
              ? '예시 단지 둘러보고 매수 자금 계산하기'
              : '살고 싶은 지역을 고르고 예산에 맞는 아파트 찾기'}
          </h2>
          <p
            className={
              mobileSecondaryAction
                ? 'text-xs leading-relaxed text-muted-foreground break-keep sm:text-sm'
                : 'hidden text-sm leading-relaxed text-muted-foreground lg:block'
            }
          >
            {isSample
              ? '실제 수집 자료가 아닌 예시 데이터입니다. 단지를 고르고 매수가와 대출 조건에 맞춘 필요 자금을 확인하세요.'
              : mobileSecondaryAction
                ? '현금이 같아도 소득과 기존 대출에 따라 살 수 있는 집값이 달라져요.'
                : '지역을 고른 뒤 가진 현금과 연소득을 넣으면 취득세·중개보수·대출 한도까지 따져 살 수 있는 집값과 단지를 보여드려요.'}
          </p>
        </div>

        <div className="flex items-stretch gap-2">
          <a
            href="/home-buying/apartments"
            data-testid="home-apartment-map-search-link"
            className="group flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-beige-deep bg-cream-soft px-3 py-2 transition-colors hover:border-primary/50 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-3.5 sm:py-2.5"
          >
            <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:text-sm">
              <Search
                aria-hidden="true"
                className="size-4 shrink-0 text-primary"
              />
              <span className="truncate sm:hidden">지역 고르고 예산 넣기</span>
              <span className="hidden truncate sm:inline">
                지역을 고르고 예산을 넣어 보세요
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity group-hover:opacity-95 sm:px-3">
              {searchCtaLabel}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </span>
          </a>

          {mobileSecondaryAction ? (
            <div className="flex shrink-0 items-stretch lg:hidden">
              {mobileSecondaryAction}
            </div>
          ) : null}
        </div>

        {!heroMap && featured.length > 0 ? (
          <div className="hidden flex-wrap items-center gap-1.5 pt-0.5 lg:flex">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Building2 aria-hidden="true" className="size-3.5" />
              주요 단지:
            </span>
            {featured.map(complex => (
              <span
                key={complex.id}
                className="inline-flex items-center gap-1 rounded-md border border-hairline-soft bg-cream-soft px-2 py-0.5 text-xs text-foreground"
              >
                <span className="font-medium">{complex.name}</span>
                <span className="text-muted-foreground">
                  · {complex.legalDong}
                  {complex.households
                    ? ` ${complex.households.toLocaleString('ko-KR')}세대`
                    : ''}
                </span>
              </span>
            ))}
          </div>
        ) : null}

        {heroMap ?? (
          <ApartmentMapSchematicPreview summary={summary} mapReady={mapReady} />
        )}
      </div>
    </section>
  );
}
