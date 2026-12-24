import type {
  Orientation,
  Placement,
  TransportUnit,
  UnitStacking,
  UnitWeight,
  UnplacedUnit,
  VehicleLoad,
  VehicleSpec,
  WeightSummary,
} from './types.ts';

export interface PackedLayout {
  loads: VehicleLoad[];
  unplaced: UnplacedUnit[];
  checksUsed: number;
  /** 한도 때문에 시도를 마치지 못했으면 true. */
  budgetExhausted: boolean;
}

interface Extent {
  x: number;
  y: number;
  z: number;
}

interface OrientedExtent {
  orientation: Orientation;
  extent: Extent;
}

interface Point {
  x: number;
  y: number;
  z: number;
}

interface PlacedBox {
  unit: TransportUnit;
  placement: Placement;
  support: PlacedBox | null;
  /** 같은 규격의 추정 적층에서 아래부터 센 단수. */
  layer: number;
  /** 위에 쌓인 모든 짐의 중량. */
  loadAboveGrams: number;
}

interface VehicleState {
  slot: number;
  vehicle: VehicleSpec;
  points: Point[];
  boxes: PlacedBox[];
  weightGrams: number;
}

interface CheckCounter {
  used: number;
  limit: number;
}

type PlaceOutcome = 'placed' | 'failed' | 'exhausted';

const AXIS_FIELD = { w: 'widthMm', d: 'depthMm', h: 'heightMm' } as const;

export function getUnitVolume({ packedSize }: TransportUnit): number {
  return packedSize.widthMm * packedSize.depthMm * packedSize.heightMm;
}

/** 확인하거나 추정한 중량. 모르면 null. */
export function getWeightGrams(weight: UnitWeight): number | null {
  return weight.kind === 'unknown' ? null : weight.grams;
}

/** 중량을 모르거나 적용 상한을 넘으면 추정 단수를 쓰지 않는다. */
export function getEffectiveStacking(unit: TransportUnit): UnitStacking {
  if (unit.stacking.kind !== 'estimated-layers') return unit.stacking;
  const grams = getWeightGrams(unit.weight);
  return grams !== null && grams <= unit.stacking.maxUnitWeightGrams
    ? unit.stacking
    : { kind: 'unknown' };
}

export function getOrientedExtents(unit: TransportUnit): OrientedExtent[] {
  return unit.orientations.map(orientation => {
    const [x, y, z] = [...orientation].map(
      axis => unit.packedSize[AXIS_FIELD[axis as keyof typeof AXIS_FIELD]]
    );
    return { orientation, extent: { x, y, z } };
  });
}

export function summarizeWeight(units: TransportUnit[]): WeightSummary {
  const summary = { knownGrams: 0, estimatedGrams: 0, unknownCount: 0 };
  for (const { weight } of units) {
    if (weight.kind === 'known') summary.knownGrams += weight.grams;
    else if (weight.kind === 'estimated')
      summary.estimatedGrams += weight.grams;
    else summary.unknownCount += 1;
  }
  return summary;
}

function compareIds(left: TransportUnit, right: TransportUnit): number {
  if (left.id === right.id) return 0;
  return left.id < right.id ? -1 : 1;
}

function getLongestSide({ packedSize }: TransportUnit): number {
  return Math.max(packedSize.widthMm, packedSize.depthMm, packedSize.heightMm);
}

function sortByConstraint(units: TransportUnit[]): TransportUnit[] {
  return [...units].sort(
    (left, right) =>
      left.orientations.length - right.orientations.length ||
      getLongestSide(right) - getLongestSide(left) ||
      getUnitVolume(right) - getUnitVolume(left) ||
      compareIds(left, right)
  );
}

function sortByVolume(units: TransportUnit[]): TransportUnit[] {
  return [...units].sort(
    (left, right) =>
      getUnitVolume(right) - getUnitVolume(left) ||
      (getWeightGrams(right.weight) ?? -1) -
        (getWeightGrams(left.weight) ?? -1) ||
      compareIds(left, right)
  );
}

function getVehicleVolume({ innerMm }: VehicleSpec): number {
  return innerMm.length * innerMm.width * innerMm.height;
}

/** 큰 차 우선, 작은 차 우선. 같은 차량뿐이면 한 번만 시도한다. */
function getSlotOrders(vehicles: VehicleSpec[]): number[][] {
  const largestFirst = vehicles
    .map((_, slot) => slot)
    .sort(
      (left, right) =>
        getVehicleVolume(vehicles[right]) - getVehicleVolume(vehicles[left]) ||
        left - right
    );
  return vehicles.every(vehicle => vehicle.id === vehicles[0].id)
    ? [largestFirst]
    : [largestFirst, [...largestFirst].reverse()];
}

function hasSameOrder(left: TransportUnit[], right: TransportUnit[]): boolean {
  return left.every((unit, index) => unit === right[index]);
}

