import type {
  CombinationResult,
  Orientation,
  PlanResult,
  TransportUnit,
  UnplacedUnit,
  VehicleSpec,
} from '../../domain/types.ts';
import {
  ITEM_SHAPES,
  pickItemShape,
  type ItemShape,
  type ShapePart,
  type ShapeTone,
} from './item-shape.ts';

export type Vector = [number, number, number];

/** 장면 좌표(m)의 중심점과 크기. */
export interface SceneBox {
  center: Vector;
  size: Vector;
}

interface VehicleVector {
  x: number;
  y: number;
  z: number;
}

export interface ScenePart {
  box: SceneBox;
  tone: ShapeTone;
}

export interface SceneUnit {
  unitId: string;
  label: string;
  shape: ItemShape;
  /** 계산에 쓴 포장 경계. */
  box: SceneBox;
  parts: ScenePart[];
  /** 높이 방향이 바닥을 향하지 않게 놓였다. */
  lying: boolean;
  /** 같은 행은 같은 색이다. */
  colorIndex: number;
  /** 같은 행의 이웃을 구분하는 명도 단계. */
  shade: number;
}

export interface UnplacedEntry {
  number: number;
  unitId: string;
  label: string;
  reason: UnplacedUnit['reason'];
}

export type SceneModel =
  | {
      kind: 'load';
      vehicle: VehicleSpec;
      slot: number;
      slotCount: number;
      placed: SceneUnit[];
      /** 차량 밖에 그리는 미배치 짐. 적재 좌표가 아니다. */
      outside: SceneUnit[];
      /** 운전석과 바깥에 놓인 짐까지 포함한 장면 전체. */
      bounds: SceneBox;
      truck: TruckBody;
      unplaced: UnplacedEntry[];
    }
  | {
      kind: 'empty';
      reason: 'rejected' | 'error' | 'no-result';
      unplaced: UnplacedEntry[];
    };

/** 차량 없이 짐만 바닥에 늘어놓은 장면. 적재 결과가 아니다. */
export interface FloorScene {
  kind: 'floor';
  placed: SceneUnit[];
  floor: SceneBox;
  bounds: SceneBox;
}

export interface TruckBody {
  cargo: SceneBox;
  floor: SceneBox;
  door: SceneBox;
  /** 바깥으로 90° 연 문짝. */
  doorLeaves: SceneBox[];
  chassis: SceneBox;
  cab: SceneBox;
  windshield: SceneBox;
  sideWindow: SceneBox;
  bumper: SceneBox;
  wheels: { center: Vector; radius: number; width: number }[];
  groundY: number;
}

export interface InstanceGroup {
  /** null이면 크기 1인 상자를 늘려 그린다. */
  size: Vector | null;
  instances: {
    box: SceneBox;
    tone: ShapeTone;
    colorIndex: number;
    shade: number;
  }[];
}

const UNKNOWN_LABEL = '이름을 알 수 없는 짐';
const SHADE_STEPS = 3;
const MAX_INSTANCE_GROUPS = 48;
/** 열린 문짝 끝에서 띄우는 거리. */
const OUTSIDE_GAP_MM = 200;
const OUTSIDE_SPACING_MM = 200;
const OUTSIDE_LIMIT = 12;
const FLOOR_SPACING_MM = 250;
const MIN_FLOOR_LENGTH_MM = 4000;

/**
 * 적재함 좌표 (x 길이, y 폭, z 높이)mm를 장면의 (x, z, −y)m로 바꾼다.
 * 축과 단위 변환은 이 함수에서만 한다.
 */
export function toSceneBox(
  min: VehicleVector,
  extent: VehicleVector
): SceneBox {
  return {
    center: [
      (min.x + extent.x / 2) / 1000,
      (min.z + extent.z / 2) / 1000,
      -(min.y + extent.y / 2) / 1000,
    ],
    size: [extent.x / 1000, extent.z / 1000, extent.y / 1000],
  };
}

