import {
  fitDistance,
  unionBoxes,
  type SceneBox,
  type SceneTruck,
  type SceneUnit,
  type Vector,
} from './scene-model.ts';

/**
 * 실은 짐을 차 옆 바닥에 꺼내 놓는 좌표와 움직임.
 * 내용 확인용 표시다. 실제 하차 순서나 적재 가능성을 뜻하지 않으며 원본 배치를 바꾸지 않는다.
 */

/** 꺼낸 짐을 비스듬히 내려다보는 방향. 짐 사이 간격도 이 각도로 계산한다. */
export const CARGO_VIEW_DIRECTION: Vector = [0.35, 0.85, 1];
export const CARGO_MOVE_MS = 600;

const SIDE_GAP = 0.3;
const SPACING = 0.15;
const FLOOR_MARGIN = 0.15;
const OUTSIDE_GAP = 0.2;
/** 차 길이 대비 한 줄의 너비 후보. */
const ROW_WIDTH_RATIOS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];

const MOVE_START_MS = 80;
const MOVE_DURATION_MS = 300;
const MAX_STAGGER_MS = 80;
const STAGGER_GROUP = 3;
const LIFT = 0.12;

export interface CargoGroup {
  key: string;
  label: string;
  /** 놓인 순서. 길이가 차에 실린 수다. */
  unitIds: string[];
}

export interface CargoLayout {
  slot: number;
  /** 실은 위치에서 바닥 위치까지 unitId별 이동량. */
  offsets: Map<string, Vector>;
  delays: Map<string, number>;
  /** 전체 보기에서 못 실은 짐을 이 차 옆으로 모으는 이동량. */
  outsideOffset: Vector;
  outsideIds: Set<string>;
  groups: CargoGroup[];
  floor: SceneBox;
  /** 차, 꺼낸 짐, 못 실은 짐을 모두 담는 범위. */
  bounds: SceneBox;
}

const minOf = (box: SceneBox, axis: 0 | 1 | 2) =>
  box.center[axis] - box.size[axis] / 2;
const maxOf = (box: SceneBox, axis: 0 | 1 | 2) =>
  box.center[axis] + box.size[axis] / 2;
const height = (unit: SceneUnit) => unit.box.size[1];

/** 같은 입력 행의 같은 부품끼리 모으고 키 큰 묶음을 차 쪽에 둔다. */
function groupUnits(units: SceneUnit[]) {
  const groups = new Map<string, SceneUnit[]>();
  for (const unit of units) {
    const key = `${unit.colorIndex}:${unit.label}`;
    const members = groups.get(key);
    if (members) members.push(unit);
    else groups.set(key, [unit]);
  }
  return [...groups]
    .map(([key, members]) => ({
      key,
      members: members.sort(
        (a, b) =>
          height(b) - height(a) ||
          a.unitId.localeCompare(b.unitId, 'en', { numeric: true })
      ),
    }))
    .sort(
      (a, b) =>
        height(b.members[0]) - height(a.members[0]) ||
        a.members[0].colorIndex - b.members[0].colorIndex ||
        a.key.localeCompare(b.key)
    );
}

interface Spot {
  unit: SceneUnit;
  x: number;
  z: number;
}

/** 한 줄 안에서는 키가 오른쪽으로 갈수록 작아지게, 앞줄은 뒷줄 윗면을 가리지 않게 띄운다. */
function placeRows(units: SceneUnit[], rowWidth: number): Spot[] {
  const depthPerHeight = CARGO_VIEW_DIRECTION[2] / CARGO_VIEW_DIRECTION[1];
  const spots: Spot[] = [];
  let x = 0;
  let rowStart = 0;
  let rowEnd = 0;
  let previousHeight = Infinity;

  for (const unit of units) {
    const [width, unitHeight, depth] = unit.box.size;
    const isNewRow =
      x > 0 && (x + width > rowWidth || unitHeight > previousHeight + 1e-9);
    if (isNewRow) {
      rowStart = spots.reduce((start, spot) => {
        const rise = unitHeight - height(spot.unit);
        return rise > 0
          ? Math.max(start, spot.z + rise * depthPerHeight + 0.01)
          : start;
      }, rowEnd + SPACING);
      x = 0;
    }
    spots.push({ unit, x: x + width / 2, z: rowStart + depth / 2 });
    x += width + SPACING;
    rowEnd = Math.max(rowEnd, rowStart + depth);
    previousHeight = unitHeight;
  }
  return spots;
}