/** 배치 가능 여부에 영향을 주는 조건이 모두 같으면 같은 값이다. */
function getConditionKey(unit: TransportUnit): string {
  return JSON.stringify([
    unit.packedSize.widthMm,
    unit.packedSize.depthMm,
    unit.packedSize.heightMm,
    getWeightGrams(unit.weight),
    unit.orientations,
    getEffectiveStacking(unit),
  ]);
}

function fitsVehicle(extent: Extent, { innerMm, doorMm }: VehicleSpec) {
  return (
    extent.x <= innerMm.length &&
    extent.y <= Math.min(innerMm.width, doorMm.width) &&
    extent.z <= Math.min(innerMm.height, doorMm.height)
  );
}

/** 크기가 같은 방향은 결과가 같으므로 먼저 선언한 방향만 남긴다. */
function getUsableOrientations(
  unit: TransportUnit,
  vehicle: VehicleSpec
): OrientedExtent[] {
  return getOrientedExtents(unit).filter(
    ({ extent }, index, all) =>
      fitsVehicle(extent, vehicle) &&
      all.findIndex(
        other =>
          other.extent.x === extent.x &&
          other.extent.y === extent.y &&
          other.extent.z === extent.z
      ) === index
  );
}

function overlaps(point: Point, extent: Extent, box: PlacedBox): boolean {
  const { xMm, yMm, zMm, extentMm } = box.placement;
  return (
    point.x < xMm + extentMm.x &&
    xMm < point.x + extent.x &&
    point.y < yMm + extentMm.y &&
    yMm < point.y + extent.y &&
    point.z < zMm + extentMm.z &&
    zMm < point.z + extent.z
  );
}

/** 바닥 전체를 받치는 한 짐. 빈 공간이나 여러 받침에 걸치면 null. */
function findSupport(
  point: Point,
  extent: Extent,
  boxes: PlacedBox[]
): PlacedBox | null {
  return (
    boxes.find(({ placement: { xMm, yMm, zMm, extentMm } }) => {
      return (
        zMm + extentMm.z === point.z &&
        xMm <= point.x &&
        yMm <= point.y &&
        point.x + extent.x <= xMm + extentMm.x &&
        point.y + extent.y <= yMm + extentMm.y
      );
    }) ?? null
  );
}

/** 받침 위에 놓을 때의 추정 단수. 놓을 수 없으면 null. */
function getLayerOnSupport(
  unit: TransportUnit,
  support: PlacedBox
): number | null {
  const grams = getWeightGrams(unit.weight);
  if (grams === null) return null;

  for (let box: PlacedBox | null = support; box; box = box.support) {
    if (
      box.unit.stacking.kind === 'max-load' &&
      box.loadAboveGrams + grams > box.unit.stacking.grams
    ) {
      return null;
    }
  }

  const base = getEffectiveStacking(support.unit);
  if (base.kind === 'max-load') return 1;
  if (base.kind !== 'estimated-layers') return null;

  const own = getEffectiveStacking(unit);
  return own.kind === 'estimated-layers' &&
    own.groupId === base.groupId &&
    support.layer < base.maxLayers
    ? support.layer + 1
    : null;
}

function comparePoints(left: Point, right: Point): number {
  return left.z - right.z || left.x - right.x || left.y - right.y;
}

function containsPoint({ placement }: PlacedBox, point: Point): boolean {
  const { xMm, yMm, zMm, extentMm } = placement;
  return (
    xMm <= point.x &&
    point.x < xMm + extentMm.x &&
    yMm <= point.y &&
    point.y < yMm + extentMm.y &&
    zMm <= point.z &&
    point.z < zMm + extentMm.z
  );
}

/** 새로 놓은 짐의 끝면에 후보점을 더하고 쓸 수 없는 점을 지운다. */
function updatePoints(state: VehicleState, box: PlacedBox): void {
  const { xMm: x, yMm: y, zMm: z, extentMm } = box.placement;
  const { innerMm } = state.vehicle;
  const added: Point[] = [
    { x: x + extentMm.x, y, z },
    { x, y: y + extentMm.y, z },
  ];
  // 윗면은 이 짐만 받칠 수 있으므로 적층할 수 없으면 후보가 될 수 없다.
  const stacking = getEffectiveStacking(box.unit);
  if (stacking.kind === 'max-load' || stacking.kind === 'estimated-layers') {
    added.push({ x, y, z: z + extentMm.z });
  }

  const points = state.points.filter(point => !containsPoint(box, point));
  for (const point of added) {
    const isUsable =
      point.x < innerMm.length &&
      point.y < innerMm.width &&
      point.z < innerMm.height &&
      !state.boxes.some(other => containsPoint(other, point)) &&
      !points.some(other => comparePoints(other, point) === 0);
    if (isUsable) points.push(point);
  }
  state.points = points.sort(comparePoints);
}

