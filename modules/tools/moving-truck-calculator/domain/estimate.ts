import {
  getOrientedExtents,
  getUnitVolume,
  getWeightGrams,
  packUnits,
  summarizeWeight,
  type PackedLayout,
} from './packing.ts';
import type {
  BundleWeightFloor,
  CombinationResult,
  EstimateMovingTruck,
  EstimateRequest,
  EstimateResult,
  PlanInput,
  PlanResult,
  PlanWarning,
  Recommendation,
  Rejection,
  TransportUnit,
  VehicleCombination,
  VehicleSpec,
  WeightSummary,
} from './types.ts';
import { getUnitWarnings } from './unit-warnings.ts';
import { isValidLayout } from './validate-layout.ts';

type EvaluationInput = Pick<
  EstimateRequest,
  'vehicles' | 'combinations' | 'checkBudget' | 'maxVehicles'
>;

interface Evaluation {
  combinations: CombinationResult[];
  recommendation: Recommendation;
  extraCombinations: VehicleCombination[];
}

/** 결과에 담는 경고의 순서. */
const WARNING_ORDER: PlanWarning[] = [
  'boxes-unknown',
  'weight-unknown',
  'weight-estimated',
  'stacking-estimated',
  'stacking-unknown',
  'padding-estimated',
  'padding-missing',
  'orientation-estimated',
  'specialist-required',
];

const ESTIMATE_WARNINGS: PlanWarning[] = [
  'weight-estimated',
  'stacking-estimated',
  'padding-estimated',
  'orientation-estimated',
];

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** 묶음 총중량 중 이미 센 부품 중량을 뺀 나머지. */
function getBundleRemainder(
  units: TransportUnit[],
  floors: BundleWeightFloor[],
  countEstimates: boolean
): number {
  const unitsById = new Map(units.map(unit => [unit.id, unit]));
  return sum(
    floors.map(({ unitIds, grams }) => {
      const counted = sum(
        unitIds.map(id => {
          const weight = unitsById.get(id)?.weight;
          if (!weight || (weight.kind === 'estimated' && !countEstimates)) {
            return 0;
          }
          return getWeightGrams(weight) ?? 0;
        })
      );
      return Math.max(0, grams - counted);
    })
  );
}

/** 전체 목록의 중량. 차량별 합계와 달리 묶음 총중량을 한 번 반영한다. */
function summarizePlanWeight(
  units: TransportUnit[],
  floors: BundleWeightFloor[]
): WeightSummary {
  const summary = summarizeWeight(units);
  return {
    ...summary,
    knownGrams: summary.knownGrams + getBundleRemainder(units, floors, false),
  };
}

/** 가장 가까운 차량과 방향을 골라 넘친 변을 모두 알린다. 들어가면 빈 배열. */
function findSizeRejections(
  unit: TransportUnit,
  vehicles: VehicleSpec[]
): Rejection[] {
  let closest: Rejection[] | null = null;
  let closestExcess = Infinity;

  for (const { innerMm, doorMm } of vehicles) {
    for (const { extent } of getOrientedExtents(unit)) {
      const limits = [
        ['door', 'width', extent.y, doorMm.width],
        ['door', 'height', extent.z, doorMm.height],
        ['inner', 'length', extent.x, innerMm.length],
        ['inner', 'width', extent.y, innerMm.width],
        ['inner', 'height', extent.z, innerMm.height],
      ] as const;
      const exceeded = limits.filter(([, , actual, limit]) => actual > limit);
      if (exceeded.length === 0) return [];

      const excess = sum(exceeded.map(([, , actual, limit]) => actual - limit));
      if (excess < closestExcess) {
        closestExcess = excess;
        closest = exceeded.map(([kind, side, actualMm, limitMm]) => ({
          kind,
          unitId: unit.id,
          side,
          actualMm,
          limitMm,
        }));
      }
    }
  }
  return closest ?? [];
}

