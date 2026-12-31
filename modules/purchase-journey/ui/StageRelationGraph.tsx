import { cn } from '@/shared/ui/class-names';
import type {
  RelationCore,
  RelationItem,
  StageRelation,
} from '../domain/stage-relations.ts';

/** 관계도 좌표. 가로는 1000을 전체 너비로, 세로는 16을 1rem으로 본다. */
const GRAPH_HEIGHT = 336;
const NODE_HEIGHT = 76;
const ROW_STEP = 130;
const NODE_WIDTH = 232;
const CORE = { x: 384, y: 112, height: 112 } as const;
const AFTER_X = 1000 - NODE_WIDTH;
/** 카드 테두리와 연결선 끝 사이 여백 */
const EDGE_GAP = 5;
/** 가운데 상자에서 세 선이 닿는 높이 */
const CORE_PORTS = [148, 168, 188] as const;

const percent = (x: number) => `${x / 10}%`;
const rem = (y: number) => `${y / 16}rem`;

function Arrow({
  x,
  y,
  points,
  isActive,
}: {
  x: number;
  y: number;
  points: string;
  isActive: boolean;
}) {
  return (
    <polygon
      points={points}
      transform={`translate(${x} ${y})`}
      className={cn(
        'transition-colors duration-150 motion-reduce:transition-none',
        isActive ? 'fill-primary-deep' : 'fill-beige-deep'
      )}
    />
  );
}