function placeInVehicle(
  unit: TransportUnit,
  state: VehicleState,
  counter: CheckCounter
): PlaceOutcome {
  const grams = getWeightGrams(unit.weight) ?? 0;
  if (state.weightGrams + grams > state.vehicle.payloadGrams) return 'failed';

  const orientations = getUsableOrientations(unit, state.vehicle);
  const { innerMm } = state.vehicle;

  for (const point of state.points) {
    for (const { orientation, extent } of orientations) {
      if (counter.used >= counter.limit) return 'exhausted';
      counter.used += 1;

      if (
        point.x + extent.x > innerMm.length ||
        point.y + extent.y > innerMm.width ||
        point.z + extent.z > innerMm.height
      ) {
        continue;
      }

      let support: PlacedBox | null = null;
      let layer: number | null = 1;
      if (point.z > 0) {
        support = findSupport(point, extent, state.boxes);
        layer = support && getLayerOnSupport(unit, support);
      }
      if (
        layer === null ||
        state.boxes.some(box => overlaps(point, extent, box))
      ) {
        continue;
      }

      const box: PlacedBox = {
        unit,
        placement: {
          unitId: unit.id,
          xMm: point.x,
          yMm: point.y,
          zMm: point.z,
          orientation,
          extentMm: extent,
        },
        support,
        layer,
        loadAboveGrams: 0,
      };
      for (let below = support; below; below = below.support) {
        below.loadAboveGrams += grams;
      }
      state.boxes.push(box);
      state.weightGrams += grams;
      updatePoints(state, box);
      return 'placed';
    }
  }
  return 'failed';
}

function runAttempt(
  sortedUnits: TransportUnit[],
  vehicles: VehicleSpec[],
  slotOrder: number[],
  counter: CheckCounter,
  conditionKeys: Map<TransportUnit, string> | null
): { states: VehicleState[]; placedIds: Set<string>; exhausted: boolean } {
  const states = vehicles.map(
    (vehicle, slot): VehicleState => ({
      slot,
      vehicle,
      points: [{ x: 0, y: 0, z: 0 }],
      boxes: [],
      weightGrams: 0,
    })
  );
  const placedIds = new Set<string>();
  const failedConditions = new Set<string>();

  for (const unit of sortedUnits) {
    const conditionKey = conditionKeys?.get(unit);
    if (conditionKey !== undefined && failedConditions.has(conditionKey)) {
      continue;
    }

    let outcome: PlaceOutcome = 'failed';
    for (const slot of slotOrder) {
      outcome = placeInVehicle(unit, states[slot], counter);
      if (outcome !== 'failed') break;
    }

    if (outcome === 'exhausted') return { states, placedIds, exhausted: true };
    if (outcome === 'placed') {
      placedIds.add(unit.id);
      failedConditions.clear();
    } else if (conditionKey !== undefined) {
      failedConditions.add(conditionKey);
    }
  }
  return { states, placedIds, exhausted: false };
}

/**
 * 정해진 순서로 배치해 본다. 모든 시도가 `checkBudget`을 함께 쓴다.
 * 다 싣지 못하면 남은 짐이 가장 적은 시도를 돌려준다.
 */
export function packUnits(
  units: TransportUnit[],
  vehicles: VehicleSpec[],
  checkBudget: number,
  { skipRepeatedFailures = true }: { skipRepeatedFailures?: boolean } = {}
): PackedLayout {
  const counter: CheckCounter = { used: 0, limit: checkBudget };
  const conditionKeys = skipRepeatedFailures
    ? new Map(units.map(unit => [unit, getConditionKey(unit)]))
    : null;
  const byConstraint = sortByConstraint(units);
  const byVolume = sortByVolume(units);
  const unitOrders = hasSameOrder(byConstraint, byVolume)
    ? [byConstraint]
    : [byConstraint, byVolume];

  let best: {
    states: VehicleState[];
    unplaced: TransportUnit[];
    unplacedVolume: number;
  } | null = null;
  let budgetExhausted = false;

  search: for (const unitOrder of unitOrders) {
    for (const slotOrder of getSlotOrders(vehicles)) {
      const attempt = runAttempt(
        unitOrder,
        vehicles,
        slotOrder,
        counter,
        conditionKeys
      );
      const unplaced = units.filter(unit => !attempt.placedIds.has(unit.id));
      const unplacedVolume = unplaced.reduce(
        (total, unit) => total + getUnitVolume(unit),
        0
      );
      if (
        !best ||
        unplaced.length < best.unplaced.length ||
        (unplaced.length === best.unplaced.length &&
          unplacedVolume < best.unplacedVolume)
      ) {
        best = { states: attempt.states, unplaced, unplacedVolume };
      }
      budgetExhausted = attempt.exhausted;
      if (attempt.exhausted || unplaced.length === 0) break search;
    }
  }

  return {
    loads: (best?.states ?? []).map(({ slot, vehicle, boxes }) => ({
      slot,
      vehicleId: vehicle.id,
      placements: boxes.map(box => box.placement),
      usedVolumeMm3: boxes.reduce(
        (total, box) => total + getUnitVolume(box.unit),
        0
      ),
      weight: summarizeWeight(boxes.map(box => box.unit)),
    })),
    unplaced: (best?.unplaced ?? units).map(unit => ({
      unitId: unit.id,
      reason: 'not-placed',
    })),
    checksUsed: counter.used,
    budgetExhausted,
  };
}
