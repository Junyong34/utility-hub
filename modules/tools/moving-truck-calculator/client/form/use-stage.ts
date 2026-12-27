import { useMemo, useState } from 'react';
import type {
  CombinationResult,
  InventoryDraft,
  PlanId,
  PlanInput,
  PlanResult,
  TransportUnit,
  VehicleLoad,
} from '../../domain/types.ts';
import {
  resolveShownCombination,
  type ShownCombination,
} from '../../ui/calculator/result-view.ts';
import type { EstimateState } from './use-estimate.ts';

export type ActiveSlot = number | 'all';

interface Snapshot {
  inputs: PlanInput[];
  results: PlanResult[];
}

/** 캔버스와 결과 메뉴가 함께 쓰는 보기 상태. */
export interface Stage {
  units: TransportUnit[];
  /** 보여 줄 배치가 없으면 null. */
  shown:
    | (ShownCombination & { plan: PlanResult; result: CombinationResult })
    | null;
  loads: VehicleLoad[];
  hasLoads: boolean;
  /** 단일 차량 보기일 때만 해당 차량을 가리킨다. 전체 보기면 null. */
  load: VehicleLoad | null;
  activeSlot: ActiveSlot;
  /** 새 결과를 기다리며 이전 배치를 보여 주는 중이다. */
  stale: boolean;
  planId: PlanId;
  selectPlan: (planId: PlanId) => void;
  selectSlot: (slot: ActiveSlot) => void;
  selectedUnitId: string | null;
  selectUnit: (unitId: string | null) => void;
}

export function useStage(
  { input, status, result }: EstimateState,
  { pinnedCombinationId }: InventoryDraft
): Stage {
  const [requestedPlanId, selectPlan] = useState<PlanId>('original');
  const [requestedSlot, selectSlot] = useState<ActiveSlot>('all');
  const [requestedUnitId, setRequestedUnitId] = useState<string | null>(null);
  const [previous, setPrevious] = useState<Snapshot | null>(null);

  const current = useMemo<Snapshot | null>(
    () =>
      input.kind === 'ready' && result
        ? { inputs: input.plans, results: result.plans }
        : null,
    [input, result]
  );
  if (current && current !== previous) setPrevious(current);

  const inputs = input.kind === 'ready' ? input.plans : [];
  const hasReduced = inputs.some(({ id }) => id === 'reduced');
  if (requestedPlanId === 'reduced' && !hasReduced) {
    selectPlan('original');
  }
  const planId =
    requestedPlanId === 'reduced' && hasReduced ? 'reduced' : 'original';
  const find = <T extends { id: PlanId }>(plans: T[]) =>
    plans.find(({ id }) => id === planId) ?? plans[0];

  // 계산하는 동안 캔버스가 깜박이지 않게 직전 배치를 남긴다.
  const snapshot = current ?? (status === 'calculating' ? previous : null);
  const plan = snapshot && find(snapshot.results);
  const target = plan && resolveShownCombination(plan, pinnedCombinationId);
  const shownResult = plan?.combinations.find(
    ({ combinationId }) => combinationId === target?.combinationId
  );
  const shown =
    plan && target && shownResult
      ? { ...target, plan, result: shownResult }
      : null;
  const loads = shown?.result.loads ?? [];
  const hasLoads = loads.length > 0;
  const activeSlot: ActiveSlot =
    loads.length <= 1
      ? (loads[0]?.slot ?? 0)
      : requestedSlot === 'all'
        ? 'all'
        : loads.some(candidate => candidate.slot === requestedSlot)
          ? requestedSlot
          : 'all';
  const load =
    activeSlot === 'all'
      ? null
      : (loads.find(candidate => candidate.slot === activeSlot) ??
        loads[0] ??
        null);
  const units =
    (hasLoads && snapshot ? find(snapshot.inputs) : find(inputs))?.units ?? [];

  return {
    units,
    shown,
    loads,
    hasLoads,
    load,
    activeSlot,
    stale: hasLoads && !current,
    planId,
    selectPlan,
    selectSlot,
    selectedUnitId: units.some(({ id }) => id === requestedUnitId)
      ? requestedUnitId
      : null,
    selectUnit: unitId => {
      setRequestedUnitId(unitId);
      if (activeSlot === 'all') return;
      const owner = loads.find(({ placements }) =>
        placements.some(placement => placement.unitId === unitId)
      );
      if (owner) selectSlot(owner.slot);
    },
  };
}
