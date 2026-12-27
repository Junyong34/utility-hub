import type { ItemSize } from '../../domain/types.ts';

const PERSON_MM = 1_700;
const PERSON_WIDTH_MM = 460;
const GAP_MM = 220;

/** 짐의 앞면과 키 170cm인 사람을 같은 축척으로 그린다. */
export function SizeComparison({
  size: { widthMm, heightMm },
  className,
}: {
  size: Pick<ItemSize, 'widthMm' | 'heightMm'>;
  className?: string;
}) {
  const height = Math.max(PERSON_MM, heightMm) + 60;
  const width = PERSON_WIDTH_MM + GAP_MM + Math.max(widthMm, 1) + 60;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className={className}
    >
      <g
        transform={`translate(0 ${height - PERSON_MM - 20})`}
        className="fill-muted-foreground/45"
      >
        <circle cx={PERSON_WIDTH_MM / 2} cy={125} r={125} />
        <path d="M110 290 H350 Q460 290 460 400 V880 Q460 930 415 930 T370 880 V1650 Q370 1700 305 1700 T240 1650 V1010 H220 V1650 Q220 1700 155 1700 T90 1650 V880 Q90 930 45 930 T0 880 V400 Q0 290 110 290 Z" />
      </g>
      {widthMm > 0 && heightMm > 0 ? (
        <rect
          x={PERSON_WIDTH_MM + GAP_MM}
          y={height - heightMm - 20}
          width={widthMm}
          height={heightMm}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          className="fill-cream-deeper stroke-primary-deep dark:stroke-primary"
        />
      ) : null}
    </svg>
  );
}