function findRejections(
  { units, bundleWeightFloors }: PlanInput,
  vehicles: VehicleSpec[]
): Rejection[] {
  const rejections = units.flatMap(unit => findSizeRejections(unit, vehicles));

  const volume = sum(units.map(getUnitVolume));
  const volumeLimit = sum(
    vehicles.map(
      ({ innerMm }) => innerMm.length * innerMm.width * innerMm.height
    )
  );
  if (volume > volumeLimit) {
    rejections.push({
      kind: 'volume',
      actualMm3: volume,
      limitMm3: volumeLimit,
    });
  }

  const { knownGrams, estimatedGrams } = summarizeWeight(units);
  const actualGrams =
    knownGrams +
    estimatedGrams +
    getBundleRemainder(units, bundleWeightFloors, true);
  const confirmedGrams = summarizePlanWeight(
    units,
    bundleWeightFloors
  ).knownGrams;
  const limitGrams = sum(vehicles.map(vehicle => vehicle.payloadGrams));
  if (actualGrams > limitGrams) {
    rejections.push({
      kind: 'weight',
      actualGrams,
      limitGrams,
      causedByEstimate: confirmedGrams <= limitGrams,
    });
  }
  return rejections;
}

function createRejectedResult(
  combinationId: string,
  units: TransportUnit[],
  rejections: Rejection[]
): CombinationResult {
  return {
    combinationId,
    status: 'rejected',
    loads: [],
    unplaced: units.map(unit => ({ unitId: unit.id, reason: 'rejected' })),
    rejections,
    checksUsed: 0,
  };
}

/** 검증하지 못한 배치는 좌표를 버리고 오류로 남긴다. */
export function createPackedResult(
  combinationId: string,
  units: TransportUnit[],
  vehicles: VehicleSpec[],
  { loads, unplaced, checksUsed, budgetExhausted }: PackedLayout
): CombinationResult {
  if (!isValidLayout(units, vehicles, { loads, unplaced })) {
    return {
      combinationId,
      status: 'error',
      loads: [],
      unplaced: units.map(unit => ({ unitId: unit.id, reason: 'not-placed' })),
      rejections: [],
      checksUsed,
    };
  }

  let status: CombinationResult['status'] = 'fit';
  if (budgetExhausted) status = 'search-limit';
  else if (unplaced.length > 0) status = 'not-fit';
  return { combinationId, status, loads, unplaced, rejections: [], checksUsed };
}

function evaluateCombination(
  plan: PlanInput,
  combination: VehicleCombination,
  vehiclesById: Map<string, VehicleSpec>,
  checkBudget: number
): CombinationResult {
  const vehicles = combination.vehicleIds.flatMap(
    id => vehiclesById.get(id) ?? []
  );
  const missingIds = [...new Set(combination.vehicleIds)].filter(
    id => !vehiclesById.has(id)
  );
  const rejections: Rejection[] =
    missingIds.length > 0
      ? missingIds.map(vehicleId => ({ kind: 'missing-vehicle', vehicleId }))
      : findRejections(plan, vehicles);
  if (rejections.length > 0) {
    return createRejectedResult(combination.id, plan.units, rejections);
  }

  return createPackedResult(
    combination.id,
    plan.units,
    vehicles,
    packUnits(plan.units, vehicles, checkBudget)
  );
}

/** 등급 합, 차량 수, ID 순. 근거가 없는 차량이 있는 조합은 뺀다. */
function sortCombinations(
  combinations: VehicleCombination[],
  vehiclesById: Map<string, VehicleSpec>
): VehicleCombination[] {
  const rankOf = ({ vehicleIds }: VehicleCombination) =>
    sum(vehicleIds.map(id => vehiclesById.get(id)?.classRank ?? 0));
  return combinations
    .filter(({ vehicleIds }) => vehicleIds.every(id => vehiclesById.has(id)))
    .sort(
      (left, right) =>
        rankOf(left) - rankOf(right) ||
        left.vehicleIds.length - right.vehicleIds.length ||
        (left.id < right.id ? -1 : 1)
    );
}