const ITEM_AXIS = { w: 0, d: 1, h: 2 } as const;

function buildParts(
  shape: ItemShape,
  min: VehicleVector,
  extent: VehicleVector,
  orientation: Orientation
): ScenePart[] {
  const axes = [...orientation].map(
    axis => ITEM_AXIS[axis as keyof typeof ITEM_AXIS]
  );
  /** 앞면(깊이 0)이 차량 앞이나 바닥 대신 후문이나 위를 보게 뒤집는다. */
  const range = (part: ShapePart, vehicleAxis: 0 | 1 | 2) => {
    const axis = axes[vehicleAxis];
    const flipped = axis === ITEM_AXIS.d && vehicleAxis !== 1;
    return flipped
      ? [1 - part.max[axis], 1 - part.min[axis]]
      : [part.min[axis], part.max[axis]];
  };

  return ITEM_SHAPES[shape].map(part => {
    const [x, y, z] = [range(part, 0), range(part, 1), range(part, 2)];
    return {
      tone: part.tone,
      box: toSceneBox(
        {
          x: min.x + x[0] * extent.x,
          y: min.y + y[0] * extent.y,
          z: min.z + z[0] * extent.z,
        },
        {
          x: (x[1] - x[0]) * extent.x,
          y: (y[1] - y[0]) * extent.y,
          z: (z[1] - z[0]) * extent.z,
        }
      ),
    };
  });
}

function buildTruckBody(vehicle: VehicleSpec): TruckBody {
  const { length, width, height } = vehicle.innerMm;
  const bed = Math.min(Math.max(width * 0.48, 420), 950);
  const cabLength = Math.min(Math.max(width * 0.85, 700), 1900);
  const cabGap = width * 0.06;
  const cabFront = -(cabGap + cabLength);
  const cabBottom = -bed * 0.72;
  const cabHeight = -cabBottom + Math.min(height * 0.72, width * 0.85);
  const cab = { x: cabFront, y: width * 0.03, z: cabBottom };
  const cabWidth = width * 0.94;
  const radius = bed * 0.42;
  const wheelWidth = width * 0.16;
  const wheelXs = [cabFront + cabLength * 0.45, length * 0.76];

  return {
    cargo: toSceneBox({ x: 0, y: 0, z: 0 }, { x: length, y: width, z: height }),
    floor: toSceneBox({ x: 0, y: 0, z: -40 }, { x: length, y: width, z: 38 }),
    door: toSceneBox(
      { x: length, y: (width - vehicle.doorMm.width) / 2, z: 0 },
      { x: 0, y: vehicle.doorMm.width, z: vehicle.doorMm.height }
    ),
    doorLeaves: [
      (width - vehicle.doorMm.width) / 2,
      (width + vehicle.doorMm.width) / 2,
    ].map(y =>
      toSceneBox(
        { x: length, y: y - 8, z: 0 },
        { x: vehicle.doorMm.width / 2, y: 16, z: vehicle.doorMm.height }
      )
    ),
    chassis: toSceneBox(
      { x: cabFront + cabLength * 0.5, y: width * 0.22, z: -bed * 0.45 },
      {
        x: length - cabFront - cabLength * 0.5,
        y: width * 0.56,
        z: bed * 0.45 - 42,
      }
    ),
    cab: toSceneBox(cab, { x: cabLength, y: cabWidth, z: cabHeight }),
    windshield: toSceneBox(
      {
        x: cabFront - 12,
        y: cab.y + cabWidth * 0.08,
        z: cabBottom + cabHeight * 0.52,
      },
      { x: 24, y: cabWidth * 0.84, z: cabHeight * 0.38 }
    ),
    sideWindow: toSceneBox(
      {
        x: cabFront + cabLength * 0.14,
        y: cab.y - 10,
        z: cabBottom + cabHeight * 0.54,
      },
      { x: cabLength * 0.5, y: cabWidth + 20, z: cabHeight * 0.34 }
    ),
    bumper: toSceneBox(
      { x: cabFront - 40, y: cab.y, z: cabBottom },
      { x: 80, y: cabWidth, z: cabHeight * 0.14 }
    ),
    wheels: wheelXs.flatMap(x =>
      [wheelWidth * 0.5, width - wheelWidth * 0.5].map(y => ({
        center: toSceneBox({ x, y, z: -bed + radius }, { x: 0, y: 0, z: 0 })
          .center,
        radius: radius / 1000,
        width: wheelWidth / 1000,
      }))
    ),
    groundY: -bed / 1000,
  };
}

