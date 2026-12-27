import type {
  Placement,
  TransportUnit,
  UnplacedUnit,
  VehicleLoad,
  VehicleSpec,
} from './types.ts';

interface Item {
  unit: TransportUnit;
  placement: Placement;
}

/*
 * 배치기의 실수를 그대로 따라가지 않도록 packing.ts의 함수를 쓰지 않는다.
 * 최종 좌표와 원래 조건만으로 다시 계산한다.
 */

function getGrams({ weight }: TransportUnit): number | null {
  return weight.kind === 'unknown' ? null : weight.grams;
}

function hasAllowedShape({ unit, placement }: Item): boolean {
  const { packedSize, orientations } = unit;
  const { orientation, extentMm } = placement;
  const lengthOf = (axis: string) => {
    if (axis === 'w') return packedSize.widthMm;
    return axis === 'd' ? packedSize.depthMm : packedSize.heightMm;
  };
  return (
    orientations.includes(orientation) &&
    extentMm.x === lengthOf(orientation[0]) &&
    extentMm.y === lengthOf(orientation[1]) &&
    extentMm.z === lengthOf(orientation[2])
  );
}

function isInsideVehicle(
  { xMm, yMm, zMm, extentMm }: Placement,
  { innerMm, doorMm }: VehicleSpec
): boolean {
  return (
    [xMm, yMm, zMm].every(value => Number.isInteger(value) && value >= 0) &&
    xMm + extentMm.x <= innerMm.length &&
    yMm + extentMm.y <= innerMm.width &&
    zMm + extentMm.z <= innerMm.height &&
    extentMm.y <= doorMm.width &&
    extentMm.z <= doorMm.height
  );
}

function isSeparate(left: Placement, right: Placement): boolean {
  return (
    left.xMm + left.extentMm.x <= right.xMm ||
    right.xMm + right.extentMm.x <= left.xMm ||
    left.yMm + left.extentMm.y <= right.yMm ||
    right.yMm + right.extentMm.y <= left.yMm ||
    left.zMm + left.extentMm.z <= right.zMm ||
    right.zMm + right.extentMm.z <= left.zMm
  );
}

function isFullyOn(top: Placement, base: Placement): boolean {
  return (
    base.zMm + base.extentMm.z === top.zMm &&
    base.xMm <= top.xMm &&
    base.yMm <= top.yMm &&
    base.xMm + base.extentMm.x >= top.xMm + top.extentMm.x &&
    base.yMm + base.extentMm.y >= top.yMm + top.extentMm.y
  );
}

/** 받침, 누적 하중, 추정 단수를 낮은 짐부터 다시 계산한다. */
function hasValidStacking(items: Item[]): boolean {
  const supports = new Map<Item, Item>();
  const loads = new Map<Item, number>();
  const layers = new Map<Item, number>();
  const fromBottom = [...items].sort(
    (left, right) => left.placement.zMm - right.placement.zMm
  );

  for (const item of fromBottom) {
    layers.set(item, 1);
    if (item.placement.zMm === 0) continue;

    const support = items.find(other =>
      isFullyOn(item.placement, other.placement)
    );
    const grams = getGrams(item.unit);
    if (!support || grams === null) return false;

    const base = support.unit.stacking;
    const own = item.unit.stacking;
    if (base.kind === 'estimated-layers') {
      const baseGrams = getGrams(support.unit);
      const layer = (layers.get(support) ?? 1) + 1;
      if (
        own.kind !== 'estimated-layers' ||
        own.groupId !== base.groupId ||
        layer > base.maxLayers ||
        baseGrams === null ||
        baseGrams > base.maxUnitWeightGrams ||
        grams > own.maxUnitWeightGrams
      ) {
        return false;
      }
      layers.set(item, layer);
    } else if (base.kind !== 'max-load') {
      return false;
    }

    supports.set(item, support);
    for (
      let below: Item | undefined = support;
      below;
      below = supports.get(below)
    ) {
      loads.set(below, (loads.get(below) ?? 0) + grams);
    }
  }

  return items.every(
    item =>
      item.unit.stacking.kind !== 'max-load' ||
      (loads.get(item) ?? 0) <= item.unit.stacking.grams
  );
}

function hasMatchingTotals(
  items: Item[],
  load: VehicleLoad,
  vehicle: VehicleSpec
): boolean {
  let volume = 0;
  let known = 0;
  let estimated = 0;
  let unknown = 0;
  for (const { unit, placement } of items) {
    volume +=
      placement.extentMm.x * placement.extentMm.y * placement.extentMm.z;
    if (unit.weight.kind === 'known') known += unit.weight.grams;
    if (unit.weight.kind === 'estimated') estimated += unit.weight.grams;
    if (unit.weight.kind === 'unknown') unknown += 1;
  }
  return (
    load.usedVolumeMm3 === volume &&
    load.weight.knownGrams === known &&
    load.weight.estimatedGrams === estimated &&
    load.weight.unknownCount === unknown &&
    known + estimated <= vehicle.payloadGrams
  );
}

/** `vehicles`는 조합의 slot 순서다. */
export function isValidLayout(
  units: TransportUnit[],
  vehicles: VehicleSpec[],
  layout: { loads: VehicleLoad[]; unplaced: UnplacedUnit[] }
): boolean {
  const unitsById = new Map(units.map(unit => [unit.id, unit]));
  const reportedIds = [
    ...layout.loads.flatMap(load =>
      load.placements.map(placement => placement.unitId)
    ),
    ...layout.unplaced.map(({ unitId }) => unitId),
  ];
  if (
    unitsById.size !== units.length ||
    reportedIds.length !== units.length ||
    new Set(reportedIds).size !== units.length ||
    !reportedIds.every(id => unitsById.has(id)) ||
    layout.loads.length !== vehicles.length
  ) {
    return false;
  }

  return layout.loads.every((load, slot) => {
    const vehicle = vehicles[slot];
    if (load.slot !== slot || load.vehicleId !== vehicle.id) return false;

    const items = load.placements.flatMap(placement => {
      const unit = unitsById.get(placement.unitId);
      return unit ? [{ unit, placement }] : [];
    });
    return (
      items.every(
        item =>
          hasAllowedShape(item) && isInsideVehicle(item.placement, vehicle)
      ) &&
      items.every((item, index) =>
        items
          .slice(index + 1)
          .every(other => isSeparate(item.placement, other.placement))
      ) &&
      hasValidStacking(items) &&
      hasMatchingTotals(items, load, vehicle)
    );
  });
}