/** 넓은 화면의 관계도. 왼쪽의 먼저 맞출 일이 가운데로 모이고 오른쪽으로 이어진다. */
export function StageRelationGraph({
  relation,
  selectedId,
  hoveredId = null,
  onSelect,
  onHover,
}: {
  relation: StageRelation;
  selectedId: string;
  hoveredId?: string | null;
  onSelect: (id: string) => void;
  onHover?: (id: string | null) => void;
}) {
  const { before, core, after, mutualId, sequence } = relation;
  const activeSideId =
    hoveredId !== null && hoveredId !== core.id
      ? hoveredId
      : selectedId !== core.id
        ? selectedId
        : null;

  const edges = [before, after].flatMap((items, side) =>
    items.map((item, row) => {
      const nodeY = row * ROW_STEP + NODE_HEIGHT / 2;
      const start =
        side === 0
          ? { x: NODE_WIDTH + EDGE_GAP, y: nodeY }
          : { x: CORE.x + NODE_WIDTH + EDGE_GAP, y: CORE_PORTS[row] };
      const end =
        side === 0
          ? { x: CORE.x - EDGE_GAP, y: CORE_PORTS[row] }
          : { x: AFTER_X - EDGE_GAP, y: nodeY };
      return {
        item,
        start,
        end,
        middleX: (start.x + end.x) / 2,
        middleY: (start.y + end.y) / 2,
        isActive: activeSideId === item.id,
      };
    })
  );

  const sequenceItems = before.some(item => item.id === sequence?.fromId)
    ? before
    : after;
  const sequenceRow = sequenceItems.findIndex(
    item => item.id === sequence?.fromId
  );
  const sequenceX = (sequenceItems === before ? 0 : AFTER_X) + NODE_WIDTH / 2;
  const sequenceY = sequenceRow * ROW_STEP + NODE_HEIGHT + EDGE_GAP;
  const sequenceEndY = (sequenceRow + 1) * ROW_STEP - EDGE_GAP;
  const isSequenceActive =
    activeSideId !== null &&
    sequenceItems
      .slice(sequenceRow, sequenceRow + 2)
      .some(item => item.id === activeSideId);

  const handlePointerEnter = (id: string, pointerType: string) => {
    if (pointerType === 'mouse') onHover?.(id);
  };

  const renderNode = (
    item: RelationCore | RelationItem,
    x: number,
    y: number
  ) => {
    const isCore = item.id === core.id;
    const isSelected = item.id === selectedId;
    const isHovered = item.id === hoveredId;
    return (
      <button
        key={item.id}
        type="button"
        aria-pressed={isSelected}
        onClick={() => onSelect(item.id)}
        onPointerEnter={event => handlePointerEnter(item.id, event.pointerType)}
        onPointerLeave={() => onHover?.(null)}
        className={cn(
          'absolute flex cursor-pointer flex-col justify-center px-4 py-3 text-start break-keep transition-all duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/60 motion-reduce:transition-none',
          isCore
            ? cn(
                'rounded-2xl border-2 text-foreground shadow-card',
                isSelected
                  ? 'border-primary bg-cream'
                  : 'border-beige-deep bg-cream-soft hover:border-primary/50'
              )
            : cn(
                'rounded-xl border bg-canvas text-foreground shadow-subtle hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-card',
                isSelected
                  ? 'border-primary-deep bg-cream-soft shadow-card'
                  : isHovered
                    ? 'border-primary/50'
                    : 'border-hairline'
              )
        )}
        style={{
          left: percent(x),
          top: rem(y),
          width: percent(NODE_WIDTH),
          height: rem(isCore ? CORE.height : NODE_HEIGHT),
        }}
      >
        {isCore ? (
          <span
            aria-hidden="true"
            className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-primary-text"
          >
            <span className="size-1.5 rounded-full bg-primary" />
            {relation.groups[1]}
          </span>
        ) : isSelected ? (
          <span
            aria-hidden="true"
            className="absolute top-2.5 right-2.5 size-2 rounded-full bg-primary"
          />
        ) : null}
        <span
          className={cn(
            'block leading-snug font-bold text-foreground',
            isCore ? 'text-[1.0625rem]' : 'text-[0.95rem]'
          )}
        >
          {item.name}
        </span>
        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground">
          {item.summary}
        </span>
        {'link' in item ? <span className="sr-only">{item.link}</span> : null}
      </button>
    );
  };

  const labelClass = (isActive: boolean) =>
    cn(
      'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-0.5 text-xs leading-snug whitespace-nowrap shadow-2xs transition-colors duration-150 motion-reduce:transition-none',
      isActive
        ? 'border-primary/40 bg-cream-soft font-semibold text-primary-text'
        : 'border-hairline bg-canvas/95 font-medium text-muted-foreground'
    );
  const lineClass = (isActive: boolean) =>
    cn(
      'transition-colors duration-150 motion-reduce:transition-none',
      isActive ? 'stroke-primary-deep' : 'stroke-beige-deep'
    );

  return (
    <div className="rounded-2xl border border-hairline-soft bg-surface/80 p-5 dark:bg-surface/55">
      <div className="mb-3 flex justify-between text-xs font-semibold text-muted-foreground">
        {relation.groups.map((group, index) => (
          <h3
            key={group}
            className={cn(
              'flex items-center justify-center gap-1.5',
              index === 1 && 'text-primary-text'
            )}
            style={{ width: percent(NODE_WIDTH) }}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                index === 1 ? 'bg-primary' : 'bg-beige-deep'
              )}
            />
            {group}
          </h3>
        ))}
      </div>
      <div className="relative" style={{ height: rem(GRAPH_HEIGHT) }}>
        <svg
          aria-hidden="true"
          viewBox={`0 0 1000 ${GRAPH_HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          focusable="false"
        >
          {edges.map(({ item, start, end, middleX, isActive }) => (
            <g key={item.id}>
              <path
                d={`M${start.x} ${start.y}C${middleX} ${start.y} ${middleX} ${end.y} ${end.x} ${end.y}`}
                fill="none"
                strokeWidth={isActive ? 2.2 : 1.5}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className={lineClass(isActive)}
              />
              <circle
                cx={start.x}
                cy={start.y}
                r={2.4}
                className={isActive ? 'fill-primary-deep' : 'fill-beige-deep'}
              />
              <Arrow {...end} points="0,0 -7,-3.8 -7,3.8" isActive={isActive} />
              {item.id === mutualId ? (
                <Arrow
                  {...start}
                  points="0,0 7,-3.8 7,3.8"
                  isActive={isActive}
                />
              ) : null}
            </g>
          ))}
          {sequence ? (
            <>
              <path
                d={`M${sequenceX} ${sequenceY}V${sequenceEndY}`}
                fill="none"
                strokeWidth={isSequenceActive ? 2.2 : 1.5}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className={lineClass(isSequenceActive)}
              />
              <Arrow
                x={sequenceX}
                y={sequenceEndY}
                points="0,0 -3.8,-7 3.8,-7"
                isActive={isSequenceActive}
              />
            </>
          ) : null}
        </svg>
        {edges.map(({ item, middleX, middleY, isActive }) => (
          <span
            key={item.id}
            aria-hidden="true"
            data-relation-label
            className={labelClass(isActive)}
            style={{ left: percent(middleX), top: rem(middleY) }}
          >
            {item.link}
          </span>
        ))}
        {sequence ? (
          <span
            data-relation-label
            className={labelClass(isSequenceActive)}
            style={{
              left: percent(sequenceX),
              top: rem((sequenceY + sequenceEndY) / 2),
            }}
          >
            {sequence.label}
          </span>
        ) : null}
        {before.map((item, row) => renderNode(item, 0, row * ROW_STEP))}
        {renderNode(core, CORE.x, CORE.y)}
        {after.map((item, row) => renderNode(item, AFTER_X, row * ROW_STEP))}
      </div>
    </div>
  );
}
