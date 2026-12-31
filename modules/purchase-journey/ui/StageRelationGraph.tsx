import { cn } from '@/shared/ui/class-names';
import type {
  RelationCore,
  RelationItem,
  StageRelation,
} from '../domain/stage-relations.ts';

/** 관계도 좌표. 가로는 1000을 전체 너비로, 세로는 16을 1rem으로 본다. */
const GRAPH_HEIGHT = 342;
const NODE_HEIGHT = 78;
const ROW_STEP = 132;
const NODE_WIDTH = 230;
const CORE = { x: 385, y: 119, height: 104 } as const;
const AFTER_X = 1000 - NODE_WIDTH;
/** 가운데 상자에서 세 선이 닿는 높이 */
const CORE_PORTS = [151, 171, 191] as const;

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
      className={isActive ? 'fill-primary-text' : 'fill-slate'}
    />
  );
}

/** 넓은 화면의 관계도. 왼쪽의 먼저 맞출 일이 가운데로 모이고 오른쪽으로 이어진다. */
export function StageRelationGraph({
  relation,
  selectedId,
  onSelect,
}: {
  relation: StageRelation;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { before, core, after, mutualId, sequence } = relation;
  const edges = [before, after].flatMap((items, side) =>
    items.map((item, row) => {
      const nodeY = row * ROW_STEP + NODE_HEIGHT / 2;
      const start =
        side === 0
          ? { x: NODE_WIDTH, y: nodeY }
          : { x: CORE.x + NODE_WIDTH, y: CORE_PORTS[row] };
      const end =
        side === 0
          ? { x: CORE.x, y: CORE_PORTS[row] }
          : { x: AFTER_X, y: nodeY };
      return {
        item,
        start,
        end,
        middleX: (start.x + end.x) / 2,
        middleY: (start.y + end.y) / 2,
        isActive: selectedId === core.id || selectedId === item.id,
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
  const sequenceY = sequenceRow * ROW_STEP + NODE_HEIGHT;
  const isSequenceActive = sequenceItems
    .slice(sequenceRow, sequenceRow + 2)
    .some(item => item.id === selectedId);

  const renderNode = (
    item: RelationCore | RelationItem,
    x: number,
    y: number
  ) => {
    const isCore = item.id === core.id;
    const isSelected = item.id === selectedId;
    return (
      <button
        key={item.id}
        type="button"
        aria-pressed={isSelected}
        onClick={() => onSelect(item.id)}
        className={cn(
          'absolute cursor-pointer rounded-xl border px-4 text-start break-keep outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
          isCore
            ? 'border-foreground bg-foreground text-background'
            : 'border-beige-deep bg-background text-foreground hover:border-primary-text',
          isSelected &&
            (isCore
              ? 'ring-2 ring-primary-text ring-offset-3 ring-offset-background'
              : 'border-primary-text bg-cream ring-1 ring-primary-text')
        )}
        style={{
          left: percent(x),
          top: rem(y),
          width: percent(NODE_WIDTH),
          height: rem(isCore ? CORE.height : NODE_HEIGHT),
        }}
      >
        <span className="block text-[1.0625rem] leading-snug font-bold">
          {item.name}
        </span>
        <span
          className={cn(
            'block text-sm leading-snug',
            !isCore && 'text-muted-foreground'
          )}
        >
          {item.summary}
        </span>
        {'link' in item ? <span className="sr-only">{item.link}</span> : null}
      </button>
    );
  };

  const labelClass = (isActive: boolean) =>
    cn(
      'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 bg-background px-1.5 text-sm leading-snug whitespace-nowrap',
      isActive ? 'font-semibold text-primary-text' : 'text-muted-foreground'
    );
  const lineClass = (isActive: boolean) =>
    isActive ? 'stroke-primary-text' : 'stroke-slate/60';

  return (
    <div>
      <div className="mb-2.5 flex justify-between text-sm font-semibold text-muted-foreground">
        {relation.groups.map(group => (
          <h3 key={group} style={{ width: percent(NODE_WIDTH) }}>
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
                strokeWidth={isActive ? 2.5 : 1.8}
                vectorEffect="non-scaling-stroke"
                className={lineClass(isActive)}
              />
              <Arrow {...end} points="0,0 -9,-5 -9,5" isActive={isActive} />
              {item.id === mutualId ? (
                <Arrow {...start} points="0,0 9,-5 9,5" isActive={isActive} />
              ) : null}
            </g>
          ))}
          {sequence ? (
            <>
              <path
                d={`M${sequenceX} ${sequenceY}V${sequenceY + ROW_STEP - NODE_HEIGHT}`}
                fill="none"
                strokeWidth={isSequenceActive ? 2.5 : 1.8}
                vectorEffect="non-scaling-stroke"
                className={lineClass(isSequenceActive)}
              />
              <Arrow
                x={sequenceX}
                y={sequenceY + ROW_STEP - NODE_HEIGHT}
                points="0,0 -5,-9 5,-9"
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
            style={{ left: percent(sequenceX), top: rem(sequenceY + 25) }}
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
