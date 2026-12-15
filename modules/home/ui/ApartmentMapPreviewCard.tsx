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
}

const PIN_POSITIONS = [
  { x: 118, y: 124, labelYOffset: -16 },
  { x: 222, y: 108, labelYOffset: -16 },
  { x: 184, y: 186, labelYOffset: 24 },
] as const;

export function ApartmentMapPreviewCard({
  summary,
}: ApartmentMapPreviewCardProps) {
  const featured = summary.featuredComplexes.slice(0, 3);
  const isCollected = summary.mode === 'collected';

  return (
    <section
      aria-labelledby="home-apartment-map-preview-title"
      data-testid="home-apartment-map-preview"
      className="rounded-2xl border border-hairline-soft bg-surface p-5 shadow-xs sm:p-6"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cream">
              {isCollected
                ? `시범 실데이터 · ${summary.regionLabel}`
                : `시범 검증 · ${summary.regionLabel}`}
            </Badge>
            <span className="text-xs text-muted-foreground">
              단지 {summary.totalCount.toLocaleString('ko-KR')}곳 · 기준일{' '}
              {summary.asOfDate}
            </span>
          </div>

          <div className="space-y-1.5">
            <h2
              id="home-apartment-map-preview-title"
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              마곡나루역 주변 아파트 찾고 매수 자금 바로 계산하기
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {isCollected
                ? '마곡동·방화동·가양동·공항동 공공단지 자료를 지도 흐름으로 둘러보고, 희망 매수가에 맞춘 취득세·대출·총 필요 자금을 바로 확인하세요.'
                : '지도로 아파트 단지를 선택하고 희망 매수가와 대출 조건에 맞춘 매수 자금을 바로 확인하세요.'}
            </p>
          </div>

          <a
            href="/home-buying/apartments"
            data-testid="home-apartment-map-search-link"
            className="group flex flex-col gap-2.5 rounded-xl border border-beige-deep bg-cream-soft p-3 transition-colors hover:border-primary/50 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex min-w-0 items-center gap-2.5 text-sm text-muted-foreground">
              <Search
                aria-hidden="true"
                className="size-4 shrink-0 text-primary"
              />
              <span className="truncate">
                마곡엠밸리, ㅁㄱㅇㅂㄹ, 방화동 등 단지명·초성으로 검색
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity group-hover:opacity-95">
              지도에서 아파트 찾기
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </span>
          </a>

          {featured.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Building2 aria-hidden="true" className="size-3.5" />
                주요 단지:
              </span>
              {featured.map(complex => (
                <span
                  key={complex.id}
                  className="inline-flex items-center gap-1 rounded-md border border-hairline-soft bg-cream-soft px-2.5 py-1 text-xs text-foreground"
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
        </div>

        <div className="lg:col-span-5">
          <a
            href="/home-buying/apartments"
            data-testid="home-apartment-map-preview-card"
            aria-label="마곡나루역 주변 아파트 지도 검색 화면 열기"
            className="group block overflow-hidden rounded-xl border border-beige-deep bg-cream-soft transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden">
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
                    <g
                      key={complex.id}
                      transform={`translate(${pos.x} ${pos.y})`}
                    >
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

              <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2 rounded-lg border border-beige-deep bg-surface/95 px-3 py-2 text-xs shadow-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <MapPin
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-primary"
                  />
                  클릭하면 실제 지도·자금 계산 화면으로 이동
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </div>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