function getWarnings({ units, boxesUnknown }: PlanInput): PlanWarning[] {
  const warnings = new Set<PlanWarning>(units.flatMap(getUnitWarnings));
  if (boxesUnknown) warnings.add('boxes-unknown');
  return [...warnings].sort(
    (left, right) => WARNING_ORDER.indexOf(left) - WARNING_ORDER.indexOf(right)
  );
}

function getConfidence(
  warnings: PlanWarning[]
): 'confirmed' | 'estimated' | 'space-only' {
  const includesAny = (targets: PlanWarning[]) =>
    targets.some(target => warnings.includes(target));
  if (
    includesAny([
      'boxes-unknown',
      'weight-unknown',
      'padding-missing',
      'specialist-required',
    ])
  ) {
    return 'space-only';
  }
  return includesAny(ESTIMATE_WARNINGS) ? 'estimated' : 'confirmed';
}

function findClosestCombinationId(
  units: TransportUnit[],
  results: CombinationResult[]
): string | null {
  const volumes = new Map(units.map(unit => [unit.id, getUnitVolume(unit)]));
  const closest = results
    .filter(result => result.loads.length > 0)
    .map(({ combinationId, unplaced }) => ({
      combinationId,
      count: unplaced.length,
      volume: sum(unplaced.map(({ unitId }) => volumes.get(unitId) ?? 0)),
    }))
    .sort(
      (left, right) => left.count - right.count || left.volume - right.volume
    )[0];
  return closest?.combinationId ?? null;
}

function recommend(
  plan: PlanInput,
  results: CombinationResult[],
  sortedCombinations: VehicleCombination[]
): Recommendation {
  if (plan.units.length === 0) {
    return { kind: 'none', reason: 'empty', closestCombinationId: null };
  }
  if (sortedCombinations.length === 0) {
    return { kind: 'none', reason: 'no-vehicle', closestCombinationId: null };
  }

  const resultsById = new Map(
    results.map(result => [result.combinationId, result])
  );
  const sorted = sortedCombinations.flatMap(combination => {
    const result = resultsById.get(combination.id);
    return result ? [{ combination, result }] : [];
  });
  const isIncomplete = ({ result }: (typeof sorted)[number]) =>
    result.status === 'search-limit' || result.status === 'error';
  const fits = sorted.filter(({ result }) => result.status === 'fit');

  if (fits.length === 0) {
    return {
      kind: 'none',
      reason: sorted.some(isIncomplete) ? 'incomplete' : 'no-fit',
      closestCombinationId: findClosestCombinationId(
        plan.units,
        sorted.map(({ result }) => result)
      ),
    };
  }

  const [best] = fits;
  return {
    kind: 'recommended',
    combinationId: best.combination.id,
    confidence: getConfidence(getWarnings(plan)),
    smallerCombinationsChecked: !sorted
      .slice(0, sorted.indexOf(best))
      .some(isIncomplete),
    singleVehicleAlternativeId:
      best.combination.vehicleIds.length === 1
        ? null
        : (fits.find(({ combination }) => combination.vehicleIds.length === 1)
            ?.combination.id ?? null),
  };
}

function formatShortVehicleLabel(vehicle: VehicleSpec): string {
  return vehicle.label.replace(/\s*탑차$/, '');
}

function createDynamicCombination(vehicles: VehicleSpec[]): VehicleCombination {
  const ordered = [...vehicles].sort(
    (left, right) =>
      right.classRank - left.classRank ||
      (left.id < right.id ? -1 : left.id > right.id ? 1 : 0)
  );
  const groups: { vehicle: VehicleSpec; count: number }[] = [];
  for (const vehicle of ordered) {
    const existing = groups.find(group => group.vehicle.id === vehicle.id);
    if (existing) existing.count += 1;
    else groups.push({ vehicle, count: 1 });
  }
  const idParts = groups.map(({ vehicle, count }) => {
    const short = formatShortVehicleLabel(vehicle);
    const base = /톤$/.test(short)
      ? short.replaceAll('.', '-').replace(/톤$/, 't')
      : vehicle.id.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
    return count > 1 ? `${base}-x${count}` : base;
  });
  const labelParts = groups.map(({ vehicle, count }) => {
    const short = formatShortVehicleLabel(vehicle);
    return count > 1 ? `${short} ${count}대` : short;
  });
  return {
    id: idParts.join('+'),
    label: labelParts.join('+'),
    vehicleIds: ordered.map(vehicle => vehicle.id),
  };
}

