import type { ReactNode } from 'react';

import { cn } from '@/shared/ui/class-names';
import {
  BAND_PATH,
  BAND_Y,
  LOAN_ARC,
  MAP_HEIGHT,
  MAP_PROPS,
  MAP_WIDTH,
  RETURN_ARC,
  STAGE_COLUMNS,
  type MapPropKind,
} from '../domain/journey-map.ts';

/** 투명 WebP 한 장에 담긴 3×3 미니어처의 [열, 행] 좌표 */
const TILES: Record<MapPropKind, readonly [number, number]> = {
  calculator: [0, 0],
  bank: [1, 0],
  seller: [2, 0],
  broker: [0, 1],
  handover: [1, 1],
  tax: [2, 1],
  registration: [0, 2],
  truck: [1, 2],
  home: [2, 2],
};

function DashedArc({ d }: { d: string }) {
  return (
    <path
      d={d}
      fill="none"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeDasharray="3 6"
      markerEnd="url(#journey-arrow)"
      className="stroke-slate"
    />
  );
}

/** 그림이 이보다 작으면 이름표가 겹쳐 감춘다. rem이라 글자를 키우면 더 넓을 때부터 보인다. */
const MAP_TEXT_CLASS =
  'absolute hidden -translate-x-1/2 -translate-y-1/2 text-sm whitespace-nowrap @min-[47rem]:block';

/** 점선이 없으면 비는 위아래를 잘라낸 범위. 구름 위부터 띠 아래까지다. */
const COMPACT_TOP = 44;
const COMPACT_HEIGHT = 244;

const mapPosition = (x: number, y: number) => ({
  left: `${(x / MAP_WIDTH) * 100}%`,
  top: `${(y / MAP_HEIGHT) * 100}%`,
});

/**
 * 돈의 띠와 그 위의 건물을 한 장에 담은 전체 지도. 고른 단계의 띠를 진하게 칠한다.
 * 모두 장식이며 같은 내용은 아래 목록에 글로 있다.
 */
export function JourneyArtwork({
  selectedIndex,
  hoveredIndex = null,
  compact = false,
  children,
}: {
  selectedIndex: number;
  /** 이름표와 점선, 그만큼의 위아래 여백을 뺀다. */
  compact?: boolean;
  /** 마우스를 올린 단계. 누를 수 있다는 것을 띠와 이름표로 알린다. */
  hoveredIndex?: number | null;
  /** 그림 위에 겹칠 단계별 누르는 구역. 점선 설명은 단계가 아니라 그 위에 둔다. */
  children?: ReactNode;
}) {
  const active = STAGE_COLUMNS[selectedIndex];
  return (
    <div aria-hidden="true" className="@container relative">
      <svg
        viewBox={
          compact
            ? `0 ${COMPACT_TOP} ${MAP_WIDTH} ${COMPACT_HEIGHT}`
            : `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`
        }
        className="block h-auto w-full overflow-visible"
        focusable="false"
      >
        <defs>
          <clipPath id="journey-skyline">
            <rect width={MAP_WIDTH} height={BAND_Y} />
          </clipPath>
          <linearGradient id="journey-band" x2="0" y2="1">
            <stop stopColor="var(--cream-soft)" />
            <stop offset="0.5" stopColor="var(--cream)" />
            <stop offset="1" stopColor="var(--cream-deeper)" />
          </linearGradient>
          <linearGradient
            id="journey-highlight"
            gradientUnits="userSpaceOnUse"
            x1={active.x}
            x2={active.x + active.width}
            className="text-sunshine-500 dark:text-sunshine-800"
          >
            <stop stopColor="currentColor" stopOpacity="0" />
            <stop offset="0.2" stopColor="currentColor" stopOpacity="0.55" />
            <stop offset="0.8" stopColor="currentColor" stopOpacity="0.55" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          {hoveredIndex === null ? null : (
            <clipPath id="journey-hover">
              <rect
                {...STAGE_COLUMNS[hoveredIndex]}
                y={0}
                height={MAP_HEIGHT}
              />
            </clipPath>
          )}
          <marker
            id="journey-arrow"
            viewBox="0 0 10 10"
            refX={7}
            refY={5}
            markerWidth={7}
            markerHeight={7}
            orient="auto-start-reverse"
          >
            <path
              d="M1 1L8 5L1 9"
              fill="none"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-slate"
            />
          </marker>
        </defs>
        <image
          href="/images/purchase-journey/neighborhood.webp"
          y={-34}
          width={MAP_WIDTH}
          height={290}
          preserveAspectRatio="none"
          clipPath="url(#journey-skyline)"
          className="opacity-60 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] dark:opacity-15"
        />
        <path d={BAND_PATH} fill="url(#journey-band)" />
        {hoveredIndex === null ? null : (
          <path
            d={BAND_PATH}
            clipPath="url(#journey-hover)"
            className="fill-sunshine-500/35 dark:fill-sunshine-800/40"
          />
        )}
        <path
          d={BAND_PATH}
          fill="url(#journey-highlight)"
          strokeWidth={1}
          strokeLinejoin="round"
          className="stroke-beige-deep/80"
        />
        {compact ? null : (
          <>
            <DashedArc d={LOAN_ARC.path} />
            <DashedArc d={RETURN_ARC.path} />
          </>
        )}
        <g className="drop-shadow-md drop-shadow-slate/15 dark:drop-shadow-black/25">
          {MAP_PROPS.map(prop => {
            const [column, row] = TILES[prop.kind];
            return (
              <svg
                key={prop.id}
                x={prop.x - prop.size / 2}
                y={prop.y}
                width={prop.size}
                height={prop.size}
                viewBox={`${column} ${row} 1 1`}
                overflow="hidden"
              >
                <image
                  href="/images/purchase-journey/miniatures.webp"
                  width="3"
                  height="3"
                />
              </svg>
            );
          })}
        </g>
      </svg>
      {compact ? null : (
        <MapLabels selectedIndex={selectedIndex} hoveredIndex={hoveredIndex} />
      )}
      {children}
      {compact ? null : <ArcNotes />}
    </div>
  );
}

function MapLabels({
  selectedIndex,
  hoveredIndex,
}: {
  selectedIndex: number;
  hoveredIndex: number | null;
}) {
  return MAP_PROPS.map(prop => (
    <span
      key={prop.id}
      className={cn(
        MAP_TEXT_CLASS,
        'rounded-md border px-2.5 py-1 leading-tight font-semibold',
        prop.stageIndex === selectedIndex
          ? 'border-primary-deep bg-cream text-primary-text'
          : 'border-beige-deep bg-canvas text-foreground',
        prop.stageIndex === hoveredIndex && 'border-primary-deep'
      )}
      style={mapPosition(prop.x, prop.labelY)}
    >
      {prop.label}
    </span>
  ));
}

function ArcNotes() {
  return (
    <>
      <span
        className={cn(MAP_TEXT_CLASS, 'font-medium text-muted-foreground')}
        style={mapPosition(LOAN_ARC.noteX, LOAN_ARC.noteY)}
      >
        대출금은 보통 잔금일에 나와요
      </span>
      <span
        className={cn(MAP_TEXT_CLASS, 'font-medium text-muted-foreground')}
        style={mapPosition(RETURN_ARC.noteX, RETURN_ARC.noteY)}
      >
        대출을 바꿀 땐 은행부터 다시
      </span>
    </>
  );
}
