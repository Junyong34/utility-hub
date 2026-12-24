import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  EstimateResult,
  InventoryDraft,
  InventoryIssue,
  PlanInput,
} from '../../domain/types.ts';
import type { MovingTruckFormProps } from '../contracts.ts';
import { createEmptyDraft, hasExclusions } from './draft-editing.ts';

/** 연달아 누른 수량 변경을 한 번의 계산으로 묶는다. */
const RUN_DELAY_MS = 150;

export type EstimateInput =
  | {
      kind: 'empty';
      reason: 'no-rows' | 'all-separate';
      boxesUnknown: boolean;
    }
  | { kind: 'invalid'; issues: InventoryIssue[] }
  | { kind: 'ready'; plans: PlanInput[] };

export interface EstimateState {
  input: EstimateInput;
  status: 'idle' | 'calculating' | 'done' | 'error';
  result: EstimateResult | null;
  retry: () => void;
}

type EstimateDependencies = Pick<
  MovingTruckFormProps,
  | 'data'
  | 'algorithmVersion'
  | 'checkBudget'
  | 'maxVehicles'
  | 'normalizeInventory'
  | 'runner'
>;

function buildInput(
  draft: InventoryDraft,
  { data, normalizeInventory }: EstimateDependencies
): EstimateInput {
  const original = normalizeInventory(draft, data, 'original');
  if (!original.ok) return { kind: 'invalid', issues: original.issues };
  if (original.units.length === 0)
    return {
      kind: 'empty',
      reason: draft.rows.length === 0 ? 'no-rows' : 'all-separate',
      boxesUnknown: original.boxesUnknown,
    };

  const plans: PlanInput[] = [
    {
      id: 'original',
      units: original.units,
      bundleWeightFloors: original.bundleWeightFloors,
      boxesUnknown: original.boxesUnknown,
    },
  ];
  if (hasExclusions(draft)) {
    const reduced = normalizeInventory(draft, data, 'reduced');
    if (!reduced.ok) return { kind: 'invalid', issues: reduced.issues };
    plans.push({
      id: 'reduced',
      units: reduced.units,
      bundleWeightFloors: reduced.bundleWeightFloors,
      boxesUnknown: reduced.boxesUnknown,
    });
  }
  return { kind: 'ready', plans };
}

/** 결과는 자신을 만든 입력과 함께 보관한다. 입력이 바뀌면 저절로 무효가 된다. */
export function useEstimate(
  { rows, boxState, excludedByRowId }: InventoryDraft,
  {
    data,
    algorithmVersion,
    checkBudget,
    maxVehicles,
    normalizeInventory,
    runner,
  }: EstimateDependencies
): EstimateState {
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState<{
    job: object;
    result: EstimateResult | null;
  } | null>(null);
  const requestIdRef = useRef(0);

  const input = useMemo(
    () =>
      buildInput(
        {
          ...createEmptyDraft(data.version),
          rows,
          boxState,
          excludedByRowId,
        },
        { data, algorithmVersion, checkBudget, normalizeInventory, runner }
      ),
    [
      rows,
      boxState,
      excludedByRowId,
      data,
      algorithmVersion,
      checkBudget,
      normalizeInventory,
      runner,
    ]
  );
  const job = useMemo(() => ({ input, attempt }), [input, attempt]);

  useEffect(() => {
    const { input: jobInput } = job;
    if (jobInput.kind !== 'ready') return;
    let active = true;
    const finish = (result: EstimateResult | null) => {
      if (active) setOutcome({ job, result });
    };

    const run = async () => {
      const requestId = (requestIdRef.current += 1);
      try {
        const result = await runner.run({
          requestId,
          dataVersion: data.version,
          algorithmVersion,
          plans: jobInput.plans,
          vehicles: data.vehicles,
          combinations: data.combinations,
          ...(maxVehicles !== undefined ? { maxVehicles } : {}),
          checkBudget,
        });
        finish(result?.requestId === requestId ? result : null);
      } catch {
        finish(null);
      }
    };
    const timer = setTimeout(run, RUN_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
      runner.cancel();
    };
  }, [job, runner, data, algorithmVersion, checkBudget, maxVehicles]);

  const current = outcome?.job === job ? outcome : null;
  return {
    input,
    status:
      input.kind !== 'ready'
        ? 'idle'
        : !current
          ? 'calculating'
          : current.result
            ? 'done'
            : 'error',
    result: current?.result ?? null,
    retry: () => setAttempt(value => value + 1),
  };
}
