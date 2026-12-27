import type { ShapeTone } from './item-shape.ts';
import type { Vector } from './scene-model.ts';

type Axis = 0 | 1 | 2;

export interface SmoothPart<Tone extends string = ShapeTone> {
  center: Vector;
  size: Vector;
  tone: Tone;
  roundAxis?: Axis;
  hole?: number;
  tilt?: { axis: 0 | 2; angle: number; length: number; thickness: number };
}

interface Run {
  members: SmoothPart[];
  part: SmoothPart;
}

/**
 * 짐 모양은 둥근 것과 비스듬한 것을 작은 상자로 흉내 낸다. 계단처럼 보이지 않게
 * 그 상자 묶음을 찾아 원기둥, 고리, 기울인 막대 하나로 바꾼다. 짐을 바로 세운 채로 넘긴다.
 *
 * 부품은 { center, size, tone }이고 축은 [가로, 높이, 깊이]다. 바뀐 부품에는
 * - roundAxis: 원기둥의 축. hole이 있으면 안쪽 반지름만큼 뚫린 고리다.
 * - tilt: { axis, angle, length, thickness }만큼 기울인 막대다.
 * center와 size는 늘 화면 맞춤에 쓸 수 있는 바깥 경계다.
 */
const near = (a: number, b: number, tolerance = 1e-3) =>
  Math.abs(a - b) < 1e-6 + Math.abs(b) * tolerance;

const PLATE_DEGREES = [15, 30, 45, 60, 75];
const PLATE_AXES: [Axis, Axis][] = [
  [0, 1],
  [1, 0],
  [0, 2],
  [2, 0],
  [1, 2],
  [2, 1],
];

/** 중심이 같은 상자 다섯 개로 흉내 낸 원판. */
function toPlate(group: SmoothPart[]): SmoothPart | null {
  const [first] = group;
  if (
    group.length < PLATE_DEGREES.length ||
    group.some(
      ({ tone, center }) =>
        tone !== first.tone ||
        !center.every((value, axis) => near(value, first.center[axis]))
    )
  )
    return null;
  const radians = PLATE_DEGREES.map(degree => (degree * Math.PI) / 180);
  for (const [along, across] of PLATE_AXES) {
    const a = first.size[along] / Math.cos(radians[0]);
    const b = first.size[across] / Math.sin(radians[0]);
    if (
      group.every(
        ({ size }, index) =>
          near(size[along], a * Math.cos(radians[index])) &&
          near(size[across], b * Math.sin(radians[index]))
      )
    ) {
      const size: Vector = [...first.size];
      size[along] = a;
      size[across] = b;
      return { ...first, size, roundAxis: (3 - along - across) as Axis };
    }
  }
  return null;
}

function smoothPlates(parts: SmoothPart[]): SmoothPart[] {
  const result: SmoothPart[] = [];
  for (let index = 0; index < parts.length; ) {
    const plate = toPlate(parts.slice(index, index + PLATE_DEGREES.length));
    result.push(plate ?? parts[index]);
    index += plate ? PLATE_DEGREES.length : 1;
  }
  return result;
}

const roundKey = (value: number) => Math.round(value * 1e5);

/** 좌우 한 쌍이 번갈아 나와도 이어지게 같은 자리·같은 두께끼리 모은다. */
function groupBy(
  parts: SmoothPart[],
  toKey: (part: SmoothPart) => string
): SmoothPart[][] {
  const groups = new Map<string, SmoothPart[]>();
  for (const part of parts) {
    const key = toKey(part);
    groups.set(key, [...(groups.get(key) ?? []), part]);
  }
  return [...groups.values()];
}

const isBox = (part: SmoothPart) => part.roundAxis === undefined && !part.tilt;

/** 묶음마다 만든 부품을 묶음의 첫 부품 자리에 넣는다. */
function replaceRuns(parts: SmoothPart[], runs: Run[]): SmoothPart[] {
  const replacement = new Map<SmoothPart, SmoothPart[]>();
  for (const { members, part } of runs)
    members.forEach((member, index) =>
      replacement.set(member, index === 0 ? [part] : [])
    );
  return parts.flatMap(part => replacement.get(part) ?? [part]);
}

