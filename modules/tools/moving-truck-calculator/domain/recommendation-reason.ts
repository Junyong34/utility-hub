import { sortCombinations } from './combination-order.ts';
import type {
  CombinationResult,
  PlanResult,
  Rejection,
  VehicleCombination,
  VehicleSpec,
} from './types.ts';

export type SizeRejection = Extract<Rejection, { kind: 'door' | 'inner' }>;

/** 한 조합에 모든 짐을 싣지 못한 대표 사유. */
export type CombinationReason =
  /** 문이나 적재함보다 큰 짐이 있다. `unitIds`는 그런 짐 전부다. */
  | { kind: 'oversize'; rejection: SizeRejection; unitIds: string[] }
  | { kind: 'rejected'; rejection: Exclude<Rejection, SizeRejection> }
  | { kind: 'leftover'; count: number }
  /** 계산을 끝내지 못했다. 들어가지 않는다는 뜻이 아니다. */
  | { kind: 'unchecked' };

const isSizeRejection = (rejection: Rejection): rejection is SizeRejection =>
  rejection.kind === 'door' || rejection.kind === 'inner';
const getExcess = ({ actualMm, limitMm }: SizeRejection) => actualMm - limitMm;

/** 문·적재함 초과를 먼저 고른다. 여러 짐이 넘치면 가장 많이 넘친 짐이 대표다. */
export function findCombinationReason({
  status,
  rejections,
  unplaced,
}: CombinationResult): CombinationReason | null {
  switch (status) {
    case 'fit':
      return null;
    case 'search-limit':
    case 'error':
      return { kind: 'unchecked' };
    case 'not-fit':
      return { kind: 'leftover', count: unplaced.length };
    case 'rejected': {
      const oversized = rejections.filter(isSizeRejection);
      if (oversized.length > 0)
        return {
          kind: 'oversize',
          rejection: oversized.reduce((worst, current) =>
            getExcess(current) > getExcess(worst) ? current : worst
          ),
          unitIds: [...new Set(oversized.map(({ unitId }) => unitId))],
        };
      const other = rejections.find(
        (rejection): rejection is Exclude<Rejection, SizeRejection> =>
          !isSizeRejection(rejection)
      );
      return other ? { kind: 'rejected', rejection: other } : null;
    }
  }
}

/**
 * 추천보다 작은 조합 가운데 가장 큰 것이 왜 안 되는지 찾는다.
 * 가장 작은 조합을 추천했거나 추천이 없으면 null.
 */
export function findRecommendationReason(
  plan: PlanResult,
  combinations: VehicleCombination[],
  vehicles: VehicleSpec[]
): { combination: VehicleCombination; reason: CombinationReason } | null {
  const { recommendation } = plan;
  if (recommendation.kind !== 'recommended') return null;
  const sorted = sortCombinations(
    combinations,
    new Map(vehicles.map(vehicle => [vehicle.id, vehicle]))
  );
  const index = sorted.findIndex(
    ({ id }) => id === recommendation.combinationId
  );
  const combination = sorted[index - 1];
  const result = plan.combinations.find(
    ({ combinationId }) => combinationId === combination?.id
  );
  const reason = result ? findCombinationReason(result) : null;
  return reason ? { combination, reason } : null;
}