function unionBoxes(boxes: SceneBox[]): SceneBox {
  const range = [0, 1, 2].map(axis => [
    Math.min(...boxes.map(box => box.center[axis] - box.size[axis] / 2)),
    Math.max(...boxes.map(box => box.center[axis] + box.size[axis] / 2)),
  ]);
  return {
    center: range.map(([min, max]) => (min + max) / 2) as Vector,
    size: range.map(([min, max]) => max - min) as Vector,
  };
}

/** 뒷문 뒤 바닥에 세워 둔다. 자리가 모자라면 나머지는 목록으로만 알린다. */
function layoutOutside(
  units: TransportUnit[],
  vehicle: VehicleSpec,
  groundMm: number
): { unit: TransportUnit; min: VehicleVector }[] {
  const { length, width } = vehicle.innerMm;
  const zoneWidth = Math.max(width, 2000);
  const result: { unit: TransportUnit; min: VehicleVector }[] = [];
  const start = length + vehicle.doorMm.width / 2 + OUTSIDE_GAP_MM;
  let x = start;
  let y = 0;
  let rowDepth = 0;

  for (const unit of units.slice(0, OUTSIDE_LIMIT)) {
    const { widthMm, depthMm } = unit.packedSize;
    if (y > 0 && y + depthMm > zoneWidth) {
      x += rowDepth + OUTSIDE_SPACING_MM;
      y = 0;
      rowDepth = 0;
    }
    if (result.length > 0 && x + widthMm > start + length) break;
    result.push({ unit, min: { x, y, z: groundMm } });
    y += depthMm + OUTSIDE_SPACING_MM;
    rowDepth = Math.max(rowDepth, widthMm);
  }
  return result;
}

export interface SceneModelInput {
  units: TransportUnit[];
  vehicles: VehicleSpec[];
  plan: PlanResult;
  combinationId: string;
  activeSlot: number;
  pickShape?: (unit: Pick<TransportUnit, 'itemId' | 'label'>) => ItemShape;
}

function emptyReason(
  result: CombinationResult | undefined
): 'rejected' | 'error' | 'no-result' | null {
  if (!result) return 'no-result';
  if (result.status === 'error') return 'error';
  if (result.status === 'rejected') return 'rejected';
  return null;
}

/** 같은 행은 같은 색, 같은 행의 이웃은 다른 명도로 만드는 함수를 돌려준다. */
function createSceneUnitBuilder(
  units: TransportUnit[],
  pickShape: NonNullable<SceneModelInput['pickShape']>
) {
  const unitById = new Map(units.map(unit => [unit.id, unit]));
  const colorByRow = new Map<string, number>();
  const orderById = new Map<string, number>();
  const countByRow = new Map<string, number>();
  for (const unit of units) {
    if (!colorByRow.has(unit.rowId))
      colorByRow.set(unit.rowId, colorByRow.size);
    const order = countByRow.get(unit.rowId) ?? 0;
    orderById.set(unit.id, order);
    countByRow.set(unit.rowId, order + 1);
  }

  return (
    unitId: string,
    min: VehicleVector,
    extent: VehicleVector,
    orientation: Orientation
  ): SceneUnit => {
    const unit = unitById.get(unitId);
    const shape = unit ? pickShape(unit) : 'crate';
    return {
      unitId,
      label: unit?.label ?? UNKNOWN_LABEL,
      shape,
      box: toSceneBox(min, extent),
      parts: buildParts(shape, min, extent, orientation),
      lying: orientation[2] !== 'h',
      colorIndex: colorByRow.get(unit?.rowId ?? '') ?? 0,
      shade: (orderById.get(unitId) ?? 0) % SHADE_STEPS,
    };
  };
}