export function layoutCargo({
  entry,
  outside,
  aspect,
  gatherOutside = false,
}: {
  entry: SceneTruck;
  outside: SceneUnit[];
  /** 조작부를 뺀 화면의 가로세로 비율. */
  aspect: number;
  /** 여러 대를 함께 볼 때 멀리 있는 못 실은 짐을 이 차 옆으로 모은다. */
  gatherOutside?: boolean;
}): CargoLayout {
  const { truck } = entry;
  const groups = groupUnits(entry.placed);
  const units = groups.flatMap(({ members }) => members);
  const rearX = maxOf(truck.cargo, 0);
  const sideZ = maxOf(truck.cargo, 2) + SIDE_GAP;
  const truckLength = truck.cargo.size[0];

  const outsideOffset: Vector = [0, 0, 0];
  if (gatherOutside && outside.length > 0) {
    const zone = unionBoxes(outside.map(unit => unit.box));
    const doorEnd = Math.max(
      rearX,
      ...truck.doorLeaves.map(leaf => maxOf(leaf, 0))
    );
    outsideOffset[0] = doorEnd + OUTSIDE_GAP - minOf(zone, 0);
    outsideOffset[2] = maxOf(truck.cargo, 2) - maxOf(zone, 2);
  }
  const fixedBoxes = [
    truck.cargo,
    truck.cab,
    ...truck.doorLeaves,
    ...outside.map(({ box }) => shiftBox(box, outsideOffset)),
  ];

  const candidates = ROW_WIDTH_RATIOS.map(ratio => {
    const spots = placeRows(units, truckLength * ratio);
    const width = Math.max(
      0,
      ...spots.map(({ unit, x }) => x + unit.box.size[0] / 2)
    );
    const depth = Math.max(
      0,
      ...spots.map(({ unit, z }) => z + unit.box.size[2] / 2)
    );
    // 후문 쪽 바닥은 못 실은 짐 자리다. 줄이 길면 운전석 쪽으로 늘린다.
    const right = Math.min(truck.cargo.center[0] + width / 2, rearX);
    const floor: SceneBox = {
      center: [right - width / 2, truck.groundY - 0.01, sideZ + depth / 2],
      size: [width + FLOOR_MARGIN * 2, 0.01, depth + FLOOR_MARGIN * 2],
    };
    const boxes = spots.map(
      ({ unit, x, z }): SceneBox => ({
        center: [
          right - width + x,
          truck.groundY + height(unit) / 2,
          sideZ + z,
        ],
        size: unit.box.size,
      })
    );
    const bounds = unionBoxes([...fixedBoxes, floor, ...boxes]);
    return {
      floor,
      boxes,
      bounds,
      distance: fitDistance(bounds, CARGO_VIEW_DIRECTION, 35, aspect),
    };
  });
  const best = candidates.reduce((a, b) =>
    b.distance < a.distance - 1e-6 ? b : a
  );

  const nearestFirst = [...units].sort(
    (a, b) =>
      maxOf(b.box, 2) - maxOf(a.box, 2) || a.unitId.localeCompare(b.unitId)
  );
  const lastStep = Math.max(1, Math.ceil(units.length / STAGGER_GROUP) - 1);

  return {
    slot: entry.slot,
    offsets: new Map(
      units.map((unit, index) => [
        unit.unitId,
        best.boxes[index].center.map(
          (value, axis) => value - unit.box.center[axis]
        ) as Vector,
      ])
    ),
    delays: new Map(
      nearestFirst.map((unit, index) => [
        unit.unitId,
        (Math.floor(index / STAGGER_GROUP) / lastStep) * MAX_STAGGER_MS,
      ])
    ),
    outsideOffset,
    outsideIds: new Set(outside.map(unit => unit.unitId)),
    groups: groups.map(({ key, members }) => ({
      key,
      label: members[0].label,
      unitIds: members.map(unit => unit.unitId),
    })),
    floor: best.floor,
    bounds: best.bounds,
  };
}

function shiftBox({ center, size }: SceneBox, offset: Vector): SceneBox {
  return {
    center: center.map((value, axis) => value + offset[axis]) as Vector,
    size,
  };
}

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
const smooth = (value: number) => value * value * (3 - 2 * value);
const ORIGIN: Vector = [0, 0, 0];

export interface CargoView {
  layout: CargoLayout;
  open: boolean;
}

/**
 * 적재(0)와 꺼냄(1) 사이의 진행률 하나를 관리한다.
 * 프레임마다 바뀌므로 React 상태로 두지 않고, 그리는 쪽이 구독해 같은 값을 읽는다.
 */
export class CargoMotion {
  progress = 0;
  private target = 0;
  private layout: CargoLayout | null = null;
  private readonly listeners = new Set<() => void>();

  get moving() {
    return this.progress !== this.target;
  }

  get remainingMs() {
    return Math.abs(this.target - this.progress) * CARGO_MOVE_MS;
  }

  /** null이면 전환을 버리고 바로 실은 상태로 둔다. */
  show(view: CargoView | null) {
    if (view?.layout.slot !== this.layout?.slot) this.progress = 0;
    this.layout = view?.layout ?? null;
    this.target = view?.open ? 1 : 0;
    this.emit();
  }

  advance(elapsedMs: number) {
    const step = elapsedMs / CARGO_MOVE_MS;
    this.progress =
      this.target > this.progress
        ? Math.min(this.progress + step, this.target)
        : Math.max(this.progress - step, this.target);
    this.emit();
  }

  offsetOf(unitId: string): Vector {
    const { layout, progress } = this;
    if (!layout || progress === 0) return ORIGIN;
    const goal = layout.outsideIds.has(unitId)
      ? layout.outsideOffset
      : layout.offsets.get(unitId);
    if (!goal) return ORIGIN;
    if (progress === 1) return goal;

    const delay = layout.delays.get(unitId) ?? 0;
    const local = clamp01(
      (progress * CARGO_MOVE_MS - MOVE_START_MS - delay) / MOVE_DURATION_MS
    );
    const across = smooth(local);
    // 차 바닥을 뚫고 내려가지 않게 옆으로 먼저 나온 뒤 내려놓는다.
    const down = smooth(clamp01((local - 0.35) / 0.65));
    const lift = layout.delays.has(unitId)
      ? LIFT * Math.sin(Math.PI * local)
      : 0;
    return [goal[0] * across, goal[1] * down + lift, goal[2] * across];
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    for (const listener of this.listeners) listener();
  }
}