function combinationSignature(vehicleIds: string[]): string {
  return [...vehicleIds].sort().join('|');
}

function buildExtraCandidates(
  vehicles: VehicleSpec[],
  baseCombinations: VehicleCombination[],
  maxVehicles: number
): VehicleCombination[] {
  if (vehicles.length === 0 || maxVehicles < 3) return [];
  const ascending = [...vehicles].sort(
    (left, right) =>
      left.classRank - right.classRank ||
      (left.id < right.id ? -1 : left.id > right.id ? 1 : 0)
  );
  const largest = ascending[ascending.length - 1];
  const seen = new Set(
    baseCombinations.map(combination =>
      combinationSignature(combination.vehicleIds)
    )
  );
  const candidates: VehicleCombination[] = [];
  for (let total = 3; total <= maxVehicles; total += 1) {
    for (const tail of ascending) {
      const group: VehicleSpec[] = [
        ...Array<VehicleSpec>(total - 1).fill(largest),
        tail,
      ];
      const sig = combinationSignature(group.map(vehicle => vehicle.id));
      if (seen.has(sig)) continue;
      seen.add(sig);
      candidates.push(createDynamicCombination(group));
    }
  }
  return candidates.sort((left, right) => {
    const rankOf = (combo: VehicleCombination) =>
      sum(
        combo.vehicleIds.map(
          id => vehicles.find(vehicle => vehicle.id === id)?.classRank ?? 0
        )
      );
    return (
      rankOf(left) - rankOf(right) ||
      left.vehicleIds.length - right.vehicleIds.length ||
      (left.id < right.id ? -1 : 1)
    );
  });
}

/** 조합 하나를 평가할 때마다 멈춘다. 기본 조합으로 부족하면 N대까지 자동 확장한다. */
function* evaluate(
  plan: PlanInput,
  { vehicles, combinations, checkBudget, maxVehicles }: EvaluationInput
): Generator<void, Evaluation> {
  const vehiclesById = new Map(vehicles.map(vehicle => [vehicle.id, vehicle]));
  const results: CombinationResult[] = [];
  for (const combination of combinations) {
    results.push(
      evaluateCombination(plan, combination, vehiclesById, checkBudget)
    );
    yield;
  }

  const extraCombinations: VehicleCombination[] = [];
  const hasFit = results.some(result => result.status === 'fit');
  const availableVehicles = [...vehiclesById.values()];
  if (
    !hasFit &&
    maxVehicles !== undefined &&
    maxVehicles >= 3 &&
    plan.units.length > 0 &&
    availableVehicles.length > 0
  ) {
    const largest = availableVehicles.reduce((best, candidate) =>
      candidate.classRank > best.classRank ? candidate : best
    );
    const fitsLargestIndividually = plan.units.every(
      unit => findSizeRejections(unit, [largest]).length === 0
    );
    if (fitsLargestIndividually) {
      const candidates = buildExtraCandidates(
        availableVehicles,
        combinations,
        maxVehicles
      );
      let lastRejected: {
        combination: VehicleCombination;
        rejections: Rejection[];
      } | null = null;

      for (const candidate of candidates) {
        const candidateVehicles = candidate.vehicleIds.flatMap(
          id => vehiclesById.get(id) ?? []
        );
        const rejections = findRejections(plan, candidateVehicles);
        if (rejections.length > 0) {
          lastRejected = { combination: candidate, rejections };
          continue;
        }
        extraCombinations.push(candidate);
        const evaluated = evaluateCombination(
          plan,
          candidate,
          vehiclesById,
          checkBudget
        );
        results.push(evaluated);
        yield;
        if (evaluated.status === 'fit') break;
      }

      if (extraCombinations.length === 0 && lastRejected !== null) {
        extraCombinations.push(lastRejected.combination);
        results.push(
          createRejectedResult(
            lastRejected.combination.id,
            plan.units,
            lastRejected.rejections
          )
        );
      }
    }
  }

  const allCombinations =
    extraCombinations.length > 0
      ? [...combinations, ...extraCombinations]
      : combinations;

  return {
    combinations: results,
    recommendation: recommend(
      plan,
      results,
      sortCombinations(allCombinations, vehiclesById)
    ),
    extraCombinations,
  };
}