/**
 * 짐을 담은 순서대로 바닥에 세워 늘어놓는다. 쌓거나 돌리지 않아
 * 차량에 실은 모습으로 보이지 않게 한다.
 */
export function buildFloorModel(
  units: TransportUnit[],
  pickShape: NonNullable<SceneModelInput['pickShape']> = pickItemShape
): FloorScene {
  const toSceneUnit = createSceneUnitBuilder(units, pickShape);
  const area = units.reduce(
    (sum, { packedSize: { widthMm, depthMm } }) =>
      sum + (widthMm + FLOOR_SPACING_MM) * (depthMm + FLOOR_SPACING_MM),
    0
  );
  // 짐을 하나 더할 때마다 자리가 전부 바뀌지 않게 1m 단위로만 넓힌다.
  const rowLength = Math.max(
    MIN_FLOOR_LENGTH_MM,
    Math.ceil(Math.sqrt(area * 1.6) / 1000) * 1000
  );
  let x = FLOOR_SPACING_MM;
  let y = FLOOR_SPACING_MM;
  let rowDepth = 0;
  let length = 0;

  const placed = units.map(unit => {
    const { widthMm, depthMm, heightMm } = unit.packedSize;
    if (x > FLOOR_SPACING_MM && x + widthMm > rowLength) {
      x = FLOOR_SPACING_MM;
      y += rowDepth + FLOOR_SPACING_MM;
      rowDepth = 0;
    }
    const min = { x, y, z: 0 };
    x += widthMm + FLOOR_SPACING_MM;
    rowDepth = Math.max(rowDepth, depthMm);
    length = Math.max(length, x);
    return toSceneUnit(
      unit.id,
      min,
      { x: widthMm, y: depthMm, z: heightMm },
      'wdh'
    );
  });
  const floor = toSceneBox(
    { x: 0, y: 0, z: -40 },
    { x: length, y: y + rowDepth + FLOOR_SPACING_MM, z: 38 }
  );
  return {
    kind: 'floor',
    placed,
    floor,
    bounds: unionBoxes([floor, ...placed.map(unit => unit.box)]),
  };
}

export function buildSceneModel({
  units,
  vehicles,
  plan,
  combinationId,
  activeSlot,
  pickShape = pickItemShape,
}: SceneModelInput): SceneModel {
  const result = plan.combinations.find(
    combination => combination.combinationId === combinationId
  );
  const unitById = new Map(units.map(unit => [unit.id, unit]));
  const unplaced = (result?.unplaced ?? []).map((entry, index) => ({
    number: index + 1,
    unitId: entry.unitId,
    label: unitById.get(entry.unitId)?.label ?? UNKNOWN_LABEL,
    reason: entry.reason,
  }));
  const reason = emptyReason(result);
  if (reason) return { kind: 'empty', reason, unplaced };

  const load = result?.loads.find(candidate => candidate.slot === activeSlot);
  const vehicle = vehicles.find(candidate => candidate.id === load?.vehicleId);
  if (!result || !load || !vehicle) {
    return { kind: 'empty', reason: 'no-result', unplaced };
  }

  const toSceneUnit = createSceneUnitBuilder(units, pickShape);
  const truck = buildTruckBody(vehicle);
  const notPlacedUnits = unplaced
    .filter(entry => entry.reason === 'not-placed')
    .flatMap(entry => unitById.get(entry.unitId) ?? []);
  const outside = layoutOutside(
    notPlacedUnits,
    vehicle,
    Math.round(truck.groundY * 1000)
  ).map(({ unit, min }) =>
    toSceneUnit(
      unit.id,
      min,
      {
        x: unit.packedSize.widthMm,
        y: unit.packedSize.depthMm,
        z: unit.packedSize.heightMm,
      },
      'wdh'
    )
  );

  return {
    kind: 'load',
    vehicle,
    slot: load.slot,
    slotCount: result.loads.length,
    placed: load.placements.map(placement =>
      toSceneUnit(
        placement.unitId,
        { x: placement.xMm, y: placement.yMm, z: placement.zMm },
        placement.extentMm,
        placement.orientation
      )
    ),
    outside,
    bounds: unionBoxes([
      truck.cargo,
      truck.cab,
      ...truck.doorLeaves,
      {
        center: [truck.cargo.center[0], truck.groundY, truck.cargo.center[2]],
        size: [0, 0, 0],
      },
      ...outside.map(unit => unit.box),
    ]),
    truck,
    unplaced,
  };
}

