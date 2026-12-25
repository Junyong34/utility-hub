import type { VehicleCombination, VehicleSpec } from './types.ts';

/** 등급 합, 차량 수, ID 순. 근거가 없는 차량이 있는 조합은 뺀다. */
export function sortCombinations(
  combinations: VehicleCombination[],
  vehiclesById: ReadonlyMap<string, VehicleSpec>
): VehicleCombination[] {
  const rankOf = ({ vehicleIds }: VehicleCombination) =>
    vehicleIds.reduce(
      (total, id) => total + (vehiclesById.get(id)?.classRank ?? 0),
      0
    );
  return combinations
    .filter(({ vehicleIds }) => vehicleIds.every(id => vehiclesById.has(id)))
    .sort(
      (left, right) =>
        rankOf(left) - rankOf(right) ||
        left.vehicleIds.length - right.vehicleIds.length ||
        (left.id < right.id ? -1 : 1)
    );
}