/** 가로줄을 쌓아 흉내 낸 바퀴. 줄마다 폭이 원과 맞을 때만 바꾼다. */
function toWheel(rows: SmoothPart[][], axis: 0 | 2): SmoothPart | null {
  if (rows.length < 7) return null;
  const across = 2 - axis;
  const height = rows[0][0].size[1];
  const radius = (rows.length * height) / 2;
  const middleY =
    (rows[0][0].center[1] + rows[rows.length - 1][0].center[1]) / 2;
  const spans = rows.map(row => ({
    from: Math.min(...row.map(p => p.center[across] - p.size[across] / 2)),
    to: Math.max(...row.map(p => p.center[across] + p.size[across] / 2)),
  }));
  const middle = (spans[0].from + spans[0].to) / 2;
  const isRound = rows.every((row, index) => {
    const offset = row[0].center[1] - middleY;
    const half = Math.sqrt(Math.max(radius ** 2 - offset ** 2, 0));
    return (
      near(spans[index].from, middle - half, 0.01) &&
      near(spans[index].to, middle + half, 0.01)
    );
  });
  if (!isRound) return null;
  const centerRow = rows[(rows.length - 1) / 2];
  const hole =
    centerRow.length === 2
      ? Math.abs(centerRow[1].center[across] - centerRow[0].center[across]) -
        (centerRow[0].size[across] + centerRow[1].size[across]) / 2
      : 0;
  const [first] = rows[0];
  const center: Vector = [...first.center];
  center[1] = middleY;
  center[across] = middle;
  const size: Vector = [radius * 2, radius * 2, radius * 2];
  size[axis] = first.size[axis];
  return { center, size, tone: first.tone, roundAxis: axis, hole: hole / 2 };
}

function smoothWheels(parts: SmoothPart[], axis: 0 | 2): SmoothPart[] {
  const runs: Run[] = [];
  const groups = groupBy(parts.filter(isBox), ({ tone, center, size }) =>
    [tone, ...[center[axis], size[axis], size[1]].map(roundKey)].join()
  );
  for (const group of groups) {
    let rows: SmoothPart[][] = [];
    const finish = () => {
      const part = rows.length % 2 === 1 ? toWheel(rows, axis) : null;
      if (part) runs.push({ members: rows.flat(), part });
      rows = [];
    };
    for (const part of group) {
      const previous = rows.at(-1)?.[0];
      const rise = previous ? part.center[1] - previous.center[1] : 0;
      if (previous && near(rise, 0)) rows[rows.length - 1].push(part);
      else {
        if (previous && !near(rise, part.size[1], 0.01)) finish();
        rows.push([part]);
      }
    }
    finish();
  }
  return replaceRuns(parts, runs);
}

const MIN_BAR_STEPS = 4;

/** 같은 상자를 같은 간격으로 비스듬히 늘어놓아 흉내 낸 막대. */
function toBar(members: SmoothPart[], axis: 0 | 2): SmoothPart {
  const [first] = members;
  const last = members[members.length - 1];
  const across = 2 - axis;
  const run = last.center[across] - first.center[across];
  const rise = last.center[1] - first.center[1];
  const thickness = Math.min(first.size[1], first.size[across]);
  const center = first.center.map((v, i) => (v + last.center[i]) / 2) as Vector;
  const size = first.size.map(
    (v, i) => v + Math.abs(last.center[i] - first.center[i])
  ) as Vector;
  return {
    center,
    size,
    tone: first.tone,
    tilt: {
      axis,
      angle: Math.atan2(rise, run),
      length: Math.hypot(run, rise) + thickness,
      thickness,
    },
  };
}

function smoothBars(parts: SmoothPart[], axis: 0 | 2): SmoothPart[] {
  const across = 2 - axis;
  const runs: Run[] = [];
  const groups = groupBy(parts.filter(isBox), ({ tone, center, size }) =>
    [tone, ...[center[axis], ...size].map(roundKey)].join()
  );
  for (const group of groups) {
    let members: SmoothPart[] = [];
    const finish = () => {
      if (members.length > MIN_BAR_STEPS)
        runs.push({ members, part: toBar(members, axis) });
      members = [];
    };
    const stepOf = (from: SmoothPart, to: SmoothPart) => [
      to.center[across] - from.center[across],
      to.center[1] - from.center[1],
    ];
    for (const part of group) {
      const previous = members.at(-1);
      if (previous) {
        const step = stepOf(previous, part);
        const isSlanted = step.every(value => Math.abs(value) > 1e-5);
        const isTouching =
          Math.abs(step[0]) <= part.size[across] * 1.01 &&
          Math.abs(step[1]) <= part.size[1] * 1.01;
        const isSteady =
          members.length < 2 ||
          stepOf(members[members.length - 2], previous).every((value, index) =>
            near(value, step[index], 0.01)
          );
        if (!isSlanted || !isTouching || !isSteady) {
          finish();
        }
      }
      members.push(part);
    }
    finish();
  }
  return replaceRuns(parts, runs);
}

export function smoothParts(parts: SmoothPart[]): SmoothPart[] {
  return ([0, 2] as const).reduce(
    (current, axis) => smoothBars(smoothWheels(current, axis), axis),
    smoothPlates(parts)
  );
}