export function groupInstances(
  units: Pick<SceneUnit, 'parts' | 'colorIndex' | 'shade'>[]
): InstanceGroup[] {
  const groups = new Map<string, InstanceGroup>();
  for (const { parts, colorIndex, shade } of units) {
    for (const { box, tone } of parts) {
      const key = box.size.map(value => Math.round(value * 1000)).join('×');
      let group = groups.get(key);
      if (!group) {
        group = { size: box.size, instances: [] };
        groups.set(key, group);
      }
      group.instances.push({ box, tone, colorIndex, shade });
    }
  }

  const result = [...groups.values()];
  if (result.length <= MAX_INSTANCE_GROUPS) return result;
  return [{ size: null, instances: result.flatMap(group => group.instances) }];
}

/** direction에서 bounds의 중심을 볼 때 모든 모서리가 화면에 들어오는 거리. */
export function fitDistance(
  bounds: SceneBox,
  direction: Vector,
  fovDegrees: number,
  aspect: number
): number {
  const tanV = Math.tan((fovDegrees * Math.PI) / 360);
  const tanH = tanV * aspect;
  const length = Math.hypot(...direction);
  const back = direction.map(value => value / length);
  const horizontal = Math.hypot(back[0], back[2]) || 1;
  const right = [back[2] / horizontal, 0, -back[0] / horizontal];
  const up = [
    back[1] * right[2],
    back[2] * right[0] - back[0] * right[2],
    -back[1] * right[0],
  ];
  const half = bounds.size.map(value => value / 2);
  let distance = 0;

  for (let corner = 0; corner < 8; corner += 1) {
    const point = half.map((value, axis) =>
      corner & (1 << axis) ? value : -value
    );
    const dot = (axis: number[]) =>
      point[0] * axis[0] + point[1] * axis[1] + point[2] * axis[2];
    distance = Math.max(
      distance,
      dot(back) + Math.abs(dot(right)) / tanH,
      dot(back) + Math.abs(dot(up)) / tanV
    );
  }
  return distance * 1.06;
}

export type UnitLocation =
  | { kind: 'placed'; slot: number; lying: boolean }
  | { kind: 'unplaced'; reason: UnplacedUnit['reason'] };

/** 선택한 짐이 지금 보는 차량에 없어도 어디 있는지 알려 준다. */
export function locateUnit(
  plan: PlanResult,
  combinationId: string,
  unitId: string
): UnitLocation | null {
  const result = plan.combinations.find(
    combination => combination.combinationId === combinationId
  );
  if (!result || result.status === 'error') return null;
  for (const load of result.loads) {
    const placement = load.placements.find(item => item.unitId === unitId);
    if (placement) {
      return {
        kind: 'placed',
        slot: load.slot,
        lying: placement.orientation[2] !== 'h',
      };
    }
  }
  const unplaced = result.unplaced.find(item => item.unitId === unitId);
  return unplaced ? { kind: 'unplaced', reason: unplaced.reason } : null;
}
