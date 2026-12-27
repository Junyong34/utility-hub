import type {
  CombinationResult,
  PlanResult,
  VehicleCombination,
} from '../../domain/types.ts';

export interface TruckOption {
  id: string;
  label: string;
  vehicleIds: string[];
  selected: boolean;
  recommended: boolean;
  /** 이 차량에 배치해 본 결과. 결과가 없으면 null. */
  status: string | null;
}

export interface TruckOptions {
  /** `label`과 `vehicleIds`는 추천한 차량이다. 추천이 없으면 비운다. */
  auto: { selected: boolean; label: string | null; vehicleIds: string[] };
  singles: TruckOption[];
  groups: TruckOption[];
  selectedGroup: TruckOption | null;
}

/** 좁은 칸에 들어가는 짧은 결과. 자세한 이유는 배너와 결과에서 보여준다. */
function describeShortStatus({ status, unplaced }: CombinationResult): string {
  switch (status) {
    case 'fit':
      return '모두 배치';
    case 'not-fit':
      return `${unplaced.length}개 남음`;
    case 'rejected':
      return '안 맞음';
    case 'search-limit':
    case 'error':
      return '미확인';
  }
}

export function describeTruckOptions(
  combinations: readonly VehicleCombination[],
  plan: Pick<PlanResult, 'recommendation' | 'combinations'> | null,
  pinnedId: string | null
): TruckOptions {
  const recommendedId =
    plan?.recommendation.kind === 'recommended'
      ? plan.recommendation.combinationId
      : null;
  const options = combinations.map(({ id, label, vehicleIds }): TruckOption => {
    const result = plan?.combinations.find(
      ({ combinationId }) => combinationId === id
    );
    return {
      id,
      label,
      vehicleIds,
      selected: id === pinnedId,
      recommended: id === recommendedId,
      status: result ? describeShortStatus(result) : null,
    };
  });
  const recommended = options.find(option => option.recommended);
  const groups = options.filter(({ vehicleIds }) => vehicleIds.length > 1);
  return {
    auto: {
      // 다시 계산하면서 사라진 조합은 화면도 자동 추천을 보여준다.
      selected: !options.some(({ selected }) => selected),
      label: recommended?.label ?? null,
      vehicleIds: recommended?.vehicleIds ?? [],
    },
    singles: options.filter(({ vehicleIds }) => vehicleIds.length === 1),
    groups,
    selectedGroup: groups.find(({ selected }) => selected) ?? null,
  };
}

export function groupVehicles(
  vehicleIds: readonly string[]
): { vehicleId: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const id of vehicleIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([vehicleId, count]) => ({ vehicleId, count }));
}