function usesEstimate(unit: TransportUnit): boolean {
  return getUnitWarnings(unit).some(warning =>
    ESTIMATE_WARNINGS.includes(warning)
  );
}

/**
 * 추정 중량은 보수값으로 바꾸고 추정 적층과 추정 자세는 금지한다. 포장은 그대로 둔다.
 * 사용자가 추정한 자세만 남겼으면 직접 고른 것으로 보고 그대로 둔다.
 */
function toConservativeUnit(unit: TransportUnit): TransportUnit {
  const confirmed = unit.orientations.filter(
    orientation => !unit.estimatedOrientations?.includes(orientation)
  );
  return {
    ...unit,
    weight:
      unit.weight.kind === 'estimated'
        ? { ...unit.weight, grams: unit.weight.conservativeGrams }
        : unit.weight,
    stacking:
      unit.stacking.kind === 'estimated-layers'
        ? { kind: 'forbidden' }
        : unit.stacking,
    orientations: confirmed.length > 0 ? confirmed : unit.orientations,
  };
}

function* estimatePlan(
  plan: PlanInput,
  input: EvaluationInput
): Generator<void, PlanResult> {
  const evaluation = yield* evaluate(plan, input);
  const estimatedUnits = plan.units.filter(usesEstimate);
  const needsConservativeCheck =
    estimatedUnits.length > 0 &&
    evaluation.recommendation.kind === 'recommended';
  const conservativeEval = needsConservativeCheck
    ? yield* evaluate(
        { ...plan, units: plan.units.map(toConservativeUnit) },
        input
      )
    : null;
  const mergedExtras = [...evaluation.extraCombinations];
  for (const extra of conservativeEval?.extraCombinations ?? []) {
    if (!mergedExtras.some(item => item.id === extra.id)) {
      mergedExtras.push(extra);
    }
  }

  return {
    id: plan.id,
    totalVolumeMm3: sum(plan.units.map(getUnitVolume)),
    weight: summarizePlanWeight(plan.units, plan.bundleWeightFloors),
    recommendation: evaluation.recommendation,
    combinations: evaluation.combinations,
    ...(mergedExtras.length > 0 ? { extraCombinations: mergedExtras } : {}),
    conservative: conservativeEval
      ? {
          recommendation: conservativeEval.recommendation,
          combinations: conservativeEval.combinations,
        }
      : null,
    estimatedRowIds: [...new Set(estimatedUnits.map(unit => unit.rowId))],
    warnings: getWarnings(plan),
  };
}

/** Worker 없이 계산할 때 조합 사이마다 화면에 차례를 넘길 수 있게 나눈다. */
export function* estimateInSteps(
  request: EstimateRequest
): Generator<void, EstimateResult> {
  const plans: PlanResult[] = [];
  for (const plan of request.plans) {
    plans.push(yield* estimatePlan(plan, request));
  }
  return {
    requestId: request.requestId,
    dataVersion: request.dataVersion,
    algorithmVersion: request.algorithmVersion,
    plans,
  };
}

export const estimateMovingTruck: EstimateMovingTruck = request => {
  const steps = estimateInSteps(request);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
};
